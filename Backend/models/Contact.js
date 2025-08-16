const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  position: {
    type: String,
    trim: true
  },
  tags: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tag'
  }],
  notes: {
    type: String,
    trim: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Compound unique index for email and owner
contactSchema.index({ email: 1, owner: 1 }, { unique: true });

// Post-save middleware to log activities
contactSchema.post('save', async function(doc) {
  try {
    const Activity = mongoose.model('Activity');
    await Activity.create({
      user: doc.owner,
      action: doc.isNew ? 'contact_created' : 'contact_updated',
      entityType: 'contact',
      entityId: doc._id,
      entityName: doc.name,
      metadata: {
        email: doc.email,
        company: doc.company,
        tagsCount: doc.tags ? doc.tags.length : 0
      }
    });
  } catch (error) {
    console.error('Error logging activity:', error);
  }
});

// Post-deleteOne middleware to log single deletion
contactSchema.post('deleteOne', async function(doc) {
  try {
    if (doc) {
      const Activity = mongoose.model('Activity');
      await Activity.create({
        user: doc.owner,
        action: 'contact_deleted',
        entityType: 'contact',
        entityId: doc._id,
        entityName: doc.name,
        metadata: {
          email: doc.email,
          company: doc.company
        }
      });
    }
  } catch (error) {
    console.error('Error logging delete activity:', error);
  }
});

// Post-deleteMany middleware to log bulk deletions
contactSchema.post('deleteMany', async function(result) {
  try {
    // Note: This middleware doesn't have access to the deleted documents
    // We'll handle bulk delete logging in the controller
  } catch (error) {
    console.error('Error logging bulk delete activity:', error);
  }
});

module.exports = mongoose.model('Contact', contactSchema);
