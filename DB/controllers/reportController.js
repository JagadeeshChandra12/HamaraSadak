const Pothole = require('../models/Pothole');
const Report = require('../models/Report');
const User = require('../models/User');

// ---- helper function to measure distance between two points ----
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) ** 2 +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // distance in meters
}

// Generate unique report ID and tracking token
function generateReportId() {
  return `report-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function generateToken() {
  return `track-${Math.random().toString(36).substr(2, 9)}`;
}

// ---- main function called when user uploads a pothole report ----
exports.createReport = async (req, res) => {
  try {
    const { latitude, longitude, description, municipalityId } = req.body;
    
    // Check if photo was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Photo is required'
      });
    }

    // Create photo URL (adjust based on your server setup)
    const photoUrl = `/uploads/${req.file.filename}`;

    // Validate location
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Location (latitude, longitude) is required'
      });
    }

    // 1️⃣ DUPLICATE CHECK (find nearby reports within ~50 m)
    const existingReports = await Report.find({ status: { $ne: 'fixed' } });
    for (const report of existingReports) {
      const dist = getDistance(
        parseFloat(latitude),
        parseFloat(longitude),
        report.location.latitude,
        report.location.longitude
      );

      if (dist < 50) { // less than 50 meters
        return res.status(400).json({
          success: false,
          error: 'Duplicate report: a pothole already exists nearby.',
          nearbyReport: {
            id: report.id,
            distance: Math.round(dist) + 'm'
          }
        });
      }
    }

    // 2️⃣ Create or get anonymous user
    let user;
    const deviceId = req.body.deviceId || req.headers['x-device-id'] || 'anonymous';
    
    user = await User.findOne({ deviceId, anonymous: true });
    if (!user) {
      user = await User.create({
        name: 'Anonymous User',
        anonymous: true,
        deviceId: deviceId,
        reportsSubmitted: 0
      });
    }

    // 3️⃣ Generate unique identifiers
    const reportId = generateReportId();
    const token = generateToken();

    // 4️⃣ CREATE NEW REPORT
    const report = new Report({
      reportId,
      token,
      photoUrl,
      description: description || '',
      location: { 
        latitude: parseFloat(latitude), 
        longitude: parseFloat(longitude) 
      },
      status: 'open',
      upvotes: 0,
      flags: 0,
      verified: false,
      municipalityId: municipalityId || null,
      user: user._id,
      reportedAt: new Date()
    });
    
    await report.save();

    // Update user's report count
    user.reportsSubmitted += 1;
    await user.save();

    // 5️⃣ OPTIONALLY CREATE POTHOLE ENTRY (for aggregation)
    const pothole = new Pothole({
      location: { 
        latitude: parseFloat(latitude), 
        longitude: parseFloat(longitude) 
      },
      reports: [report._id],
      images: [photoUrl],
      status: 'open',
      reportedBy: user._id,
      severity: 'medium',
      municipalityId: municipalityId || null,
      lastReportedAt: new Date()
    });
    await pothole.save();

    // Return success response
    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      data: {
        reportId: report.reportId,
        token: report.token,
        id: report.id,
        photoUrl: report.photoUrl,
        description: report.description,
        location: report.location,
        status: report.status,
        upvotes: report.upvotes,
        flags: report.flags,
        reportedAt: report.reportedAt,
        municipalityId: report.municipalityId
      }
    });
  } catch (err) {
    console.error('Error creating report:', err);
    res.status(500).json({ 
      success: false,
      error: 'Server error',
      details: err.message 
    });
  }
};

// ---- Get all reports ----
exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('user', 'name anonymous')
      .sort({ reportedAt: -1 });

    res.status(200).json({
      success: true,
      data: reports
    });
  } catch (err) {
    console.error('Error fetching reports:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};

// ---- Get single report by ID ----
exports.getReportById = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('user', 'name anonymous');

    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (err) {
    console.error('Error fetching report:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};

// ---- Update report status ----
exports.updateReportStatus = async (req, res) => {
  try {
    const { status, municipalityId } = req.body;
    
    if (!['open', 'in-progress', 'fixed'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Must be: open, in-progress, or fixed'
      });
    }

    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    report.status = status;
    if (municipalityId) {
      report.municipalityId = municipalityId;
    }

    await report.save();

    res.status(200).json({
      success: true,
      message: 'Report status updated',
      data: report
    });
  } catch (err) {
    console.error('Error updating report status:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};

// ---- Upvote a report ----
exports.upvoteReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    report.upvotes += 1;
    await report.save();

    res.status(200).json({
      success: true,
      message: 'Report upvoted',
      data: report
    });
  } catch (err) {
    console.error('Error upvoting report:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};

// ---- Flag a report ----
exports.flagReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    report.flags += 1;
    await report.save();

    res.status(200).json({
      success: true,
      message: 'Report flagged',
      data: report
    });
  } catch (err) {
    console.error('Error flagging report:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};

// ---- Mark report as fixed with photo verification ----
exports.markAsFixed = async (req, res) => {
  try {
    const { latitude, longitude, municipalityId } = req.body;
    
    // Check if fix photo was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Fix photo is required'
      });
    }

    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }

    // Verify location proximity (fix photo should be taken at same location)
    const distance = getDistance(
      parseFloat(latitude),
      parseFloat(longitude),
      report.location.latitude,
      report.location.longitude
    );

    const verified = distance < 100; // Within 100 meters

    // Create fix photo URL
    const fixPhotoUrl = `/uploads/${req.file.filename}`;

    // Update report
    report.status = 'fixed';
    report.fixPhotoUrl = fixPhotoUrl;
    report.verified = verified;
    report.fixedAt = new Date();
    if (municipalityId) {
      report.municipalityId = municipalityId;
    }

    await report.save();

    // Update related pothole if exists
    const pothole = await Pothole.findOne({ reports: report._id });
    if (pothole) {
      pothole.status = 'fixed';
      pothole.fixedAt = new Date();
      pothole.images.push(fixPhotoUrl);
      await pothole.save();
    }

    res.status(200).json({
      success: true,
      message: verified ? 'Report marked as fixed and verified' : 'Report marked as fixed (location not verified)',
      data: report,
      verification: {
        verified,
        distance: Math.round(distance) + 'm',
        threshold: '100m'
      }
    });
  } catch (err) {
    console.error('Error marking report as fixed:', err);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: err.message
    });
  }
};
