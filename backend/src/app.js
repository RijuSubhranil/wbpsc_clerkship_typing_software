const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const testRoutes = require('./routes/testRoutes');
const liveContestRoutes = require('./routes/liveContestRoutes');
const progressRoutes = require('./routes/progressRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security & CORS
app.use(helmet());
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    })
);

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: {
        success: false,
        message: 'Too many requests, please try again later.',
    },
});
app.use('/api', apiLimiter);

// Body parser
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'WBPSC Clerkship Typing API is running',
        timestamp: new Date(),
    });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/live-contests', liveContestRoutes);
app.use('/api/progress', progressRoutes);

// 404 handler (Express v5 syntax)
app.all('/{*splat}', (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
    });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;