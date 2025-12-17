
const jwt = require("jsonwebtoken");
const { proxySessions, SECRET } = require("../routes/auth");

module.exports = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, SECRET);
    
    // Check for proxy token (Express normalizes headers to lowercase)
    const proxyToken = req.headers["x-proxy-token"];
    
    // Debug logging
    console.log("[Proxy Middleware]", {
      path: req.path,
      userId: decoded.id,
      userRole: decoded.role,
      hasProxyToken: !!proxyToken,
      proxyToken: proxyToken ? proxyToken.substring(0, 8) + "..." : null
    });
    
    // If proxy token is provided, validate and switch context
    if (proxyToken) {
      // Proxy mode: Only admins can use proxy
      if (decoded.role !== "admin") {
        return res.status(403).json({ 
          error: "Only admins can use proxy mode",
          code: "PROXY_ADMIN_ONLY"
        });
      }

      const session = proxySessions[proxyToken];
      
      if (!session) {
        console.log("[Proxy Middleware] Invalid session for token:", proxyToken.substring(0, 8));
        return res.status(401).json({ 
          error: "Invalid proxy session",
          code: "PROXY_INVALID"
        });
      }

      // Check expiration
      if (session.expiresAt < Date.now()) {
        session.status = "expired";
        delete proxySessions[proxyToken];
        return res.status(401).json({ 
          error: "Proxy session expired",
          code: "PROXY_EXPIRED"
        });
      }

      // Security: Verify admin matches session admin
      if (session.admin.id !== decoded.id) {
        return res.status(403).json({ 
          error: "Proxy session admin mismatch",
          code: "PROXY_MISMATCH"
        });
      }

      // Store admin for reference
      req.admin = decoded;
      
      // Switch to proxy user context
      req.user = session.proxyUser;
      req.is_proxy = true;
      req.proxy_session = session;
      
      console.log("[Proxy Middleware] Switched to proxy user:", {
        userId: req.user.id,
        userRole: req.user.role,
        userEmail: req.user.email
      });
    } else {
      // Normal request - use decoded user context (can be admin or driver)
      req.user = decoded;
      req.is_proxy = false;
      
      // If it's an admin, also store as req.admin
      if (decoded.role === "admin") {
        req.admin = decoded;
      }
      
      console.log("[Proxy Middleware] Using direct user context:", {
        userId: req.user.id,
        userRole: req.user.role,
        userEmail: req.user.email
      });
    }

    next();
  } catch (error) {
    console.error("[Proxy Middleware] Error:", error.message);
    return res.status(401).json({ error: "Invalid token" });
  }
};
