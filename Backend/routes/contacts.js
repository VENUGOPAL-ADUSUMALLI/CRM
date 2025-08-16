import express from 'express';
import multer from 'multer';
import { body } from 'express-validator';
import * as contactController from '../controllers/contactController.js';
import { authenticateToken } from '../middleware/auth.js';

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
router.post('/', authenticateToken, validateContact, contactController.createContact);
router.get('/', authenticateToken, contactController.getContacts);
router.get('/stats', authenticateToken, contactController.getContactStats);
router.get('/:id', authenticateToken, contactController.getContact);
router.put('/:id', authenticateToken, validateContact, contactController.updateContact);
router.delete('/:id', authenticateToken, contactController.deleteContact);
router.post('/bulk-delete', authenticateToken, contactController.bulkDelete);
router.post('/import', authenticateToken, upload.single('file'), contactController.importContacts);

export default router;
