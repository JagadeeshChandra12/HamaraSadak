const express = require('express');
const router = express.Router();
const potholeController = require('../controllers/potholeController');

// Fetch all potholes
router.get('/', potholeController.getAllPotholes);

// Fetch single pothole by ID
router.get('/:id', potholeController.getPotholeById);

// Update pothole status
router.put('/update/:id', potholeController.updatePotholeStatus);

module.exports = router;
