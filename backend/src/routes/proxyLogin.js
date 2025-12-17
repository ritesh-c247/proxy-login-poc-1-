const express = require("express");
const { v4: uuid } = require("uuid");

const router = express.Router();

// Reuse auth module data (in-memory) to avoid DB
const {
  users,
  verifyAdmin,
  proxySessions,
  logAuditEvent,
  proxySessionRecords
} = require("./auth");

function toIso(ms) {
  return new Date(ms).toISOString();
}

function enrichUser(u) {
  // Placeholders requested: user_has_role + permissions + names
  const firstName = u.first_name || (u.role === "admin" ? "Admin" : "Driver");
  const lastName = u.last_name || (u.role === "admin" ? "User" : String(u.id));

  return {
    id: u.id,
    email: u.email,
    first_name: firstName,
    last_name: lastName,
    role: u.role,
    user_has_role: {
      [u.role]: true
    },
    permissions: u.role === "admin"
      ? ["proxy_login:start", "proxy_login:exit", "proxy_login:status"]
      : ["driver:read", "driver:write", "driver:settings"]
  };
}

// 1) Start Proxy Session
// POST /api/proxy-login/start
router.post("/start", verifyAdmin, (req, res) => {
  const { target_user_id, reason } = req.body || {};
  const admin = req.admin;

  const target = Object.values(users).find(u => u.id === target_user_id);
  if (!target) {
    return res.status(404).json({ success: false, error: "User not found" });
  }

  // Cannot proxy into another admin
  if (target.role === "admin") {
    logAuditEvent({
      type: "PROXY_DENIED",
      adminId: admin.id,
      targetUserId: target_user_id,
      reason: "Cannot proxy into admin account"
    });
    return res.status(403).json({ success: false, error: "Cannot proxy into admin account" });
  }

  const sessionId = uuid();
  const proxyToken = uuid();

  // 5 minutes
  const expiresAtMs = Date.now() + 1000 * 60 * 5;

  const session = {
    sessionId,
    admin,
    proxyUser: target,
    expiresAt: expiresAtMs,
    createdAt: Date.now(),
    endedAt: null,
    is_active: true,
    reason: reason || "Customer support"
  };

  proxySessions[proxyToken] = session;

  // In-memory record (requested)
  proxySessionRecords.push({
    id: sessionId,
    proxy_token: proxyToken,
    admin_id: admin.id,
    target_user_id,
    reason: session.reason,
    created_at: toIso(session.createdAt),
    expires_at: toIso(expiresAtMs),
    ended_at: null,
    status: "active"
  });

  logAuditEvent({
    type: "PROXY_STARTED",
    sessionId,
    adminId: admin.id,
    adminEmail: admin.email,
    targetUserId: target.id,
    targetEmail: target.email,
    reason: session.reason
  });

  return res.json({
    success: true,
    proxy_token: proxyToken,
    // not in your spec, but useful for frontend tab isolation
    session_id: sessionId,
    proxy_user: enrichUser(target),
    expires_at: toIso(expiresAtMs)
  });
});

// 2) Exit Proxy Session
// POST /api/proxy-login/exit
router.post("/exit", verifyAdmin, (req, res) => {
  const proxyToken = req.headers["x-proxy-token"];
  if (!proxyToken) {
    return res.status(400).json({ success: false, error: "No proxy token provided" });
  }

  const session = proxySessions[proxyToken];
  if (!session || !session.is_active) {
    return res.status(401).json({ success: false, error: "Invalid proxy session" });
  }

  session.is_active = false;
  session.endedAt = Date.now();

  // Update record
  const record = proxySessionRecords.find(r => r.proxy_token === proxyToken && r.status === "active");
  if (record) {
    record.status = "ended";
    record.ended_at = toIso(session.endedAt);
  }

  logAuditEvent({
    type: "PROXY_ENDED",
    sessionId: session.sessionId,
    adminId: session.admin.id,
    targetUserId: session.proxyUser.id,
    duration_ms: session.endedAt - session.createdAt
  });

  // Remove active session from map (record remains)
  delete proxySessions[proxyToken];

  return res.json({
    success: true,
    message: "Proxy session ended"
  });
});

// 3) Get Proxy Status
// GET /api/proxy-login/status
router.get("/status", verifyAdmin, (req, res) => {
  const proxyToken = req.headers["x-proxy-token"];
  if (!proxyToken) {
    return res.json({
      is_proxy_active: false,
      proxy_user: null,
      expires_at: null,
      expired: false
    });
  }

  const session = proxySessions[proxyToken];
  if (!session || !session.is_active) {
    return res.json({
      is_proxy_active: false,
      proxy_user: null,
      expires_at: null,
      expired: true
    });
  }

  const expired = session.expiresAt < Date.now();
  if (expired) {
    session.is_active = false;
    session.endedAt = Date.now();

    const record = proxySessionRecords.find(r => r.proxy_token === proxyToken && r.status === "active");
    if (record) {
      record.status = "expired";
      record.ended_at = toIso(session.endedAt);
    }

    logAuditEvent({
      type: "PROXY_EXPIRED",
      sessionId: session.sessionId,
      adminId: session.admin.id,
      targetUserId: session.proxyUser.id
    });

    delete proxySessions[proxyToken];

    return res.json({
      is_proxy_active: false,
      proxy_user: enrichUser(session.proxyUser),
      expires_at: toIso(session.expiresAt),
      expired: true
    });
  }

  return res.json({
    is_proxy_active: true,
    proxy_user: enrichUser(session.proxyUser),
    expires_at: toIso(session.expiresAt),
    expired: false
  });
});

// Optional: view last N records (in-memory) for debugging
router.get("/records", verifyAdmin, (req, res) => {
  res.json({
    success: true,
    records: proxySessionRecords.slice(-100)
  });
});

module.exports = router;


