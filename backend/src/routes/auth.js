
const express = require("express");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");

const router = express.Router();
const SECRET = "secret";

// Fake users
const users = {
  admin: { id: 1, email: "admin@test.com", role: "admin" },
  driver1: { id: 101, email: "driver1@test.com", role: "driver" },
  driver2: { id: 102, email: "driver2@test.com", role: "driver" }
};

const proxySessions = {};
const auditLog = [];
const proxySessionRecords = [];

// Audit logging helper
function logAuditEvent(event) {
  auditLog.push({
    ...event,
    timestamp: new Date().toISOString()
  });
  console.log("[AUDIT]", event);
}

// Middleware to verify admin JWT
function verifyAdmin(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "Unauthorized" });

  try {
    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, SECRET);
    if (decoded.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

router.post("/login", (req, res) => {
  const { email } = req.body;
  const user = Object.values(users).find(u => u.email === email);
  if (!user) return res.status(401).json({ error: "Invalid user" });

  const token = jwt.sign(user, SECRET);
  res.json({ token, user });
});

router.post("/proxy-login", verifyAdmin, (req, res) => {
  const { targetUserId, reason } = req.body;
  const admin = req.admin;

  const target = Object.values(users).find(u => u.id === targetUserId);
  if (!target) {
    return res.status(404).json({ error: "User not found" });
  }

  // Security: Admin cannot proxy into another admin
  if (target.role === "admin") {
    logAuditEvent({
      type: "PROXY_DENIED",
      adminId: admin.id,
      targetUserId: targetUserId,
      reason: "Cannot proxy into admin account"
    });
    return res.status(403).json({ error: "Cannot proxy into admin account" });
  }

  // Generate unique session ID and proxy token
  const sessionId = uuid();
  const proxyToken = uuid();
  
  // Proxy session expires in 5 minutes
  const expiresAt = Date.now() + 1000 * 60 * 5;

  proxySessions[proxyToken] = {
    sessionId,
    admin,
    proxyUser: target,
    expiresAt,
    createdAt: Date.now(),
    reason: reason || "Support request",
    status: "active"
  };

  logAuditEvent({
    type: "PROXY_STARTED",
    sessionId,
    adminId: admin.id,
    adminEmail: admin.email,
    targetUserId: target.id,
    targetEmail: target.email,
    reason: reason || "Support request"
  });

  res.json({
    proxy_token: proxyToken,
    session_id: sessionId,
    proxy_user: target,
    expires_at: expiresAt
  });
});

router.get("/proxy-status", verifyAdmin, (req, res) => {
  const proxyToken = req.headers["x-proxy-token"];
  
  if (!proxyToken) {
    return res.json({ active: false });
  }

  const session = proxySessions[proxyToken];
  if (!session) {
    return res.json({ active: false, error: "Session not found" });
  }

  if (session.expiresAt < Date.now()) {
    session.status = "expired";
    return res.json({ active: false, error: "Session expired" });
  }

  res.json({
    active: true,
    proxy_user: session.proxyUser,
    admin: session.admin,
    expires_at: session.expiresAt,
    created_at: session.createdAt,
    reason: session.reason
  });
});

router.post("/exit-proxy", verifyAdmin, (req, res) => {
  const proxyToken = req.headers["x-proxy-token"];
  
  if (!proxyToken) {
    return res.status(400).json({ error: "No proxy token provided" });
  }

  const session = proxySessions[proxyToken];
  if (!session) {
    return res.status(404).json({ error: "Proxy session not found" });
  }

  // Log exit event
  logAuditEvent({
    type: "PROXY_ENDED",
    sessionId: session.sessionId,
    adminId: session.admin.id,
    targetUserId: session.proxyUser.id,
    duration: Date.now() - session.createdAt
  });

  session.status = "exited";
  delete proxySessions[proxyToken];

  res.json({ success: true });
});

// Get audit log (admin only, for debugging)
router.get("/audit-log", verifyAdmin, (req, res) => {
  res.json({ auditLog: auditLog.slice(-100) }); // Last 100 entries
});

module.exports = router;
module.exports.proxySessions = proxySessions;
module.exports.SECRET = SECRET;
module.exports.users = users;
module.exports.verifyAdmin = verifyAdmin;
module.exports.auditLog = auditLog;
module.exports.logAuditEvent = logAuditEvent;
module.exports.proxySessionRecords = proxySessionRecords;
