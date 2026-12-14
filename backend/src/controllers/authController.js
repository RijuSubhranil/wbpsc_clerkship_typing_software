const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { generateRecoveryKey } = require('../utils/recoveryKey');

const signToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
};

// POST /api/auth/signup
const signup = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and password are required.',
            });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'An account with this email already exists.',
            });
        }

        const { plainKey, hash } = await generateRecoveryKey();

        const user = await User.create({
            name,
            email,
            password,
            recoveryKeyHash: hash,
        });

        const token = signToken(user._id);

        res.status(201).json({
            success: true,
            message:
                'Account created. Save your Backup Recovery Key safely—it is shown only once.',
            token,
            recoveryKey: plainKey,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required.',
            });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
            '+password'
        );

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        const token = signToken(user._id);

        res.status(200).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
    try {
        const { email, recoveryKey, newPassword } = req.body;

        if (!email || !recoveryKey || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Email, Backup Recovery Key, and new password are required.',
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters long.',
            });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
            '+recoveryKeyHash +password'
        );

        if (!user || !(await user.compareRecoveryKey(recoveryKey))) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or Backup Recovery Key.',
            });
        }

        // Rotate recovery key so the used key can never be reused
        const { plainKey: newRecoveryKey, hash: newHash } = await generateRecoveryKey();

        user.password = newPassword;
        user.recoveryKeyHash = newHash;
        await user.save();

        const token = signToken(user._id);

        res.status(200).json({
            success: true,
            message:
                'Password reset successful. Save your NEW Backup Recovery Key—the old key is now invalid.',
            token,
            newRecoveryKey,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/auth/me
const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            createdAt: req.user.createdAt,
        },
    });
};

module.exports = { signup, login, forgotPassword, getMe };