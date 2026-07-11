const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User');

// Get complaint statistics (public)
router.get('/complaints', async (req, res) => {
    try {
        console.log("Fetching complaint statistics...");

        const totalComplaints = await Complaint.countDocuments();

        const pendingComplaints = await Complaint.countDocuments({
            status: "pending"
        });

        const inProgressComplaints = await Complaint.countDocuments({
            status: "in-progress"
        });

        const resolvedComplaints = await Complaint.countDocuments({
            status: "resolved"
        });

        // Calculate average response time
        const resolvedComplaintsWithUpdates = await Complaint.find({
            status: "resolved",
            "staffUpdates.0": { $exists: true }
        });

        let totalResponseTime = 0;
        let countWithResponseTime = 0;

        resolvedComplaintsWithUpdates.forEach((complaint) => {
            if (
                complaint.staffUpdates &&
                complaint.staffUpdates.length > 0
            ) {
                const firstUpdate = complaint.staffUpdates[0];
                const responseTime =
                    new Date(firstUpdate.updatedAt) -
                    new Date(complaint.date);

                totalResponseTime += responseTime;
                countWithResponseTime++;
            }
        });

        const avgResponseTime =
            countWithResponseTime > 0
                ? Math.round(
                      totalResponseTime /
                          countWithResponseTime /
                          (1000 * 60 * 60)
                  )
                : 24;

        const stats = {
            total: totalComplaints,
            pending: pendingComplaints,
            inProgress: inProgressComplaints,
            resolved: resolvedComplaints,
            avgResponseTime
        };

        console.log("Complaint Stats:", stats);

        res.json(stats);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
});

// Get user statistics
router.get('/users', async (req, res) => {
    try {

        const totalUsers = await User.countDocuments();

        const studentCount = await User.countDocuments({
            role: "student"
        });

        const staffCount = await User.countDocuments({
            role: "staff"
        });

        res.json({
            total: totalUsers,
            students: studentCount,
            staff: staffCount
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Server Error"
        });
    }
});

module.exports = router;