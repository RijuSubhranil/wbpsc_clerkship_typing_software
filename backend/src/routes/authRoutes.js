const express = require('express');
const rateLimit = require('express-rate-limit');
const {
    signup,
    login,
    forgotPassword,
    getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

const resetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: {
        success: false,
        message: 'Too many password reset attempts. Try again after 15 minutes.',
    },
});

router.post('/signup', signup);
router.post('/login', login);
router.post('/forgot-password', resetLimiter, forgotPassword);
router.get('/me', protect, getMe);

module.exports = router;