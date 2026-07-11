const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
    complaintId: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String },
    attachmentUrl: { type: String },
    status: {
        type: String,
        enum: ['submitted', 'pending', 'under review', 'in progress', 'resolved', 'rejected'],
        default: 'submitted'
    },
    category: { type: String, required: true },
    department: { type: String, required: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    dueInDays: {
        type: Number,
        required: true,
        enum: [1, 2, 3],
        default: 3
    },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    internalRemarks: { type: String },
    resolutionNotes: { type: String },
    date: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    staffUpdates: [{
        photoUrl: String,
        remarks: String,
        updatedAt: { type: Date, default: Date.now }
    }],
    statusHistory: [{
        status: String,
        notes: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);