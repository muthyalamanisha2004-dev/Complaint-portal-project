// filepath: smart-campus-complaint-system/server/controllers/authController.js

const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const normalizeRole = (value) => String(value || '').toLowerCase().trim();

// Register a new user
const register = async (req, res) => {
    const { email, password, role, name, department } = req.body;

    try {
        if (!email || !password || !role || !name || !department) {
            return res.status(400).json({
                message: 'All fields are required: email, password, role, name, department'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        const normalizedRole = normalizeRole(role);
        if (!['student', 'staff', 'admin'].includes(normalizedRole)) {
            return res.status(400).json({ message: 'Invalid role. Must be student, staff, or admin' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            email: normalizedEmail,
            password: hashedPassword,
            role: normalizedRole,
            name: name.trim(),
            department: department.trim()
        });

        await newUser.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        if (error.code === 11000) {
            return res.status(400).json({ message: 'User with this email already exists' });
        }
        res.status(500).json({ message: 'Server error during registration' });
    }
};

// Login a user
const login = async (req, res) => {
    const { email, password, role } = req.body;

    try {
        const normalizedRole = normalizeRole(role);
        const normalizedEmail = String(email || '').trim().toLowerCase();

        if (normalizedRole === 'admin') {
            const adminUser = await User.findOne({ email: normalizedEmail, role: 'admin' });
            const isEnvAdmin = normalizedEmail === String(process.env.ADMIN_EMAIL || '').trim().toLowerCase() && password === process.env.ADMIN_PASSWORD;
            if (adminUser && (await bcrypt.compare(password, adminUser.password))) {
                const token = jwt.sign(
                    { id: adminUser._id, email: adminUser.email, role: 'admin', name: adminUser.name, department: adminUser.department },
                    process.env.JWT_SECRET,
                    { expiresIn: '1h' }
                );
                return res.status(200).json({
                    token,
                    user: { id: adminUser._id, email: adminUser.email, role: 'admin', name: adminUser.name, department: adminUser.department }
                });
            }

            if (isEnvAdmin) {
                const token = jwt.sign(
                    { id: 'admin', email: normalizedEmail, role: 'admin', name: 'Admin', department: 'Administration' },
                    process.env.JWT_SECRET,
                    { expiresIn: '1h' }
                );
                return res.status(200).json({
                    token,
                    user: { id: 'admin', email: normalizedEmail, role: 'admin', name: 'Admin', department: 'Administration' }
                });
            }

            return res.status(400).json({ message: 'Invalid admin credentials' });
        }

        let user = null;
        if (normalizedRole) {
            user = await User.findOne({ email: normalizedEmail, role: normalizedRole });
        }
        if (!user) {
            user = await User.findOne({ email: normalizedEmail });
        }
        if (!user) {
            return res.status(400).json({ message: 'Email not found' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect password' });
        }
        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role, name: user.name, department: user.department },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.status(200).json({ token, user: { id: user._id, email: user.email, role: user.role, name: user.name, department: user.department } });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// Get user statistics (public)
const getUserStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const students = await User.countDocuments({ role: 'student' });
        const staff = await User.countDocuments({ role: 'staff' });
        const admins = await User.countDocuments({ role: 'admin' });

        res.json({
            totalUsers,
            students,
            staff,
            admins
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = { register, login, getUserStats };