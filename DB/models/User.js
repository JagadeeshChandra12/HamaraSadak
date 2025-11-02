const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic user information
  name: { type: String },
  email: { type: String, unique: true, sparse: true }, // Sparse allows null/undefined for anonymous users
  password: { type: String },
  
  // Role
  role: { 
    type: String, 
    enum: ['user', 'municipal', 'admin'], 
    default: 'user' 
  },
  
  // For anonymous users
  anonymous: { type: Boolean, default: true },
  
  // User tracking (optional)
  deviceId: { type: String },
  
  // Reports submitted
  reportsSubmitted: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Pre-save hook to hash the password before saving a new user
userSchema.pre('save', async function (next) {
  // Only hash the password if it has been modified or is new
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  
  // Generate salt and hash the password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

// Virtual field to expose _id as id for frontend compatibility
userSchema.virtual('id').get(function() {
  return this._id.toString();
});

// Ensure virtual fields are serialized
userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('User', userSchema);
