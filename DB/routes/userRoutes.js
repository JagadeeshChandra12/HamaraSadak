// routes/userRoutes.js (NEW/UPDATED)

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

// Public Routes
router.post('/register', userController.registerUser);
router.post('/login', userController.loginUser);

// Example of a Protected Route (Get User Profile - uses the protect middleware)
// router.get('/profile', protect, userController.getUserProfile); 

module.exports = router;