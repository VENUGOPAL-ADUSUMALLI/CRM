const Contact = require('../models/Contact');
const Activity = require('../models/Activity');
const Tag = require('../models/Tag');
const csv = require('csv-parser');
const fs = require('fs');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

// Helper function for pagination
const getPagination = (page, size) => {
  const limit = size ? +size : 10;
  const offset = page ? (page - 1) * limit : 0;
  return { limit, offset };
};

const createContact = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const contact = new Contact({
      ...req.body,
      owner: req.user.userId
    });

    await contact.save();
    
    // Update tag usage counts if tags are provided
    if (req.body.tags && req.body.tags.length > 0) {
      const { updateTagUsageCount } = require('./tagController');
      await updateTagUsageCount(req.body.tags);
    }
    
    res.status(201).json(contact);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    res.status(500).json({ message: 'Error creating contact', error: error.message });
  }
};

const getContacts = async (req, res) => {
  try {
    const { page = 1, size = 10, search, tags, company, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const { limit, offset } = getPagination(page, size);

    // Build query
    const query = { owner: req.user.userId };
    
    // Search functionality
    if (search) {
      query.$text = { $search: search };
    }

    // Filter by tags
    if (tags) {
      query.tags = { $in: tags.split(',') };
    }

    // Filter by company
    if (company) {
      query.company = company;
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const contacts = await Contact.find(query)
      .populate('tags', 'name color')
      .sort(sort)
      .limit(limit)
      .skip(offset)
      .exec();

    const total = await Contact.countDocuments(query);

    res.json({
      contacts,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(size),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contacts', error: error.message });
  }
};

const getContact = async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      owner: req.user.userId
    }).populate('tags', 'name color');

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json(contact);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contact', error: error.message });
  }
};

const updateContact = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Get the contact before updating to log activity
    const existingContact = await Contact.findOne({
      _id: req.params.id,
      owner: req.user.userId
    });

    if (!existingContact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    // Update the contact
    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.userId },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).populate('tags', 'name color');

    // Log the update activity
    const Activity = require('../models/Activity');
    const activityData = {
      user: req.user.userId,
      action: 'contact_updated',
      entityType: 'contact',
      entityId: contact._id,
      entityName: contact.name,
      metadata: {
        email: contact.email,
        company: contact.company,
        tagsCount: contact.tags ? contact.tags.length : 0,
        previousName: existingContact.name,
        previousEmail: existingContact.email
      }
    };

    console.log('Creating update activity log:', activityData);
    console.log('User ID from token:', req.user.userId);
    console.log('User ID type:', typeof req.user.userId);
    const activity = await Activity.create(activityData);
    console.log('Update activity created successfully:', activity._id);
    console.log('Activity user ID:', activity.user);

    // Update tag usage counts if tags were changed
    if (req.body.tags) {
      const { updateTagUsageCount } = require('./tagController');
      await updateTagUsageCount(req.body.tags);
    }

    res.json(contact);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    res.status(500).json({ message: 'Error updating contact', error: error.message });
  }
};

const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      owner: req.user.userId
    });

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    console.log('Deleting contact:', contact.name, 'ID:', contact._id);

    // Log the deletion activity before deleting
    const Activity = require('../models/Activity');
    const activityData = {
      user: req.user.userId,
      action: 'contact_deleted',
      entityType: 'contact',
      entityId: contact._id,
      entityName: contact.name,
      metadata: {
        email: contact.email,
        company: contact.company,
        tagsCount: contact.tags ? contact.tags.length : 0
      }
    };

    console.log('Creating activity log:', activityData);
    const activity = await Activity.create(activityData);
    console.log('Activity created successfully:', activity._id);

    // Delete the contact
    await Contact.findByIdAndDelete(req.params.id);
    console.log('Contact deleted successfully');

    // Update tag usage counts if contact had tags
    if (contact.tags && contact.tags.length > 0) {
      const { updateTagUsageCount } = require('./tagController');
      await updateTagUsageCount(contact.tags);
    }

    res.json({ message: 'Contact deleted successfully' });
  } catch (error) {
    console.error('Error in deleteContact:', error);
    res.status(500).json({ message: 'Error deleting contact', error: error.message });
  }
};

const bulkDelete = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ message: 'Invalid request. IDs array required' });
    }

    // Get contacts before deletion to log activities and update tag usage counts
    const contactsToDelete = await Contact.find({
      _id: { $in: ids },
      owner: req.user.userId
    });

    // Log activities for each contact being deleted
    const Activity = require('../models/Activity');
    const activityPromises = contactsToDelete.map(contact => 
      Activity.create({
        user: req.user.userId,
        action: 'contact_deleted',
        entityType: 'contact',
        entityId: contact._id,
        entityName: contact.name,
        metadata: {
          email: contact.email,
          company: contact.company,
          tagsCount: contact.tags ? contact.tags.length : 0
        }
      })
    );

    // Log all activities
    await Promise.all(activityPromises);

    // Delete the contacts
    const result = await Contact.deleteMany({
      _id: { $in: ids },
      owner: req.user.userId
    });

    // Update tag usage counts for all affected tags
    const allTagIds = contactsToDelete.reduce((acc, contact) => {
      if (contact.tags) {
        acc.push(...contact.tags);
      }
      return acc;
    }, []);

    if (allTagIds.length > 0) {
      const { updateTagUsageCount } = require('./tagController');
      await updateTagUsageCount(allTagIds);
    }

    res.json({ message: `${result.deletedCount} contacts deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: 'Error performing bulk delete', error: error.message });
  }
};

const importContacts = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const results = {
    successful: 0,
    failed: 0,
    errors: []
  };

  try {
    const contacts = [];
    
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => {
        contacts.push({
          ...data,
          owner: req.user.userId
        });
      })
      .on('end', async () => {
        for (const contact of contacts) {
          try {
            await Contact.create(contact);
            results.successful++;
          } catch (error) {
            results.failed++;
            results.errors.push({
              row: contact,
              error: error.message
            });
          }
        }

        // Delete the temporary file
        fs.unlinkSync(req.file.path);

        res.json(results);
      });
  } catch (error) {
    // Delete the temporary file if it exists
    if (req.file && req.file.path) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Error importing contacts', error: error.message });
  }
};

const getContactStats = async (req, res) => {
  try {
    const stats = await Contact.aggregate([
      { $match: { owner: req.user.userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          companies: { $addToSet: '$company' },
          tags: { $addToSet: '$tags' }
        }
      }
    ]);

    const newContactsThisWeek = await Contact.countDocuments({
      owner: req.user.userId,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    res.json({
      totalContacts: stats[0]?.total || 0,
      totalCompanies: stats[0]?.companies.length || 0,
      totalTags: stats[0]?.tags.flat().length || 0,
      newContactsThisWeek
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contact statistics', error: error.message });
  }
};

module.exports = {
  createContact,
  getContacts,
  getContact,
  updateContact,
  deleteContact,
  bulkDelete,
  importContacts,
  getContactStats
};
