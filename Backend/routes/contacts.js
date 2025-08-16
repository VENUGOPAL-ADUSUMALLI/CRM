const express = require('express');
const multer = require('multer');
const { body } = require('express-validator');
const contactController = require('../controllers/contactController');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 1024 * 1024 * 5 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv') {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// Validation middleware
const validateContact = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('phone').optional().trim(),
  body('company').optional().trim(),
  body('tags').optional().isArray(),
  body('notes').optional().trim()
];

// Routes
router.post('/', auth, validateContact, contactController.createContact);
router.get('/', auth, contactController.getContacts);
router.get('/stats', auth, contactController.getContactStats);
router.get('/:id', auth, contactController.getContact);
router.put('/:id', auth, validateContact, contactController.updateContact);
router.delete('/:id', auth, contactController.deleteContact);
router.post('/bulk-delete', auth, contactController.bulkDelete);
router.post('/import', auth, upload.single('file'), contactController.importContacts);

module.exports = router;
