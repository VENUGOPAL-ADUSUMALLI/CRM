const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  color: { 
    type: String, 
    default: '#6B7280' // gray-500
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  usageCount: { 
    type: Number, 
    default: 0 
  }
}, {
  timestamps: true
});

// Compound unique index for name and createdBy to allow same tag names for different users
tagSchema.index({ name: 1, createdBy: 1 }, { unique: true });

// Pre-save middleware to ensure color is always set
tagSchema.pre('save', function(next) {
  if (!this.color) {
    this.color = '#6B7280';
  }
  next();
});

module.exports = mongoose.model('Tag', tagSchema);
