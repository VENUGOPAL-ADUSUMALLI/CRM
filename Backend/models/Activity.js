const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  action: {
    type: String,
    enum: [
      'contact_created', 
      'contact_updated', 
      'contact_deleted',
      'bulk_import', 
      'bulk_delete', 
      'user_login',
      'tag_created',
      'tag_updated',
      'tag_deleted'
    ],
    required: true
  },
  entityType: { 
    type: String,
    enum: ['contact', 'user', 'tag'],
    required: true
  },
  entityId: { 
    type: mongoose.Schema.Types.ObjectId 
  },
  entityName: { 
    type: String 
  },
  metadata: { 
    type: mongoose.Schema.Types.Mixed 
  },
  timestamp: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true
});

// Index for efficient querying
activitySchema.index({ user: 1, timestamp: -1 });
activitySchema.index({ entityType: 1, entityId: 1 });

module.exports = mongoose.model('Activity', activitySchema);
