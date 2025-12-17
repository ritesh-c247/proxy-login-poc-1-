// Middleware to check if user has required role
// Works with proxy mode - if in proxy, checks proxy user's role
module.exports = (allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    
    console.log("[Role Check]", {
      path: req.path,
      userRole: userRole,
      allowedRoles: allowedRoles,
      isProxy: req.is_proxy || false,
      userId: req.user?.id,
      userEmail: req.user?.email
    });
    
    if (!userRole) {
      console.log("[Role Check] No user role found");
      return res.status(403).json({ error: "User role not found" });
    }

    if (!allowedRoles.includes(userRole)) {
      console.log("[Role Check] Access denied - role mismatch");
      return res.status(403).json({ 
        error: "Access denied",
        requiredRoles: allowedRoles,
        userRole: userRole,
        isProxy: req.is_proxy || false,
        userId: req.user?.id
      });
    }

    console.log("[Role Check] Access granted");
    next();
  };
};

