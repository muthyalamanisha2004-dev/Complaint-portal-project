import React, { useState } from 'react';
import axios from 'axios';
import { useHistory } from 'react-router-dom';

const ComplaintForm = () => {
    const history = useHistory();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [department, setDepartment] = useState('');
    const [priority, setPriority] = useState('medium');
    const [dueInDays, setDueInDays] = useState(3);
    const [image, setImage] = useState(null);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSuccess('');
        setError('');

        if (!title.trim() || !description.trim() || !category || !department || !priority) {
            setError('Please fill in the subject, description, category, department, and priority fields.');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setError('You are not logged in. Please log in again.');
                return;
            }
            const formData = new FormData();
            formData.append('title', title.trim());
            formData.append('description', description.trim());
            formData.append('category', category);
            formData.append('department', department);
            formData.append('priority', priority);
            formData.append('dueInDays', dueInDays);
            if (image) formData.append('image', image);

            await axios.post('/api/complaints', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${token}`
                }
            });

            setSuccess('Complaint submitted successfully. Redirecting to your dashboard...');
            setTitle('');
            setDescription('');
            setCategory('');
            setDepartment('');
            setPriority('medium');
            setDueInDays(3);
            setImage(null);
            window.setTimeout(() => history.push('/my-complaints'), 700);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit complaint. Please try again.');
        }
    };

    return (
        <div className="container py-4">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="card shadow p-4 border-0">
                        <h2 className="mb-4 text-center" style={{ color: 'var(--primary-blue)' }}>Submit Complaint</h2>
                        {error && <div className="alert alert-danger">{error}</div>}
                        {success && <div className="alert alert-success"><i className="fas fa-check-circle me-2"></i>{success}</div>}
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label">Subject</label>
                                    <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} required />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label">Category</label>
                                    <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)} required>
                                        <option value="">Select Category</option>
                                        <option value="Hostel">Hostel</option>
                                        <option value="Transport">Transport</option>
                                        <option value="Mess">Mess</option>
                                        <option value="Maintenance">Maintenance</option>
                                        <option value="Classroom">Classroom</option>
                                        <option value="Lab">Lab</option>
                                        <option value="Canteen">Canteen</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label">Department</label>
                                    <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)} required>
                                        <option value="">Select Department</option>
                                        <option value="IT">IT</option>
                                        <option value="CSE">CSE</option>
                                        <option value="CSD">CSD</option>
                                        <option value="MECH">MECH</option>
                                        <option value="ECE">ECE</option>
                                        <option value="EEE">EEE</option>
                                        <option value="EIE">EIE</option>
                                        <option value="Hostel">Hostel</option>
                                        <option value="Transport">Transport</option>
                                        <option value="Mess">Mess</option>
                                        <option value="Maintenance">Maintenance</option>
                                    </select>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label">Priority</label>
                                    <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)} required>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                        <option value="urgent">Urgent</option>
                                    </select>
                                </div>
                                <div className="col-12">
                                    <label className="form-label">Description</label>
                                    <textarea className="form-control" rows="5" value={description} onChange={(e) => setDescription(e.target.value)} required />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label">Expected Resolution</label>
                                    <select className="form-select" value={dueInDays} onChange={(e) => setDueInDays(Number(e.target.value))}>
                                        <option value={1}>Within 1 day</option>
                                        <option value={2}>Within 2 days</option>
                                        <option value={3}>More days</option>
                                    </select>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label">Attachment (optional)</label>
                                    <input type="file" className="form-control" accept="image/*,.pdf" onChange={(e) => setImage(e.target.files[0])} />
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary w-100 mt-4">Submit Complaint</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ComplaintForm;