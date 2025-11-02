const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Serve static files (uploaded photos) - PUBLIC access with CORS
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'), {
  setHeaders: (res, filePath) => {
    // Set CORS headers for images
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
  }
}));
app.use(express.static(path.join(__dirname, 'public')));

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
const userRoutes = require('./routes/userRoutes');
const potholeRoutes = require('./routes/potholeRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require("./routes/adminRoutes");

app.use('/api/users', userRoutes);
app.use('/api/potholes', potholeRoutes);
app.use('/api/reports', reportRoutes);
app.use("/api/admin", adminRoutes);

app.get('/', (req, res) => {
  res.send('🚧 Pothole Reporting System API Running');
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

// *** The redundant lines that were here have been removed ***
