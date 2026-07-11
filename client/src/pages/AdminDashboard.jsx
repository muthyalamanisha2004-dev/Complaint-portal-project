import React, { useEffect, useState } from 'react';
import axios from 'axios';

const statusColors = {
    submitted: 'primary',
    pending: 'secondary',
    'under review': 'info',
    'in progress': 'warning',
    resolved: 'success',
    rejected: 'danger'
};

const AdminDashboard = () => {
    const [complaints, setComplaints] = useState([]);
    const [staffList, setStaffList] = useState([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [departmentFilter, setDepartmentFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [notesEdit, setNotesEdit] = useState({});
    const [statusEdit, setStatusEdit] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [stats, setStats] = useState({ total: 0, submitted: 0, pending: 0, underReview: 0, inProgress: 0, resolved: 0, rejected: 0 });

    const loadDashboard = async () => {
        try {
            setLoading(true);
            const [complaintsRes, statsRes, staffRes] = await Promise.all([
                axios.get('/api/complaints', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
                axios.get('/api/complaints/stats', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }),
                axios.get('/api/auth/staff', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
            ]);
            setComplaints(complaintsRes.data);
            setStats(statsRes.data);
            setStaffList(staffRes.data);
        } catch (err) {
            setError('Failed to load dashboard');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadDashboard(); }, []);

    const handleAssign = async (complaintId, staffId) => {
        try {
            if (!staffId) return alert('Select staff');
            await axios.put(`/api/complaints/${complaintId}/assign`, { staffId }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
            await loadDashboard();
        } catch (err) {
            alert('Failed to assign');
        }
    };

    const handleStatusUpdate = async (complaintId) => {
        try {
            await axios.put(`/api/complaints/${complaintId}/status`, { status: statusEdit[complaintId] || complaints.find((c) => c._id === complaintId)?.status, resolutionNotes: notesEdit[complaintId] }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
            await loadDashboard();
        } catch (err) {
            console.error(err);
        }
    };

    const filteredComplaints = complaints.filter((c) => {
        const matchesSearch = [c.title, c.complaintId, c.raisedBy?.name, c.department].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        const matchesDepartment = departmentFilter === 'all' || c.department === departmentFilter;
        const matchesPriority = priorityFilter === 'all' || c.priority === priorityFilter;
        return matchesSearch && matchesStatus && matchesDepartment && matchesPriority;
    });

    return (
        <div className="container py-4">
            <div className="row mb-4">
                <div className="col-md-3 mb-3"><div className="card bg-primary text-white h-100"><div className="card-body text-center"><i className="fas fa-clipboard-list mb-2" style={{ fontSize: '2rem' }}></i><h3 className="mb-1">{stats.total}</h3><p className="mb-0">Total Complaints</p></div></div></div>
                <div className="col-md-3 mb-3"><div className="card bg-secondary text-white h-100"><div className="card-body text-center"><i className="fas fa-clock mb-2" style={{ fontSize: '2rem' }}></i><h3 className="mb-1">{stats.pending}</h3><p className="mb-0">Pending</p></div></div></div>
                <div className="col-md-3 mb-3"><div className="card bg-warning text-white h-100"><div className="card-body text-center"><i className="fas fa-tools mb-2" style={{ fontSize: '2rem' }}></i><h3 className="mb-1">{stats.inProgress}</h3><p className="mb-0">In Progress</p></div></div></div>
                <div className="col-md-3 mb-3"><div className="card bg-success text-white h-100"><div className="card-body text-center"><i className="fas fa-check-circle mb-2" style={{ fontSize: '2rem' }}></i><h3 className="mb-1">{stats.resolved}</h3><p className="mb-0">Resolved</p></div></div></div>
            </div>

            <div className="card shadow-sm mb-4">
                <div className="card-body">
                    <h3 className="mb-3">Admin Complaints Management</h3>
                    <div className="row g-3">
                        <div className="col-md-3"><input className="form-control" placeholder="Search by title, complaint ID, student" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                        <div className="col-md-3"><select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All Status</option><option value="submitted">Submitted</option><option value="pending">Pending</option><option value="under review">Under Review</option><option value="in progress">In Progress</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select></div>
                        <div className="col-md-3"><select className="form-select" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}><option value="all">All Departments</option>{Array.from(new Set(complaints.map((c) => c.department).filter(Boolean))).map((dept) => <option key={dept} value={dept}>{dept}</option>)}</select></div>
                        <div className="col-md-3"><select className="form-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option value="all">All Priorities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
                    </div>
                </div>
            </div>

            <div className="table-responsive">
                <table className="table table-bordered table-hover bg-white">
                    <thead>
                        <tr><th>Complaint ID</th><th>Subject</th><th>Status</th><th>Department</th><th>Priority</th><th>Student</th><th>Assigned Staff</th><th>Assign</th><th>Status Update</th><th>Remarks</th></tr>
                    </thead>
                    <tbody>
                        {filteredComplaints.map((c) => (
                            <tr key={c._id}>
                                <td>{c.complaintId || c._id}</td>
                                <td>{c.title}</td>
                                <td><span className={`badge bg-${statusColors[c.status] || 'secondary'}`}>{c.status}</span></td>
                                <td>{c.department}</td>
                                <td>{c.priority}</td>
                                <td>{c.raisedBy?.name || c.raisedBy?.email}</td>
                                <td>{c.assignedTo?.name || 'Unassigned'}</td>
                                <td><select className="form-select form-select-sm" onChange={(e) => handleAssign(c._id, e.target.value)}><option value="">Select Staff</option>{staffList.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></td>
                                <td><select className="form-select form-select-sm" value={statusEdit[c._id] || c.status} onChange={(e) => setStatusEdit((prev) => ({ ...prev, [c._id]: e.target.value }))}><option value="submitted">Submitted</option><option value="pending">Pending</option><option value="under review">Under Review</option><option value="in progress">In Progress</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select><button className="btn btn-sm btn-primary mt-1" onClick={() => handleStatusUpdate(c._id)}>Update</button></td>
                                <td><input className="form-control form-control-sm" value={notesEdit[c._id] || ''} onChange={(e) => setNotesEdit((prev) => ({ ...prev, [c._id]: e.target.value }))} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminDashboard;