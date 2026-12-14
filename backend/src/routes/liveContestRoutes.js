const express = require('express');
const {
    getTodayContest,
    submitContest,
    getContestLeaderboard,
    getPastContests,
} = require('../controllers/liveContestController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/today', getTodayContest);
router.get('/history', getPastContests);
router.post('/:id/submit', submitContest);
router.get('/:id/leaderboard', getContestLeaderboard);

module.exports = router;