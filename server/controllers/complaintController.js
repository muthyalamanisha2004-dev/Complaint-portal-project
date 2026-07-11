const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { sendResolutionEmail } = require('../utils/mailer');

const normalizeStatus = (value) => {
    const raw = String(value || '').trim().toLowerCase();
    const map = {
        'submitted': 'submitted',
        'pending': 'pending',
        'under review': 'under review',
        'under-review': 'under review',
        'in progress': 'in progress',
        'in-progress': 'in progress',
        'inprogress': 'in progress',
        'resolved': 'resolved',
        'rejected': 'rejected'
    };
    return map[raw] || raw;
};

// ================= CREATE COMPLAINT =================
const createComplaint = async (req, res) => {
    try {
        const { title, description, category, department, priority, dueInDays } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

        if (!title || !description || !category || !department || !priority) {
            return res.status(400).json({ message: 'Subject, description, category, department, and priority are required.' });
        }

        const complaintId = `CMP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

        const complaint = new Complaint({
            complaintId,
            title,
            description,
            category,
            department,
            priority,
            dueInDays: dueInDays || 3,
            imageUrl,
            raisedBy: req.user.id,
            status: 'submitted',
            statusHistory: [{ status: 'submitted', notes: 'Complaint submitted', updatedAt: new Date() }]
        });

        await complaint.save();

        res.status(201).json({
            message: 'Complaint submitted successfully',
            complaint
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= USER COMPLAINTS =================
const getMyComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({ raisedBy: req.user.id })
            .populate('raisedBy', 'name email')
            .populate('assignedTo', 'name email')
            .sort({ createdAt: -1 });

        res.json(complaints);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= GET BY ID =================
const getComplaintById = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id)
            .populate('raisedBy', 'name email department')
            .populate('assignedTo', 'name email department');

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        res.json(complaint);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= STATS =================
const getComplaintStats = async (req, res) => {
    try {
        const total = await Complaint.countDocuments();
        const submitted = await Complaint.countDocuments({ status: 'submitted' });
        const pending = await Complaint.countDocuments({ status: 'pending' });
        const underReview = await Complaint.countDocuments({ status: 'under review' });
        const inProgress = await Complaint.countDocuments({ status: 'in progress' });
        const resolved = await Complaint.countDocuments({ status: 'resolved' });
        const rejected = await Complaint.countDocuments({ status: 'rejected' });

        res.json({
            total,
            submitted,
            pending,
            underReview,
            inProgress,
            resolved,
            rejected
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= ASSIGN COMPLAINT =================
const assignComplaint = async (req, res) => {
    try {
        const { staffId } = req.body;

        if (!staffId) {
            return res.status(400).json({ message: 'Staff ID required' });
        }

        const staff = await User.findOne({ _id: staffId, role: 'staff' });
        if (!staff) {
            return res.status(400).json({ message: 'Invalid staff' });
        }

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        complaint.assignedTo = staffId;
        complaint.status = 'pending';
        complaint.internalRemarks = complaint.internalRemarks || 'Assigned to staff for follow-up.';
        complaint.statusHistory.push({ status: 'pending', notes: `Assigned to ${staff.name}`, changedBy: req.user.id, updatedAt: new Date() });
        complaint.updatedAt = Date.now();
        await complaint.save();

        res.json(complaint);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= UPDATE STATUS =================
const updateComplaintStatus = async (req, res) => {
    try {
        const { status, resolutionNotes, internalRemarks } = req.body;
        const normalizedStatus = normalizeStatus(status);

        const complaint = await Complaint.findById(req.params.id).populate('raisedBy');
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        if (normalizedStatus && normalizedStatus !== complaint.status) {
            complaint.statusHistory.push({
                status: normalizedStatus,
                notes: resolutionNotes || internalRemarks || 'Status updated',
                changedBy: req.user.id,
                updatedAt: new Date()
            });
        }

        if (normalizedStatus) {
            complaint.status = normalizedStatus;
        }
        if (internalRemarks !== undefined) {
            complaint.internalRemarks = internalRemarks;
        }
        if (resolutionNotes !== undefined) {
            complaint.resolutionNotes = resolutionNotes;
        }
        complaint.updatedAt = Date.now();

        if (normalizedStatus === 'resolved' && complaint.raisedBy?.email) {
            try {
                await sendResolutionEmail(
                    complaint.raisedBy.email,
                    'Complaint Resolved',
                    `Hello ${complaint.raisedBy.name}, your complaint "${complaint.title}" is resolved.`
                );
            } catch (err) {
                console.error('Email error:', err);
            }
        }

        await complaint.save();
        res.json({
            message: 'Complaint updated successfully',
            complaint
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

const updateComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }
        if (complaint.raisedBy.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You can only edit your own complaints.' });
        }
        if (complaint.status !== 'submitted') {
            return res.status(400).json({ message: 'Only complaints with Submitted status can be edited.' });
        }

        const { title, description, category, department, priority } = req.body;
        if (title) complaint.title = title;
        if (description) complaint.description = description;
        if (category) complaint.category = category;
        if (department) complaint.department = department;
        if (priority) complaint.priority = priority;
        complaint.updatedAt = Date.now();
        await complaint.save();

        res.json({ message: 'Complaint updated successfully', complaint });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

const deleteComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }
        if (complaint.raisedBy.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You can only delete your own complaints.' });
        }
        if (complaint.status !== 'submitted') {
            return res.status(400).json({ message: 'Only complaints with Submitted status can be deleted.' });
        }

        await complaint.remove();
        res.json({ message: 'Complaint deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

const getAllComplaints = async (req, res) => {
    try {
        const { status, department, priority, search } = req.query;
        const filter = {};

        if (status && status !== 'all') filter.status = normalizeStatus(status);
        if (department && department !== 'all') filter.department = department;
        if (priority && priority !== 'all') filter.priority = priority;
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { complaintId: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        const complaints = await Complaint.find(filter)
            .populate('raisedBy', 'name email')
            .populate('assignedTo', 'name email')
            .sort({ createdAt: -1 });

        res.json(complaints);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= STAFF COMPLAINTS =================
const getAssignedComplaints = async (req, res) => {
    try {
        const staffId = req.user.id || req.user._id;
        const complaints = await Complaint.find({ assignedTo: staffId })
            .populate('raisedBy', 'name email')
            .sort({ createdAt: -1 });

        res.json(complaints);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= STAFF UPDATES =================
const staffUpdateComplaint = async (req, res) => {
    try {
        const { remarks } = req.body;
        const photoUrl = req.file ? `/uploads/${req.file.filename}` : '';

        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        complaint.staffUpdates.push({
            photoUrl,
            remarks,
            updatedAt: new Date()
        });
        complaint.updatedAt = new Date();
        await complaint.save();

        res.json({
            message: 'Update submitted',
            complaint
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ================= EXPORTS =================
module.exports = {
    createComplaint,
    getMyComplaints,
    getComplaintById,
    getAllComplaints,
    assignComplaint,
    updateComplaintStatus,
    updateComplaint,
    deleteComplaint,
    getAssignedComplaints,
    staffUpdateComplaint,
    getComplaintStats
};