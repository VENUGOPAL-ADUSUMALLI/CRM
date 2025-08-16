const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const {
  getTags,
  createTag,
  updateTag,
  deleteTag
} = require('../controllers/tagController');

// All routes require authentication
router.use(auth);

// GET /api/tags - Get all tags for the user
router.get('/', getTags);

// POST /api/tags - Create a new tag
router.post('/', createTag);

// PUT /api/tags/:id - Update a tag
router.put('/:id', updateTag);

// DELETE /api/tags/:id - Delete a tag
router.delete('/:id', deleteTag);

module.exports = router;
