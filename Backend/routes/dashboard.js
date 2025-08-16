const express = require('express');
const { auth } = require('../middleware/auth');
const { 
    getDashboardStats, 
    getRecentActivities, 
    getRecentContacts,
    getContactsByCompany,
    getActivitiesTimeline,
    getTagDistribution
} = require('../controllers/dashboardController');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', auth, getDashboardStats);

// Get recent activities
router.get('/recent-activities', auth, getRecentActivities);

// Get recent contacts
router.get('/recent-contacts', auth, getRecentContacts);

// Get chart data
router.get('/contacts-by-company', auth, getContactsByCompany);
router.get('/activities-timeline', auth, getActivitiesTimeline);
router.get('/tag-distribution', auth, getTagDistribution);

module.exports = router;
