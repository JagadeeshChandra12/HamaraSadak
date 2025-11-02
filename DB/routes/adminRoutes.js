const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");

// Get all potholes
router.get("/potholes", adminController.getAllPotholes);

// Update pothole status
router.put("/potholes/:id", adminController.updateStatus);

module.exports = router;
