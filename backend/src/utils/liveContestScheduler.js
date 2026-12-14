const LiveContest = require('../models/LiveContest');
const Result = require('../models/Result');
const { generatePassage } = require('./passageGenerator');

const DAILY_TOPICS = [
    'Public Administration and Good Governance in West Bengal',
    'Digital India and E-Governance Initiatives in District Offices',
    'Role of Civil Servants in Disaster Management and Relief Operations',
    'Economic Development and MSME Growth in Eastern India',
    'Environmental Conservation and Sustainable Urban Planning',
    'Importance of Record Keeping and Clerical Efficiency in Government Departments',
    'Financial Inclusion and Rural Banking Reforms in India',
];

// Returns IST date components and exact UTC timestamps for 7:00 PM IST today
const getTodayIstWindow = () => {
    const now = new Date();
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffsetMs);

    const year = istNow.getUTCFullYear();
    const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
    const day = String(istNow.getUTCDate()).padStart(2, '0');
    const contestDate = `${year}-${month}-${day}`;

    // 7:00 PM IST = 13:30 UTC
    const scheduledStartAt = new Date(
        Date.UTC(year, istNow.getUTCMonth(), istNow.getUTCDate(), 13, 30, 0)
    );
    // 10-minute test + 1-minute network submission grace = 13:41 UTC (7:11 PM IST)
    const scheduledEndAt = new Date(scheduledStartAt.getTime() + 11 * 60 * 1000);

    return { contestDate, scheduledStartAt, scheduledEndAt };
};

const finalizeContestLeaderboard = async (contest) => {
    const results = await Result.find({ liveContest: contest._id })
        .populate('user', 'name')
        .sort({ marks: -1 }); // Strictly sorted by marks only; no tie-breaking

    const leaderboard = [];
    let currentRank = 1;

    for (let i = 0; i < results.length; i++) {
        const r = results[i];
        // Standard competition ranking (1, 2, 2, 4): identical marks get identical rank
        if (i > 0 && r.marks < results[i - 1].marks) {
            currentRank = i + 1;
        }

        leaderboard.push({
            rank: currentRank,
            user: r.user._id,
            userName: r.user.name,
            result: r._id,
            marks: r.marks,
            grossWpm: r.grossWpm,
            netWpm: r.netWpm,
            accuracy: r.accuracy,
            typedWordsCount: r.typedWordsCount,
            majorMistakes: r.majorMistakes,
            minorMistakes: r.minorMistakes,
            qualified: r.qualified,
        });
    }

    contest.leaderboard = leaderboard;
    contest.participantsCount = leaderboard.length;
    contest.status = 'completed';
    await contest.save();
    return contest;
};

const ensureTodayLiveContest = async () => {
    const { contestDate, scheduledStartAt, scheduledEndAt } = getTodayIstWindow();
    const now = new Date();

    let contest = await LiveContest.findOne({ contestDate });

    if (!contest) {
        const topicIndex = new Date().getDate() % DAILY_TOPICS.length;
        const topic = DAILY_TOPICS[topicIndex];
        const wordCount = 200;
        const durationSeconds = 600; // 10 minutes
        const difficulty = 'medium';

        const { passage, words } = await generatePassage({
            topic,
            wordCount,
            difficulty,
        });

        let initialStatus = 'scheduled';
        if (now >= scheduledEndAt) initialStatus = 'completed';
        else if (now >= scheduledStartAt) initialStatus = 'live';

        contest = await LiveContest.create({
            contestDate,
            title: `Daily 7 PM WBPSC Live Mock (${contestDate})`,
            topic,
            passage,
            words,
            scheduledStartAt,
            scheduledEndAt,
            durationSeconds,
            wordCount,
            difficulty,
            status: initialStatus,
        });
    }

    // Sync status transitions automatically
    if (contest.status === 'scheduled' && now >= contest.scheduledStartAt && now < contest.scheduledEndAt) {
        contest.status = 'live';
        await contest.save();
    }

    if (contest.status !== 'completed' && now >= contest.scheduledEndAt) {
        contest = await finalizeContestLeaderboard(contest);
    }

    return contest;
};

const startLiveContestScheduler = () => {
    // Run immediately on boot, then every 30 seconds to transition 7:00 PM / 7:11 PM states cleanly
    ensureTodayLiveContest().catch((err) =>
        console.error('LiveContest init error:', err.message)
    );

    setInterval(() => {
        ensureTodayLiveContest().catch((err) =>
            console.error('LiveContest scheduler error:', err.message)
        );
    }, 30 * 1000);
};

module.exports = {
    ensureTodayLiveContest,
    finalizeContestLeaderboard,
    startLiveContestScheduler,
};