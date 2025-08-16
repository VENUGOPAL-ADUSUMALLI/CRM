const Contact = require('../models/Contact');
const Activity = require('../models/Activity');
const Tag = require('../models/Tag');
const mongoose = require('mongoose');

// Helper function to safely convert to ObjectId
const toObjectId = (id) => {
  try {
    return mongoose.Types.ObjectId(id);
  } catch (error) {
    return id; // Return as string if conversion fails
  }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        // Get total contacts count for this user
        const totalContacts = await Contact.countDocuments({ owner: userId });

        // Get new contacts this week
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const newContactsThisWeek = await Contact.countDocuments({
            owner: userId,
            createdAt: { $gte: oneWeekAgo }
        });

        // Get total activities count for this user
        const totalActivities = await Activity.countDocuments({ user: userId });

        // Get total tags count for this user
        const totalTags = await Tag.countDocuments({ createdBy: userId });

        res.json({
            totalContacts,
            newContactsThisWeek,
            totalActivities,
            totalTags
        });
    } catch (error) {
        console.error('Error getting dashboard stats:', error);
        res.status(500).json({ message: 'Error fetching dashboard statistics' });
    }
};

// Get contacts by company chart data
const getContactsByCompany = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const contactsByCompany = await Contact.aggregate([
            {
                $match: {
                    owner: userId,
                    company: { $exists: true, $ne: null, $ne: '' }
                }
            },
            {
                $group: {
                    _id: '$company',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            },
            {
                $limit: 5
            },
            {
                $project: {
                    company: '$_id',
                    count: 1,
                    _id: 0
                }
            }
        ]);

        res.json({ contactsByCompany });
    } catch (error) {
        console.error('Error getting contacts by company:', error);
        res.status(500).json({ message: 'Error fetching contacts by company data' });
    }
};

// Get activities timeline chart data
const getActivitiesTimeline = async (req, res) => {
    try {
        const userId = req.user.userId;
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const activitiesTimeline = await Activity.aggregate([
            {
                $match: {
                    user: userId,
                    timestamp: { $gte: thirtyDaysAgo }
                }
            },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
                        action: '$action'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.date',
                    activities: {
                        $push: {
                            action: '$_id.action',
                            count: '$count'
                        }
                    },
                    totalCount: { $sum: '$count' }
                }
            },
            {
                $sort: { _id: 1 }
            },
            {
                $project: {
                    date: '$_id',
                    activities: 1,
                    totalCount: 1,
                    _id: 0
                }
            }
        ]);

        res.json({ activitiesTimeline });
    } catch (error) {
        console.error('Error getting activities timeline:', error);
        res.status(500).json({ message: 'Error fetching activities timeline data' });
    }
};

// Get tag distribution chart data
const getTagDistribution = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const tagDistribution = await Tag.aggregate([
            {
                $match: {
                    createdBy: userId
                }
            },
            {
                $lookup: {
                    from: 'contacts',
                    localField: '_id',
                    foreignField: 'tags',
                    as: 'contactCount'
                }
            },
            {
                $project: {
                    name: 1,
                    color: 1,
                    count: { $size: '$contactCount' }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);

        res.json({ tagDistribution });
    } catch (error) {
        console.error('Error getting tag distribution:', error);
        res.status(500).json({ message: 'Error fetching tag distribution data' });
    }
};

// Get recent activities
const getRecentActivities = async (req, res) => {
    try {
        const userId = req.user.userId;
        const limit = parseInt(req.query.limit) || 5;
        
        const activities = await Activity.find({ user: userId })
            .sort({ timestamp: -1 })
            .limit(limit)
            .lean();

        res.json({
            activities
        });
    } catch (error) {
        console.error('Error getting recent activities:', error);
        res.status(500).json({ message: 'Error fetching recent activities' });
    }
};

// Get recent contacts for dashboard
const getRecentContacts = async (req, res) => {
    try {
        const userId = req.user.userId;
        const limit = parseInt(req.query.limit) || 5;
        
        const contacts = await Contact.find({ owner: userId })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate('tags', 'name color')
            .lean();

        res.json({
            contacts
        });
    } catch (error) {
        console.error('Error getting recent contacts:', error);
        res.status(500).json({ message: 'Error fetching recent contacts' });
    }
};

module.exports = {
    getDashboardStats,
    getRecentActivities,
    getRecentContacts,
    getContactsByCompany,
    getActivitiesTimeline,
    getTagDistribution
};
