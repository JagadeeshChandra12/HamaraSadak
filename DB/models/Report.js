const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  // User/Municipality references
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  municipalityId: { type: String, default: null },
  
  // Report ID and Token for tracking
  reportId: { type: String, required: true, unique: true },
  token: { type: String, required: true, unique: true },
  
  // Photo URLs
  photoUrl: { type: String, required: true },
  fixPhotoUrl: { type: String, default: null },
  
  // Description
  description: { type: String, default: '' },
  
  // Location
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  
  // Status
  status: {
    type: String,
    enum: ['open', 'in-progress', 'fixed'],
    default: 'open'
  },
  
  // Community engagement
  upvotes: { type: Number, default: 0 },
  flags: { type: Number, default: 0 },
  
  // Fix verification
  verified: { type: Boolean, default: false },
  
  // Timestamps
  reportedAt: { type: Date, default: Date.now },
  fixedAt: { type: Date, default: null }
}, {
  timestamps: true // Adds createdAt and updatedAt automatically
});

// Index for geospatial queries
reportSchema.index({ location: '2dsphere' });

// Virtual field to expose _id as id for frontend compatibility
reportSchema.virtual('id').get(function() {
  return this._id.toString();
});

// Ensure virtual fields are serialized
reportSchema.set('toJSON', { virtuals: true });
reportSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Report', reportSchema);
