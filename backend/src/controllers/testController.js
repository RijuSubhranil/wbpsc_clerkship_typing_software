const Test = require('../models/Test');
const Result = require('../models/Result');
const { generatePassage } = require('../utils/passageGenerator');
const { evaluateTyping } = require('../utils/scoringEngine');
const { streamHardcopyPdf } = require('../utils/pdfGenerator');

const RANDOM_WBPSC_TOPICS = [
    'Digital Governance and e-District Services in West Bengal',
    'Role of Public Administration in Rural Infrastructure Development',
    'Financial Inclusion and Microfinance Initiatives in India',
    'Sustainable Agriculture and Water Conservation Practices',
    'Urban Solid Waste Management and Municipal Reforms',
    'Evolution of Indian Railways and Freight Corridors',
    'Public Health Infrastructure and Primary Healthcare Delivery',
    'Renewable Energy Transition and Solar Power Adoption in India',
    'Disaster Preparedness and Cyclone Management in Coastal Bengal',
    'Transparency and Accountability in Public Procurement',
    'Skill Development and Youth Employment Programs',
    'Heritage Conservation and Cultural Tourism in West Bengal',
    'Cybersecurity Awareness in Government Offices',
    'Postal Network Modernization and Last-Mile Banking',
    'Importance of Record Keeping and Secretariat Procedures',
];

const createTest = async (req, res, next) => {
    try {
        const { title, topic, settings } = req.body;

        if (!settings) {
            return res.status(400).json({
                success: false,
                message: 'Test settings are required.',
            });
        }

        const {
            mode,
            wordCount,
            durationSeconds,
            difficulty,
            backspaceAllowed,
            highlightEnabled,
            showTimer,
            showLiveStats,
            repeatPassage,
        } = settings;

        if (
            !['softcopy', 'hardcopy'].includes(mode) ||
            typeof wordCount !== 'number' ||
            wordCount < 200 ||
            typeof durationSeconds !== 'number' ||
            durationSeconds < 60 ||
            !['easy', 'medium', 'hard'].includes(difficulty) ||
            typeof backspaceAllowed !== 'boolean' ||
            typeof highlightEnabled !== 'boolean' ||
            typeof showTimer !== 'boolean' ||
            typeof showLiveStats !== 'boolean' ||
            typeof repeatPassage !== 'boolean'
        ) {
            return res.status(400).json({
                success: false,
                message:
                    'All test settings (mode, wordCount >= 200, durationSeconds >= 60, difficulty, and all boolean toggles) must be explicitly configured.',
            });
        }

        // Auto-generate sequential title ("Test 1", "Test 2", ...) if not provided
        const existingCount = await Test.countDocuments({ user: req.user._id });
        const resolvedTitle =
            title && title.trim() ? title.trim() : `Test ${existingCount + 1}`;

        // Pick a random topic if not provided
        const resolvedTopic =
            topic && topic.trim()
                ? topic.trim()
                : RANDOM_WBPSC_TOPICS[
                Math.floor(Math.random() * RANDOM_WBPSC_TOPICS.length)
                ];

        const { passage, words } = await generatePassage({
            topic: resolvedTopic,
            wordCount,
            difficulty,
        });

        const test = await Test.create({
            user: req.user._id,
            title: resolvedTitle,
            topic: resolvedTopic,
            passage,
            words,
            status: 'created',
            settings: {
                mode,
                wordCount,
                durationSeconds,
                difficulty,
                backspaceAllowed,
                highlightEnabled,
                showTimer,
                showLiveStats,
                repeatPassage,
            },
        });

        res.status(201).json({
            success: true,
            test,
        });
    } catch (error) {
        next(error);
    }
};

const getMyTests = async (req, res, next) => {
    try {
        const tests = await Test.find({ user: req.user._id }).sort({
            createdAt: -1,
        });

        res.status(200).json({
            success: true,
            count: tests.length,
            tests,
        });
    } catch (error) {
        next(error);
    }
};

const getTestById = async (req, res, next) => {
    try {
        const test = await Test.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!test) {
            return res.status(404).json({
                success: false,
                message: 'Test not found.',
            });
        }

        res.status(200).json({
            success: true,
            test,
        });
    } catch (error) {
        next(error);
    }
};

const downloadTestPdf = async (req, res, next) => {
    try {
        const test = await Test.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!test) {
            return res.status(404).json({
                success: false,
                message: 'Test not found.',
            });
        }

        streamHardcopyPdf(res, test);
    } catch (error) {
        next(error);
    }
};

const startTest = async (req, res, next) => {
    try {
        const test = await Test.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!test) {
            return res.status(404).json({
                success: false,
                message: 'Test not found.',
            });
        }

        if (test.status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'This test has already been completed.',
            });
        }

        if (!test.startedAt) {
            test.startedAt = new Date();
            test.status = 'started';
            await test.save();
        }

        res.status(200).json({
            success: true,
            test,
        });
    } catch (error) {
        next(error);
    }
};

const submitTest = async (req, res, next) => {
    try {
        const { typedText = '', timeTakenSeconds } = req.body;

        const test = await Test.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!test) {
            return res.status(404).json({
                success: false,
                message: 'Test not found.',
            });
        }

        if (test.status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'This test has already been submitted.',
            });
        }

        const durationUsed =
            typeof timeTakenSeconds === 'number' && timeTakenSeconds > 0
                ? Math.min(timeTakenSeconds, test.settings.durationSeconds)
                : test.settings.durationSeconds;

        const evaluation = evaluateTyping({
            referenceWords: test.words,
            typedText,
            timeTakenSeconds: durationUsed,
            repeatPassage: test.settings.repeatPassage,
        });

        const result = await Result.create({
            user: req.user._id,
            sourceType: 'custom_test',
            test: test._id,
            mode: test.settings.mode,
            difficulty: test.settings.difficulty,
            referenceWordCount: test.settings.wordCount,
            durationSeconds: test.settings.durationSeconds,
            timeTakenSeconds: durationUsed,
            typedText,
            ...evaluation,
        });

        test.status = 'completed';
        test.completedAt = new Date();
        await test.save();

        res.status(201).json({
            success: true,
            result,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createTest,
    getMyTests,
    getTestById,
    downloadTestPdf,
    startTest,
    submitTest,
};