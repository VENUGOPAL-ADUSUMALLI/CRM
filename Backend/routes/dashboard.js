import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getDashboardStats, getRecentActivities } from '../controllers/dashboardController.js';

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticateToken, getDashboardStats);

// Get recent activities
router.get('/recent-activities', authenticateToken, getRecentActivities);

export default router;
