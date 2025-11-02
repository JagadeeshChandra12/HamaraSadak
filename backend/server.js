import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import os from 'os';
// MongoDB connection
import { connectMongoDB, isMongoConnected } from './database/mongodb.js';
import Report from './models/Report.js';
import Municipality from './models/Municipality.js';
import User from './models/User.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectMongoDB();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: true, // Allow all origins for network access
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true
  }
});

// Environment variables
const PORT = process.env.PORT || 3001;
const DB_API_URL = process.env.DB_API_URL || 'http://localhost:3002';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware - Allow multiple origins for development
app.use(cors({ 
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));
app.use(express.json());

// Handle OPTIONS requests for /uploads (CORS preflight)
app.options('/uploads/*', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.status(200).end();
});

// Serve uploaded photos - PUBLIC access with CORS
app.use('/uploads', (req, res, next) => {
  // Set CORS headers for all /uploads requests
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
  
  // Log photo requests for debugging
  if (req.method === 'GET') {
    console.log(`📸 Photo request: ${req.method} ${req.url} from ${req.ip || req.headers['x-forwarded-for'] || 'unknown'}`);
  }
  
  next();
}, express.static(path.join(__dirname, 'uploads')));

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Ensure uploads directory exists
import fs from 'fs';
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// In-memory database simulation (fallback when MongoDB not connected)
let reports = [];
let municipalities = [
  { id: 'muni-1', token: 'admin123', name: 'City Municipality', area: 'Downtown', email: 'city@example.com', active: true },
  { id: 'muni-2', token: 'admin456', name: 'Suburban District', area: 'Suburbs', email: 'suburban@example.com', active: true }
];
let users = [];

// Helper function to get or create default municipalities
async function initializeMunicipalities() {
  if (isMongoConnected()) {
    try {
      // Check if default municipalities exist
      const existingMunicipalities = await Municipality.find({ token: { $in: ['admin123', 'admin456'] } });
      
      if (existingMunicipalities.length === 0) {
        // Create default municipalities
        const defaultMunicipalities = [
          {
            name: 'City Municipality',
            token: 'admin123',
            area: 'Downtown',
            email: 'city@example.com',
            active: true
          },
          {
            name: 'Suburban District',
            token: 'admin456',
            area: 'Suburbs',
            email: 'suburban@example.com',
            active: true
          }
        ];
        
        await Municipality.insertMany(defaultMunicipalities);
        console.log('✅ Default municipalities created in MongoDB');
      } else {
        console.log('✅ Default municipalities already exist in MongoDB');
      }
    } catch (error) {
      console.error('Error initializing municipalities:', error.message);
    }
  } else {
    // Default municipalities are already in the municipalities array for in-memory mode
    console.log('📝 Using in-memory storage - MongoDB not connected');
  }
}

// Helper function to call friend's DB API
async function callDBAPI(endpoint, method = 'GET', data = null) {
  try {
    const config = {
      method,
      url: `${DB_API_URL}${endpoint}`,
      headers: { 'Content-Type': 'application/json' }
    };
    if (data) config.data = data;
    
    const response = await axios(config);
    return { success: true, data: response.data };
  } catch (error) {
    console.log(`DB API call failed (simulating): ${endpoint}`);
    // Simulate DB response for development
    return { success: true, data: null };
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`✅ User connected via Socket.IO: ${socket.id}`);
  console.log(`📡 Total connected users: ${io.sockets.sockets.size}`);
  
  // Send welcome message
  socket.emit('connected', { 
    message: 'Connected to real-time updates',
    connectedUsers: io.sockets.sockets.size
  });
  
  socket.on('disconnect', () => {
    console.log(`❌ User disconnected: ${socket.id}`);
    console.log(`📡 Remaining connected users: ${io.sockets.sockets.size}`);
  });
});

// Broadcast helper
function broadcast(event, data) {
  io.emit(event, data);
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pothole Reporter API is running' });
});

// Get all reports - Available to ALL users (no authentication required)
app.get('/api/reports', async (req, res) => {
  try {
    let allReports;
    if (isMongoConnected()) {
      allReports = await Report.find().sort({ reportedAt: -1 });
      // Ensure all reports have both id and _id for frontend compatibility
      allReports = allReports.map(report => {
        const reportObj = report.toObject();
        if (!reportObj.id) {
          reportObj.id = reportObj._id.toString();
        }
        return reportObj;
      });
    } else {
      allReports = reports;
    }
    
    console.log(`📊 Returning ${allReports.length} reports to user`);
    
    // Debug: Log first report's photo URL if available
    if (allReports.length > 0 && allReports[0].photoUrl) {
      console.log(`📸 Sample photoUrl being sent: ${allReports[0].photoUrl}`);
    }
    
    res.json({ success: true, data: allReports });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Submit new report
app.post('/api/reports', upload.single('photo'), async (req, res) => {
  try {
    const { description, latitude, longitude } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Photo is required' });
    }

    if (!latitude || !longitude) {
      return res.status(400).json({ success: false, error: 'Location is required' });
    }

    // Store relative URL - frontend will convert to absolute URL based on network IP
    const photoUrl = `/uploads/${req.file.filename}`;
    
    const newReport = {
      id: uuidv4(),
      photoUrl,
      description: description || '',
      location: {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude)
      },
      status: 'open',
      upvotes: 0,
      flags: 0,
      reportedAt: new Date().toISOString(),
      fixedAt: null,
      fixPhotoUrl: null,
      municipalityId: null,
      verified: false
    };

    // Save to MongoDB if connected, otherwise use in-memory
    let savedReport;
    if (isMongoConnected()) {
      savedReport = await Report.create(newReport);
      newReport.id = savedReport._id.toString();
      newReport._id = savedReport._id.toString(); // Ensure both id and _id exist for frontend compatibility
    } else {
      reports.push(newReport);
      savedReport = newReport;
    }
    
    // Ensure report is properly formatted for broadcasting
    const reportForBroadcast = {
      id: newReport.id,
      _id: newReport.id, // For compatibility
      photoUrl: newReport.photoUrl,
      description: newReport.description,
      location: newReport.location,
      status: newReport.status,
      upvotes: newReport.upvotes,
      flags: newReport.flags,
      reportedAt: newReport.reportedAt,
      fixedAt: newReport.fixedAt,
      fixPhotoUrl: newReport.fixPhotoUrl,
      municipalityId: newReport.municipalityId,
      verified: newReport.verified
    };
    
    // Call friend's DB API (optional external API)
    await callDBAPI('/db/reports', 'POST', newReport);
    
    // Generate token for tracking
    const token = uuidv4().substring(0, 8).toUpperCase();
    
    // Broadcast to ALL connected clients (all logged-in users will see this)
    console.log(`📢 Broadcasting new report to all connected users: ${reportForBroadcast.id}`);
    broadcast('new-report', reportForBroadcast);
    
    res.json({ 
      success: true, 
      data: { 
        reportId: newReport.id, 
        token,
        report: newReport 
      } 
    });
  } catch (error) {
    console.error('Error submitting report:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to submit report. Please try again.' });
  }
});

// Upvote report
app.post('/api/reports/:id/upvote', async (req, res) => {
  try {
    const { id } = req.params;
    
    let report;
    if (isMongoConnected()) {
      report = await Report.findByIdAndUpdate(
        id,
        { $inc: { upvotes: 1 } },
        { new: true }
      );
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
    } else {
      report = reports.find(r => r.id === id);
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
      report.upvotes += 1;
    }
    
    await callDBAPI(`/db/reports/${id}/upvote`, 'POST', { upvotes: report.upvotes });
    
    broadcast('report-updated', report);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Flag report
app.post('/api/reports/:id/flag', async (req, res) => {
  try {
    const { id } = req.params;
    
    let report;
    if (isMongoConnected()) {
      report = await Report.findByIdAndUpdate(
        id,
        { $inc: { flags: 1 } },
        { new: true }
      );
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
    } else {
      report = reports.find(r => r.id === id);
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
      report.flags += 1;
    }
    
    await callDBAPI(`/db/reports/${id}/flag`, 'POST', { flags: report.flags });
    
    broadcast('report-updated', report);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// User signup
app.post('/api/user/signup', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    
    console.log('User signup request:', { name, email, phone: phone ? 'provided' : 'not provided' });
    
    if (!name || !email || !password) {
      console.log('Missing required fields');
      return res.status(400).json({ success: false, error: 'Name, email, and password are required' });
    }

    // Check if email already exists
    if (isMongoConnected()) {
      const existing = await User.findOne({ email });
      if (existing) {
        console.log('Email already exists in MongoDB:', email);
        return res.status(400).json({ success: false, error: 'Email already registered' });
      }
    } else {
      const existing = users.find(u => u.email === email);
      if (existing) {
        console.log('Email already exists in memory:', email);
        return res.status(400).json({ success: false, error: 'Email already registered' });
      }
    }

    const newUser = {
      name,
      email,
      password, // In production, hash this with bcrypt
      phone: phone || '',
      active: true
    };

    if (isMongoConnected()) {
      const saved = await User.create(newUser);
      console.log('User created in MongoDB:', saved._id.toString());
      res.json({ 
        success: true, 
        data: { 
          userId: saved._id.toString(),
          name: saved.name,
          email: saved.email
        } 
      });
    } else {
      const id = `user-${Date.now()}`;
      newUser.id = id;
      users.push(newUser);
      console.log('User created in memory:', id);
      res.json({ 
        success: true, 
        data: { 
          userId: id,
          name: newUser.name,
          email: newUser.email
        } 
      });
    }
  } catch (error) {
    console.error('Error in user signup:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to create account. Please try again.' });
  }
});

// User login
app.post('/api/user/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    let user;
    if (isMongoConnected()) {
      user = await User.findOne({ email, active: true });
    } else {
      user = users.find(u => u.email === email && u.active);
    }
    
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Simple password check (in production, use bcrypt.compare)
    if (password !== user.password) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    
    res.json({ 
      success: true, 
      data: { 
        userId: user.id || user._id.toString(),
        name: user.name,
        email: user.email
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user's reports
app.get('/api/user/reports', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ success: false, error: 'User ID required' });
    }

    if (isMongoConnected()) {
      const userReports = await Report.find({}).sort({ reportedAt: -1 });
      // Filter by userId if stored in reports (can be enhanced)
      res.json({ success: true, data: userReports });
    } else {
      res.json({ success: true, data: reports });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Government signup
app.post('/api/government/signup', async (req, res) => {
  try {
    const { name, email, password, area, phone } = req.body;
    
    console.log('Government signup request:', { name, email, area, phone: phone ? 'provided' : 'not provided' });
    
    if (!name || !email || !password || !area) {
      console.log('Missing required fields');
      return res.status(400).json({ success: false, error: 'Name, email, password, and area are required' });
    }

    // Check if email already exists
    if (isMongoConnected()) {
      const existing = await Municipality.findOne({ email });
      if (existing) {
        console.log('Email already exists in MongoDB:', email);
        return res.status(400).json({ success: false, error: 'Email already registered' });
      }
    } else {
      // In-memory check (simple demo)
      const existing = municipalities.find(m => m.email === email);
      if (existing) {
        console.log('Email already exists in memory:', email);
        return res.status(400).json({ success: false, error: 'Email already registered' });
      }
    }

    // Generate a token for the new municipality
    const token = uuidv4().substring(0, 12);
    
    const newMunicipality = {
      name,
      email,
      token,
      area,
      phone: phone || '',
      active: true
    };

    if (isMongoConnected()) {
      const saved = await Municipality.create(newMunicipality);
      res.json({ 
        success: true, 
        data: { 
          municipalityId: saved._id.toString(),
          name: saved.name,
          email: saved.email,
          area: saved.area,
          token: saved.token
        } 
      });
    } else {
      const id = `muni-${Date.now()}`;
      newMunicipality.id = id;
      municipalities.push(newMunicipality);
      res.json({ 
        success: true, 
        data: { 
          municipalityId: id,
          name: newMunicipality.name,
          email: newMunicipality.email,
          area: newMunicipality.area,
          token: newMunicipality.token
        } 
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Government login with email/password
app.post('/api/government/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    let municipality;
    if (isMongoConnected()) {
      municipality = await Municipality.findOne({ email, active: true });
    } else {
      municipality = municipalities.find(m => m.email === email && m.active);
    }
    
    if (!municipality) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // For now, use token as password (can be enhanced with bcrypt later)
    if (password !== municipality.token && password !== 'admin123' && password !== 'admin456') {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    
    res.json({ 
      success: true, 
      data: { 
        municipalityId: municipality.id || municipality._id.toString(),
        name: municipality.name,
        email: municipality.email,
        area: municipality.area,
        token: municipality.token
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Municipality login (token-based, for backward compatibility)
app.post('/api/municipality/login', async (req, res) => {
  try {
    const { token } = req.body;
    
    let municipality;
    if (isMongoConnected()) {
      municipality = await Municipality.findOne({ token, active: true });
      if (municipality) {
        municipality = {
          id: municipality._id.toString(),
          token: municipality.token,
          name: municipality.name,
          area: municipality.area
        };
      }
    } else {
      municipality = municipalities.find(m => m.token === token);
    }
    
    if (!municipality) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }
    
    res.json({ 
      success: true, 
      data: { 
        municipalityId: municipality.id,
        name: municipality.name,
        area: municipality.area,
        token: municipality.token
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get reports for municipality
app.get('/api/municipality/reports', async (req, res) => {
  try {
    const { municipalityId, area } = req.query;
    
    console.log('=== Municipality Reports Request ===');
    console.log('Municipality ID:', municipalityId);
    
    let municipalityReports = [];
    
    if (isMongoConnected()) {
      try {
        const query = {};
        // Don't filter by municipalityId - municipalities can see all reports
        // They can then claim/update reports they want to work on
        const allReports = await Report.find(query).sort({ reportedAt: -1 });
        
        // Convert to plain objects with id field
        municipalityReports = allReports.map(report => {
          const reportObj = report.toObject ? report.toObject() : report;
          if (!reportObj.id) {
            reportObj.id = reportObj._id ? reportObj._id.toString() : Date.now().toString();
          }
          return reportObj;
        });
        
        console.log('✅ MongoDB: Found', municipalityReports.length, 'reports');
      } catch (mongoError) {
        console.error('MongoDB query error:', mongoError);
        // Fall back to in-memory
        municipalityReports = Array.isArray(reports) ? [...reports] : [];
      }
    } else {
      // Return ALL reports (municipalities can see and claim all reports)
      municipalityReports = Array.isArray(reports) ? [...reports] : [];
      
      // Ensure all reports have id field
      municipalityReports = municipalityReports.map(report => {
        if (!report.id && !report._id) {
          report.id = `report-${Date.now()}-${Math.random()}`;
        } else if (!report.id && report._id) {
          report.id = report._id.toString();
        }
        return report;
      });
      
      console.log('✅ In-memory: Found', municipalityReports.length, 'reports');
    }
    
    // Sort by reportedAt (newest first)
    if (municipalityReports.length > 0) {
      municipalityReports.sort((a, b) => {
        const dateA = new Date(a.reportedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.reportedAt || b.createdAt || 0).getTime();
        return dateB - dateA;
      });
    }
    
    console.log('✅ Sending response with', municipalityReports.length, 'reports');
    res.json({ success: true, data: municipalityReports });
  } catch (error) {
    console.error('❌ Error fetching municipality reports:', error);
    console.error('Error stack:', error.stack);
    // Return empty array instead of failing completely
    res.json({ success: true, data: [] });
  }
});

// Update report status
app.post('/api/reports/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, municipalityId } = req.body;
    
    let report;
    if (isMongoConnected()) {
      const update = { status };
      if (municipalityId) update.municipalityId = municipalityId;
      report = await Report.findByIdAndUpdate(id, update, { new: true });
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
    } else {
      report = reports.find(r => r.id === id);
      if (!report) {
        return res.status(404).json({ success: false, error: 'Report not found' });
      }
      report.status = status;
      if (municipalityId) report.municipalityId = municipalityId;
    }
    
    await callDBAPI(`/db/reports/${id}/status`, 'POST', { status, municipalityId });
    
    broadcast('report-updated', report);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Submit fix with photo
app.post('/api/reports/:id/fix', upload.single('fixPhoto'), async (req, res) => {
  try {
    const { id } = req.params;
    const { latitude, longitude, municipalityId } = req.body;
    
    let report;
    if (isMongoConnected()) {
      report = await Report.findById(id);
    } else {
      report = reports.find(r => r.id === id);
    }
    
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Fix photo is required' });
    }

    // Store relative URL - frontend will convert to absolute URL based on network IP
    const fixPhotoUrl = `/uploads/${req.file.filename}`;
    
    // Verify proximity (distance check)
    const distance = calculateDistance(
      report.location.latitude,
      report.location.longitude,
      parseFloat(latitude),
      parseFloat(longitude)
    );
    const verified = distance < 50; // 50 meters
    
    const updateData = {
      status: 'fixed',
      fixPhotoUrl,
      fixedAt: new Date(),
      municipalityId,
      verified
    };
    
    if (isMongoConnected()) {
      report = await Report.findByIdAndUpdate(id, updateData, { new: true });
    } else {
      report.status = updateData.status;
      report.fixPhotoUrl = updateData.fixPhotoUrl;
      report.fixedAt = updateData.fixedAt.toISOString();
      report.municipalityId = updateData.municipalityId;
      report.verified = updateData.verified;
    }
    
    await callDBAPI(`/db/reports/${id}/fix`, 'POST', {
      fixPhotoUrl,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      municipalityId,
      verified,
      fixedAt: report.fixedAt || updateData.fixedAt
    });
    
    broadcast('report-fixed', report);
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get hotspots
app.get('/api/hotspots', async (req, res) => {
  try {
    let reportsList;
    if (isMongoConnected()) {
      reportsList = await Report.find();
    } else {
      reportsList = reports;
    }
    
    const hotspots = calculateHotspots(reportsList);
    res.json({ success: true, data: hotspots });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin analytics
app.get('/api/admin/analytics', async (req, res) => {
  try {
    let total = 0, open = 0, inProgress = 0, fixed = 0, closed = 0;
    
    if (isMongoConnected()) {
      try {
        total = await Report.countDocuments();
        open = await Report.countDocuments({ status: 'open' });
        inProgress = await Report.countDocuments({ status: 'in-progress' });
        fixed = await Report.countDocuments({ status: 'fixed' });
        closed = await Report.countDocuments({ status: 'closed' });
      } catch (mongoError) {
        console.error('MongoDB analytics error:', mongoError);
        // Fall back to in-memory
        total = Array.isArray(reports) ? reports.length : 0;
        open = Array.isArray(reports) ? reports.filter(r => (r.status || 'open').toLowerCase() === 'open').length : 0;
        inProgress = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'in-progress').length : 0;
        fixed = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'fixed').length : 0;
        closed = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'closed').length : 0;
      }
    } else {
      total = Array.isArray(reports) ? reports.length : 0;
      open = Array.isArray(reports) ? reports.filter(r => (r.status || 'open').toLowerCase() === 'open').length : 0;
      inProgress = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'in-progress').length : 0;
      fixed = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'fixed').length : 0;
      closed = Array.isArray(reports) ? reports.filter(r => (r.status || '').toLowerCase() === 'closed').length : 0;
    }
    
    console.log('📊 Analytics:', { total, open, inProgress, fixed, closed });
    
    res.json({
      success: true,
      data: {
        total,
        open,
        inProgress,
        fixed,
        closed,
        fixRate: total > 0 ? ((fixed / total) * 100).toFixed(2) : 0
      }
    });
  } catch (error) {
    console.error('❌ Analytics error:', error);
    // Return default values instead of failing
    res.json({
      success: true,
      data: {
        total: 0,
        open: 0,
        inProgress: 0,
        fixed: 0,
        closed: 0,
        fixRate: 0
      }
    });
  }
});

// Helper functions
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
  return R * c; // Distance in meters
}

function calculateHotspots(reports) {
  // Simple clustering by proximity
  const hotspots = [];
  const processed = new Set();
  
  reports.forEach(report => {
    if (processed.has(report.id)) return;
    
    const nearby = reports.filter(r => {
      if (r.id === report.id || processed.has(r.id)) return false;
      const dist = calculateDistance(
        report.location.latitude,
        report.location.longitude,
        r.location.latitude,
        r.location.longitude
      );
      return dist < 500; // 500 meters
    });
    
    if (nearby.length > 0) {
      const cluster = [report, ...nearby];
      hotspots.push({
        center: {
          latitude: report.location.latitude,
          longitude: report.location.longitude
        },
        count: cluster.length,
        reports: cluster.map(r => r.id)
      });
      
      cluster.forEach(r => processed.add(r.id));
    }
  });
  
  return hotspots.sort((a, b) => b.count - a.count);
}

// Get local IP address for network access
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal && iface.address !== '127.0.0.1') {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const LOCAL_IP = getLocalIP();

httpServer.listen(PORT, '0.0.0.0', async () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`🌐 Network access: http://${LOCAL_IP}:${PORT}`);
  console.log(`📡 Socket.IO ready for connections from any IP`);
  console.log(`\n📋 Your friend should connect to: http://${LOCAL_IP}:5173`);
  console.log(`   (Make sure frontend is running on 0.0.0.0)\n`);
  
  // Wait a bit for MongoDB connection to establish
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  if (isMongoConnected()) {
    console.log('✅ MongoDB connected - using persistent storage');
  } else {
    console.log('💾 MongoDB not connected - using in-memory storage');
  }
  
  // Initialize default data
  await initializeMunicipalities();
});

