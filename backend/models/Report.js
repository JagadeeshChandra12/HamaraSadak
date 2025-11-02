import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  photoUrl: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  location: {
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    }
  },
  status: {
    type: String,
    enum: ['open', 'in-progress', 'fixed', 'closed'],
    default: 'open'
  },
  upvotes: {
    type: Number,
    default: 0
  },
  flags: {
    type: Number,
    default: 0
  },
  reportedAt: {
    type: Date,
    default: Date.now
  },
  fixedAt: {
    type: Date,
    default: null
  },
  fixPhotoUrl: {
    type: String,
    default: null
  },
  municipalityId: {
    type: String,
    default: null
  },
  verified: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Create indexes for better query performance
reportSchema.index({ 'location.latitude': 1, 'location.longitude': 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ municipalityId: 1 });
reportSchema.index({ reportedAt: -1 });

// Transform _id to id in JSON responses
reportSchema.set('toJSON', {
  transform: function(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const Report = mongoose.models.Report || mongoose.model('Report', reportSchema);

export default Report;

