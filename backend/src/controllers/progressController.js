const Result = require('../models/Result');

const getProgressOverview = async (req, res, next) => {
    try {
        const results = await Result.find({ user: req.user._id })
            .populate('test', 'title topic settings')
            .populate('liveContest', 'title topic contestDate')
            .sort({ createdAt: 1 });

        const totalAttempts = results.length;

        if (totalAttempts === 0) {
            return res.status(200).json({
                success: true,
                summary: {
                    totalAttempts: 0,
                    qualifiedCount: 0,
                    disqualifiedCount: 0,
                    qualificationRate: 0,
                    bestMarks: 0,
                    avgMarks: 0,
                    bestNetWpm: 0,
                    avgNetWpm: 0,
                    avgGrossWpm: 0,
                    avgAccuracy: 0,
                },
                trendChart: [],
                mistakeChart: {
                    omitted_word: 0,
                    extra_word: 0,
                    spelling_error: 0,
                    punctuation_attached: 0,
                    punctuation_error: 0,
                    case_error: 0,
                },
                modeBreakdown: {
                    softcopy: { count: 0, avgMarks: 0, avgNetWpm: 0 },
                    hardcopy: { count: 0, avgMarks: 0, avgNetWpm: 0 },
                },
                difficultyBreakdown: {
                    easy: { count: 0, avgMarks: 0, avgNetWpm: 0 },
                    medium: { count: 0, avgMarks: 0, avgNetWpm: 0 },
                    hard: { count: 0, avgMarks: 0, avgNetWpm: 0 },
                },
                recentResults: [],
            });
        }

        let qualifiedCount = 0;
        let totalMarks = 0;
        let bestMarks = 0;
        let totalNetWpm = 0;
        let bestNetWpm = 0;
        let totalGrossWpm = 0;
        let totalAccuracy = 0;

        const mistakeTotals = {
            omitted_word: 0,
            extra_word: 0,
            spelling_error: 0,
            punctuation_attached: 0,
            punctuation_error: 0,
            case_error: 0,
        };

        const modeAcc = {
            softcopy: { count: 0, marks: 0, netWpm: 0 },
            hardcopy: { count: 0, marks: 0, netWpm: 0 },
        };

        const diffAcc = {
            easy: { count: 0, marks: 0, netWpm: 0 },
            medium: { count: 0, marks: 0, netWpm: 0 },
            hard: { count: 0, marks: 0, netWpm: 0 },
        };

        const trendChart = results.map((r, index) => {
            if (r.qualified) qualifiedCount++;
            totalMarks += r.marks;
            if (r.marks > bestMarks) bestMarks = r.marks;
            totalNetWpm += r.netWpm;
            if (r.netWpm > bestNetWpm) bestNetWpm = r.netWpm;
            totalGrossWpm += r.grossWpm;
            totalAccuracy += r.accuracy;

            if (r.mistakeBreakdown) {
                Object.keys(mistakeTotals).forEach((key) => {
                    mistakeTotals[key] += r.mistakeBreakdown[key] || 0;
                });
            }

            if (modeAcc[r.mode]) {
                modeAcc[r.mode].count++;
                modeAcc[r.mode].marks += r.marks;
                modeAcc[r.mode].netWpm += r.netWpm;
            }

            if (diffAcc[r.difficulty]) {
                diffAcc[r.difficulty].count++;
                diffAcc[r.difficulty].marks += r.marks;
                diffAcc[r.difficulty].netWpm += r.netWpm;
            }

            const label =
                r.test?.title ||
                r.liveContest?.title ||
                `Attempt ${index + 1}`;

            return {
                attempt: index + 1,
                label,
                date: r.createdAt,
                marks: r.marks,
                netWpm: r.netWpm,
                grossWpm: r.grossWpm,
                accuracy: r.accuracy,
                majorMistakes: r.majorMistakes,
                minorMistakes: r.minorMistakes,
                qualified: r.qualified,
            };
        });

        const formatGroup = (group) => {
            const out = {};
            Object.keys(group).forEach((k) => {
                const g = group[k];
                out[k] = {
                    count: g.count,
                    avgMarks: g.count ? Number((g.marks / g.count).toFixed(2)) : 0,
                    avgNetWpm: g.count ? Math.round(g.netWpm / g.count) : 0,
                };
            });
            return out;
        };

        res.status(200).json({
            success: true,
            summary: {
                totalAttempts,
                qualifiedCount,
                disqualifiedCount: totalAttempts - qualifiedCount,
                qualificationRate: Number(
                    ((qualifiedCount / totalAttempts) * 100).toFixed(1)
                ),
                bestMarks: Number(bestMarks.toFixed(2)),
                avgMarks: Number((totalMarks / totalAttempts).toFixed(2)),
                bestNetWpm,
                avgNetWpm: Math.round(totalNetWpm / totalAttempts),
                avgGrossWpm: Math.round(totalGrossWpm / totalAttempts),
                avgAccuracy: Number((totalAccuracy / totalAttempts).toFixed(2)),
            },
            trendChart,
            mistakeChart: mistakeTotals,
            modeBreakdown: formatGroup(modeAcc),
            difficultyBreakdown: formatGroup(diffAcc),
            recentResults: [...results].reverse().slice(0, 15),
        });
    } catch (error) {
        next(error);
    }
};

const getResultById = async (req, res, next) => {
    try {
        const result = await Result.findOne({
            _id: req.params.id,
            user: req.user._id,
        })
            .populate('test', 'title topic passage words settings')
            .populate('liveContest', 'title topic passage words contestDate');

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Result report not found.',
            });
        }

        res.status(200).json({
            success: true,
            result,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProgressOverview,
    getResultById,
};