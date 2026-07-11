const Complaint = require('../models/Complaint');

const getDashboardStats = async (req, res) => {
    try {
        const total = await Complaint.countDocuments();
        const pending = await Complaint.countDocuments({ status: 'pending' });
        const inProgress = await Complaint.countDocuments({ status: 'in-progress' });
        const resolved = await Complaint.countDocuments({ status: 'resolved' });

        res.json({
            total,
            pending,
            inProgress,
            resolved
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getDashboardStats };