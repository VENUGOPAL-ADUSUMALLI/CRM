import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    index: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    index: true
  },
  phone: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true,
    index: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  notes: {
    type: String,
    trim: true
  },
  avatar: {
    type: String, // URL to avatar image
  },
  lastInteraction: {
    type: Date,
    default: Date.now
  },
  activities: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Activity'
  }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Add text index for search functionality
contactSchema.index({ 
  name: 'text', 
  email: 'text', 
  company: 'text',
  notes: 'text' 
});

// Pre-save middleware to update lastInteraction
contactSchema.pre('save', function(next) {
  this.lastInteraction = new Date();
  next();
});

// Activity logging middleware
contactSchema.post('save', async function(doc) {
  try {
    const Activity = mongoose.model('Activity');
    await Activity.create({
      contactId: doc._id,
      owner: doc.owner,
      action: this.isNew ? 'created' : 'updated',
      details: `Contact ${this.isNew ? 'created' : 'updated'}: ${doc.name}`
    });
  } catch (error) {
    console.error('Error logging activity:', error);
  }
});

const Contact = mongoose.model('Contact', contactSchema);

export default Contact;
