import Contact from '../models/Contact.js';
import Activity from '../models/Activity.js';

// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
    try {
        // Get total contacts count
        const totalContacts = await Contact.countDocuments();

        // Get active contacts (contacted in last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const activeContacts = await Contact.countDocuments({
            lastContactedAt: { $gte: thirtyDaysAgo }
        });

        // Get total activities count
        const totalActivities = await Activity.countDocuments();

        // Get unique tags count
        const uniqueTags = await Contact.distinct('tags');
        const tagsCount = uniqueTags.length;

        res.json({
            totalContacts,
            activeContacts,
            totalActivities,
            tags: tagsCount
        });
    } catch (error) {
        console.error('Error getting dashboard stats:', error);
        res.status(500).json({ message: 'Error fetching dashboard statistics' });
    }
};

// Get recent activities
export const getRecentActivities = async (req, res) => {
    try {
        const activities = await Activity.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('contact', 'name email');

        res.json(activities);
    } catch (error) {
        console.error('Error getting recent activities:', error);
        res.status(500).json({ message: 'Error fetching recent activities' });
    }
};
