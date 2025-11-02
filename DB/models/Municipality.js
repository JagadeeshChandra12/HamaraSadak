const mongoose = require('mongoose');

const municipalitySchema = new mongoose.Schema({
  // Municipality identification
  municipalityId: { type: String, required: true, unique: true },
  
  // Authentication
  token: { type: String, required: true, unique: true },
  
  // Basic information
  name: { type: String, required: true },
  area: { type: String, required: true },
  
  // Contact details
  email: { type: String },
  phone: { type: String },
  
  // Status
  active: { type: Boolean, default: true },
  
  // Stats (optional, can be calculated)
  totalReports: { type: Number, default: 0 },
  resolvedReports: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Virtual field to expose _id as id for frontend compatibility
municipalitySchema.virtual('id').get(function() {
  return this._id.toString();
});

// Ensure virtual fields are serialized
municipalitySchema.set('toJSON', { virtuals: true });
municipalitySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Municipality', municipalitySchema);
