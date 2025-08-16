const Activity = require('../models/Activity');
const mongoose = require('mongoose');

// Helper function to safely convert to ObjectId
const toObjectId = (id) => {
  try {
    return mongoose.Types.ObjectId(id);
  } catch (error) {
    return id; // Return as string if conversion fails
  }
};

// Get activities with pagination and filtering
const getActivities = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 0;
    const limit = parseInt(req.query.limit) || 20;
    const action = req.query.action;
    const entityType = req.query.entityType;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    console.log('Fetching activities for user:', req.user.userId);
    console.log('Query params:', { page, limit, action, entityType, startDate, endDate });

    // Build query - use string comparison for user ID
    const query = { user: req.user.userId };
    
    if (action) {
      query.action = action;
    }
    
    if (entityType) {
      query.entityType = entityType;
    }
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        query.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        query.timestamp.$lte = new Date(endDate);
      }
    }

    console.log('Final query:', JSON.stringify(query, null, 2));

    // Get total count for pagination
    const total = await Activity.countDocuments(query);
    console.log('Total activities found:', total);
    
    // Get activities with pagination
    const activities = await Activity.find(query)
      .sort({ timestamp: -1 })
      .skip(page * limit)
      .limit(limit)
      .populate('user', 'name email')
      .lean();

    console.log('Activities fetched:', activities.length);
    console.log('Activities actions:', activities.map(a => a.action));
    console.log('Contact updated activities:', activities.filter(a => a.action === 'contact_updated'));

    // Calculate next cursor for infinite scroll
    const hasNextPage = (page + 1) * limit < total;
    const nextCursor = hasNextPage ? page + 1 : null;

    const response = {
      activities,
      pagination: {
        page,
        limit,
        total,
        hasNextPage,
        nextCursor
      }
    };

    console.log('Sending response with', activities.length, 'activities');
    res.json(response);
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({ message: 'Error fetching activities' });
  }
};

// Get activity statistics
const getActivityStats = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const stats = await Activity.aggregate([
      {
        $match: {
          user: req.user.userId,
          timestamp: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            action: '$action',
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.action',
          totalCount: { $sum: '$count' },
          dailyActivity: {
            $push: {
              date: '$_id.date',
              count: '$count'
            }
          }
        }
      }
    ]);

    res.json(stats);
  } catch (error) {
    console.error('Error fetching activity stats:', error);
    res.status(500).json({ message: 'Error fetching activity stats' });
  }
};

// Log user login activity
const logUserLogin = async (userId) => {
  try {
    await Activity.create({
      user: userId,
      action: 'user_login',
      entityType: 'user',
      entityId: userId,
      entityName: 'User Login',
      metadata: { timestamp: new Date() }
    });
  } catch (error) {
    console.error('Error logging user login:', error);
  }
};

module.exports = {
  getActivities,
  getActivityStats,
  logUserLogin
};
