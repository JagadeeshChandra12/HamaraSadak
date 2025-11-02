const mongoose = require('mongoose');

// This model can be used for tracking unique pothole locations
// that may have multiple reports
const potholeSchema = new mongoose.Schema({
  // Location
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  
  // Address (optional, can be reverse geocoded)
  address: { type: String },
  
  // Associated reports
  reports: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Report' }],
  
  // Images from all reports
  images: [String],
  
  // Status based on latest report
  status: {
    type: String,
    enum: ['open', 'in-progress', 'fixed'],
    default: 'open'
  },
  
  // Original reporter
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  // Severity (can be calculated from number of reports)
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  
  // Municipality assigned
  municipalityId: { type: String },
  
  // Timestamps
  lastReportedAt: { type: Date, default: Date.now },
  fixedAt: { type: Date }
}, {
  timestamps: true
});

// Geospatial index for location-based queries
potholeSchema.index({ location: '2dsphere' });

// Virtual field to expose _id as id for frontend compatibility
potholeSchema.virtual('id').get(function() {
  return this._id.toString();
});

// Ensure virtual fields are serialized
potholeSchema.set('toJSON', { virtuals: true });
potholeSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Pothole', potholeSchema);

