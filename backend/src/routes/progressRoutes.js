const express = require('express');
const {
    getProgressOverview,
    getResultById,
} = require('../controllers/progressController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/overview', getProgressOverview);
router.get('/results/:id', getResultById);

module.exports = router;