import Contact from '../models/Contact.js';
import Activity from '../models/Activity.js';
import csv from 'csv-parser';
import fs from 'fs';
import { validationResult } from 'express-validator';

// Helper function for pagination
const getPagination = (page, size) => {
  const limit = size ? +size : 10;
  const offset = page ? (page - 1) * limit : 0;
  return { limit, offset };
};

export const createContact = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const contact = new Contact({
      ...req.body,
      owner: req.user._id
    });

    await contact.save();
    res.status(201).json(contact);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    res.status(500).json({ message: 'Error creating contact', error: error.message });
  }
};

export const getContacts = async (req, res) => {
  try {
    const { page = 1, size = 10, search, tags, company, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const { limit, offset } = getPagination(page, size);

    // Build query
    const query = { owner: req.user._id };
    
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
      .sort(sort)
      .limit(limit)
      .skip(offset)
      .exec();

    const total = await Contact.countDocuments(query);

    res.json({
      totalItems: total,
      contacts,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contacts', error: error.message });
  }
};

export const getContact = async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      owner: req.user._id
    }).populate('activities');

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json(contact);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contact', error: error.message });
  }
};

export const updateContact = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json(contact);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    res.status(500).json({ message: 'Error updating contact', error: error.message });
  }
};

export const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    // Log deletion activity
    await Activity.create({
      contactId: contact._id,
      owner: req.user._id,
      action: 'deleted',
      details: `Contact deleted: ${contact.name}`
    });

    res.json({ message: 'Contact deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting contact', error: error.message });
  }
};

export const bulkDelete = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ message: 'Invalid request. IDs array required' });
    }

    const result = await Contact.deleteMany({
      _id: { $in: ids },
      owner: req.user._id
    });

    // Log bulk deletion activity
    await Activity.create({
      owner: req.user._id,
      action: 'deleted',
      details: `Bulk deletion: ${result.deletedCount} contacts`
    });

    res.json({ message: `${result.deletedCount} contacts deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: 'Error performing bulk delete', error: error.message });
  }
};

export const importContacts = async (req, res) => {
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
          owner: req.user._id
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

        // Log import activity
        await Activity.create({
          owner: req.user._id,
          action: 'imported',
          details: `CSV import: ${results.successful} successful, ${results.failed} failed`
        });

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

export const getContactStats = async (req, res) => {
  try {
    const stats = await Contact.aggregate([
      { $match: { owner: req.user._id } },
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
      owner: req.user._id,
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
