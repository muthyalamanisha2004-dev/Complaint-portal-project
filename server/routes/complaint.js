const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/isAdmin');
const upload = require('../middleware/upload');
const isStaff = require('../middleware/isStaff');
const {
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
} = require('../controllers/complaintController');

router.get('/stats', getComplaintStats);

router.post('/', authMiddleware, upload.single('image'), createComplaint);
router.get('/my', authMiddleware, getMyComplaints);
router.get('/assigned', authMiddleware, isStaff, getAssignedComplaints);
router.post('/:id/staff-update', authMiddleware, isStaff, upload.single('photo'), staffUpdateComplaint);
router.patch('/:id', authMiddleware, updateComplaint);
router.delete('/:id', authMiddleware, deleteComplaint);
router.put('/:id/assign', authMiddleware, isAdmin, assignComplaint);
router.put('/:id/status', authMiddleware, isAdmin, updateComplaintStatus);
router.get('/', authMiddleware, isAdmin, getAllComplaints);
router.get('/:id', authMiddleware, getComplaintById);

module.exports = router;

