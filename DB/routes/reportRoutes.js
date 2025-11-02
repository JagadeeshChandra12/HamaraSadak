const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const reportController = require('../controllers/reportController');

// ---- setup multer for image upload ----
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads');
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.random().toString(36).substr(2, 9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'));
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// ---- ROUTES ----

// Create new report (with photo upload)
router.post('/report', upload.single('photo'), reportController.createReport);

// Get all reports
router.get('/', reportController.getAllReports);

// Get single report by ID
router.get('/:id', reportController.getReportById);

// Update report status
router.post('/:id/status', reportController.updateReportStatus);

// Upvote a report
router.post('/:id/upvote', reportController.upvoteReport);

// Flag a report
router.post('/:id/flag', reportController.flagReport);

// Mark report as fixed (with fix photo upload)
router.post('/:id/fix', upload.single('fixPhoto'), reportController.markAsFixed);

module.exports = router;