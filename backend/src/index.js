
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const proxyLoginRoutes = require("./routes/proxyLogin");
const driverRoutes = require("./routes/driver");
const proxyMiddleware = require("./middleware/proxy");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/proxy-login", proxyLoginRoutes);
app.use("/api/driver", driverRoutes);

// Protected example route - shows current user context
app.get("/api/me", proxyMiddleware, (req, res) => {
  res.json({ 
    user: req.user, 
    isProxy: req.is_proxy || false,
    admin: req.admin,
    proxySession: req.proxy_session ? {
      sessionId: req.proxy_session.sessionId,
      reason: req.proxy_session.reason,
      createdAt: req.proxy_session.createdAt,
      expiresAt: req.proxy_session.expiresAt
    } : null
  });
});

app.listen(4001, () => {
  console.log("Backend running on http://localhost:4001");
});
