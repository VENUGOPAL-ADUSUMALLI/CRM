const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const {
  getActivities,
  getActivityStats
} = require('../controllers/activityController');

// All routes require authentication
router.use(auth);

// GET /api/activities - Get activities with pagination and filtering
router.get('/', getActivities);

// GET /api/activities/stats - Get activity statistics
router.get('/stats', getActivityStats);

module.exports = router;
