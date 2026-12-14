const LiveContest = require('../models/LiveContest');
const Result = require('../models/Result');
const { evaluateTyping } = require('../utils/scoringEngine');
const {
    ensureTodayLiveContest,
    finalizeContestLeaderboard,
} = require('../utils/liveContestScheduler');

// Helper to compute live rankings on the fly if contest is still running
const buildRankedList = (results) => {
    const sorted = [...results].sort((a, b) => b.marks - a.marks);
    let currentRank = 1;

    return sorted.map((r, i) => {
        if (i > 0 && r.marks < sorted[i - 1].marks) {
            currentRank = i + 1;
        }
        return {
            rank: currentRank,
            userId: r.user._id,
            userName: r.user.name,
            marks: r.marks,
            grossWpm: r.grossWpm,
            netWpm: r.netWpm,
            accuracy: r.accuracy,
            typedWordsCount: r.typedWordsCount,
            majorMistakes: r.majorMistakes,
            minorMistakes: r.minorMistakes,
            qualified: r.qualified,
        };
    });
};

// GET /api/live-contests/today
const getTodayContest = async (req, res, next) => {
    try {
        const contest = await ensureTodayLiveContest();

        const existingResult = await Result.findOne({
            user: req.user._id,
            liveContest: contest._id,
        });

        // Do NOT expose passage before 7:00 PM IST scheduledStartAt
        const isStarted = contest.status === 'live' || contest.status === 'completed';

        res.status(200).json({
            success: true,
            serverTime: new Date(),
            alreadySubmitted: Boolean(existingResult),
            myResult: existingResult || null,
            contest: {
                _id: contest._id,
                contestDate: contest.contestDate,
                title: contest.title,
                topic: contest.topic,
                scheduledStartAt: contest.scheduledStartAt,
                scheduledEndAt: contest.scheduledEndAt,
                durationSeconds: contest.durationSeconds,
                wordCount: contest.wordCount,
                difficulty: contest.difficulty,
                status: contest.status,
                participantsCount: contest.participantsCount,
                passage: isStarted ? contest.passage : null,
                words: isStarted ? contest.words : [],
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/live-contests/:id/submit
const submitContest = async (req, res, next) => {
    try {
        const { typedText, timeTakenSeconds } = req.body;

        if (typeof typedText !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'typedText is required.',
            });
        }

        const contest = await LiveContest.findById(req.params.id);
        if (!contest) {
            return res.status(404).json({
                success: false,
                message: 'Live contest not found.',
            });
        }

        const now = new Date();
        if (now < contest.scheduledStartAt) {
            return res.status(400).json({
                success: false,
                message: 'This live contest has not started yet (starts at 7:00 PM IST).',
            });
        }

        if (now > contest.scheduledEndAt || contest.status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Submission window for this live contest has closed.',
            });
        }

        const existingResult = await Result.findOne({
            user: req.user._id,
            liveContest: contest._id,
        });
        if (existingResult) {
            return res.status(400).json({
                success: false,
                message: 'You have already submitted your entry for today’s live contest.',
            });
        }

        const actualDuration =
            Number(timeTakenSeconds) > 0
                ? Math.min(Number(timeTakenSeconds), contest.durationSeconds)
                : contest.durationSeconds;

        const evaluation = evaluateTyping({
            referenceWords: contest.words,
            typedText,
            timeTakenSeconds: actualDuration,
            repeatPassage: true, // Standard WBPSC rule: candidates may repeat passage if finished early
        });

        const result = await Result.create({
            user: req.user._id,
            liveContest: contest._id,
            typedText,
            timeTakenSeconds: actualDuration,
            ...evaluation,
        });

        contest.participantsCount += 1;
        await contest.save();

        res.status(201).json({
            success: true,
            result,
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/live-contests/:id/leaderboard
const getContestLeaderboard = async (req, res, next) => {
    try {
        let contest = await LiveContest.findById(req.params.id);
        if (!contest) {
            return res.status(404).json({
                success: false,
                message: 'Live contest not found.',
            });
        }

        const now = new Date();
        if (contest.status !== 'completed' && now >= contest.scheduledEndAt) {
            contest = await finalizeContestLeaderboard(contest);
        }

        let rankings = [];
        if (contest.status === 'completed') {
            rankings = contest.leaderboard;
        } else {
            // Provisional live rankings while contest is still in progress
            const results = await Result.find({ liveContest: contest._id }).populate(
                'user',
                'name'
            );
            rankings = buildRankedList(results);
        }

        res.status(200).json({
            success: true,
            contestId: contest._id,
            contestDate: contest.contestDate,
            title: contest.title,
            status: contest.status,
            totalContestants: rankings.length,
            leaderboard: rankings,
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/live-contests/history
const getPastContests = async (req, res, next) => {
    try {
        const contests = await LiveContest.find({ status: 'completed' })
            .select(
                'contestDate title topic wordCount durationSeconds difficulty participantsCount scheduledStartAt'
            )
            .sort({ scheduledStartAt: -1 })
            .limit(30);

        res.status(200).json({
            success: true,
            count: contests.length,
            contests,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getTodayContest,
    submitContest,
    getContestLeaderboard,
    getPastContests,
};