const express = require("express");
const router = express.Router();
const proxyMiddleware = require("../middleware/proxy");
const roleCheck = require("../middleware/roleCheck");

// All driver routes require proxy middleware (for context switching)
// and roleCheck to ensure only drivers (or admins in proxy mode) can access

// Driver documents
router.get("/documents", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  res.json({
    success: true,
    documents: [
      { id: 1, name: "Driver License", status: "verified", uploadedAt: "2024-01-15" },
      { id: 2, name: "Vehicle Registration", status: "pending", uploadedAt: "2024-01-20" },
      { id: 3, name: "Insurance Certificate", status: "verified", uploadedAt: "2024-01-10" }
    ],
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

router.post("/documents/upload", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  const { documentName, documentType } = req.body;
  
  res.json({
    success: true,
    message: "Document uploaded successfully",
    document: {
      id: Date.now(),
      name: documentName,
      type: documentType,
      status: "pending",
      uploadedAt: new Date().toISOString()
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

// Driver trips/history
router.get("/trips", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  res.json({
    success: true,
    trips: [
      { 
        id: 1, 
        date: "2024-01-25", 
        from: "Downtown", 
        to: "Airport", 
        fare: 45.50, 
        status: "completed" 
      },
      { 
        id: 2, 
        date: "2024-01-24", 
        from: "Mall", 
        to: "Station", 
        fare: 28.00, 
        status: "completed" 
      },
      { 
        id: 3, 
        date: "2024-01-23", 
        from: "Hotel", 
        to: "Downtown", 
        fare: 15.75, 
        status: "cancelled" 
      }
    ],
    totalTrips: 3,
    totalEarnings: 89.25,
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

router.get("/trips/:id", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  const tripId = parseInt(req.params.id);
  
  res.json({
    success: true,
    trip: {
      id: tripId,
      date: "2024-01-25",
      from: "Downtown",
      to: "Airport",
      fare: 45.50,
      status: "completed",
      passenger: "John Doe",
      distance: "12.5 km",
      duration: "25 minutes"
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

// Driver profile
router.get("/profile", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  res.json({
    success: true,
    profile: {
      id: req.user.id,
      email: req.user.email,
      name: `Driver ${req.user.id}`,
      phone: "+1-234-567-8900",
      vehicle: "Toyota Camry 2020",
      licenseNumber: "DL-12345",
      rating: 4.8,
      totalTrips: 150,
      joinedDate: "2023-06-15"
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

router.put("/profile", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  const { phone, vehicle } = req.body;
  
  res.json({
    success: true,
    message: "Profile updated successfully",
    profile: {
      id: req.user.id,
      email: req.user.email,
      phone: phone || "+1-234-567-8900",
      vehicle: vehicle || "Toyota Camry 2020",
      updatedAt: new Date().toISOString()
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

// Driver settings
router.get("/settings", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  res.json({
    success: true,
    settings: {
      notifications: {
        email: true,
        sms: true,
        push: false
      },
      availability: {
        status: "online",
        autoAccept: false
      },
      preferences: {
        language: "en",
        currency: "USD"
      }
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

router.put("/settings", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  // Prevent settings modification in proxy mode
  if (req.is_proxy) {
    return res.status(403).json({
      error: "Settings cannot be modified in proxy mode",
      message: "Only viewing is allowed when admin is proxying as user"
    });
  }

  res.json({
    success: true,
    message: "Settings updated successfully",
    settings: req.body,
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

// Driver earnings
router.get("/earnings", proxyMiddleware, roleCheck(["driver"]), (req, res) => {
  res.json({
    success: true,
    earnings: {
      thisWeek: 245.50,
      thisMonth: 1250.75,
      total: 5678.90,
      pending: 120.00,
      paid: 5558.90
    },
    user: req.user,
    isProxy: req.is_proxy || false
  });
});

module.exports = router;


