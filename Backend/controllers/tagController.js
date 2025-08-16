const Tag = require('../models/Tag');
const Contact = require('../models/Contact');
const Activity = require('../models/Activity');

// Get all tags for a user
const getTags = async (req, res) => {
  try {
    const tags = await Tag.find({ createdBy: req.user.userId })
      .sort({ usageCount: -1, name: 1 });
    
    res.json(tags);
  } catch (error) {
    console.error('Error fetching tags:', error);
    res.status(500).json({ message: 'Error fetching tags' });
  }
};

// Create a new tag
const createTag = async (req, res) => {
  try {
    const { name, color } = req.body;
    
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Tag name is required' });
    }

    // Check if tag already exists for this user
    const existingTag = await Tag.findOne({ 
      name: name.trim(), 
      createdBy: req.user.userId 
    });
    
    if (existingTag) {
      return res.status(400).json({ message: 'Tag already exists' });
    }

    const tag = new Tag({
      name: name.trim(),
      color: color || '#6B7280',
      createdBy: req.user.userId
    });

    await tag.save();

    // Log activity
    await Activity.create({
      user: req.user.userId,
      action: 'tag_created',
      entityType: 'tag',
      entityId: tag._id,
      entityName: tag.name,
      metadata: { color: tag.color }
    });

    res.status(201).json(tag);
  } catch (error) {
    console.error('Error creating tag:', error);
    res.status(500).json({ message: 'Error creating tag' });
  }
};

// Update a tag
const updateTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const tag = await Tag.findOne({ 
      _id: id, 
      createdBy: req.user.userId 
    });

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    if (name && name.trim()) {
      // Check if new name conflicts with existing tag
      const existingTag = await Tag.findOne({ 
        name: name.trim(), 
        createdBy: req.user.userId,
        _id: { $ne: id }
      });
      
      if (existingTag) {
        return res.status(400).json({ message: 'Tag name already exists' });
      }
      
      tag.name = name.trim();
    }

    if (color) {
      tag.color = color;
    }

    await tag.save();

    // Log activity
    await Activity.create({
      user: req.user.userId,
      action: 'tag_updated',
      entityType: 'tag',
      entityId: tag._id,
      entityName: tag.name,
      metadata: { color: tag.color }
    });

    res.json(tag);
  } catch (error) {
    console.error('Error updating tag:', error);
    res.status(500).json({ message: 'Error updating tag' });
  }
};

// Delete a tag
const deleteTag = async (req, res) => {
  try {
    const { id } = req.params;

    const tag = await Tag.findOne({ 
      _id: id, 
      createdBy: req.user.userId 
    });

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    // Check if tag is being used by any contacts
    const contactsUsingTag = await Contact.countDocuments({
      tags: id,
      owner: req.user.userId
    });

    if (contactsUsingTag > 0) {
      return res.status(400).json({ 
        message: `Cannot delete tag. It is being used by ${contactsUsingTag} contact(s).` 
      });
    }

    // Log activity before deletion
    await Activity.create({
      user: req.user.userId,
      action: 'tag_deleted',
      entityType: 'tag',
      entityId: tag._id,
      entityName: tag.name,
      metadata: { color: tag.color }
    });

    await Tag.findByIdAndDelete(id);

    res.json({ message: 'Tag deleted successfully' });
  } catch (error) {
    console.error('Error deleting tag:', error);
    res.status(500).json({ message: 'Error deleting tag' });
  }
};

// Update tag usage count
const updateTagUsageCount = async (tagIds) => {
  try {
    if (!Array.isArray(tagIds)) return;

    for (const tagId of tagIds) {
      const usageCount = await Contact.countDocuments({ tags: tagId });
      await Tag.findByIdAndUpdate(tagId, { usageCount });
    }
  } catch (error) {
    console.error('Error updating tag usage count:', error);
  }
};

module.exports = {
  getTags,
  createTag,
  updateTag,
  deleteTag,
  updateTagUsageCount
};
