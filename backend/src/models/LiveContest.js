const mongoose = require('mongoose');

const leaderboardEntrySchema = new mongoose.Schema(
  {
    rank: {
      type: Number,
      required: true, // Standard competition rank (ties share the same rank, no tie-breaking)
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    result: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Result',
      required: true,
    },
    marks: {
      type: Number,
      required: true,
    },
    grossWpm: {
      type: Number,
      required: true,
    },
    netWpm: {
      type: Number,
      required: true,
    },
    accuracy: {
      type: Number,
      required: true,
    },
    typedWordsCount: {
      type: Number,
      required: true,
    },
    majorMistakes: {
      type: Number,
      required: true,
    },
    minorMistakes: {
      type: Number,
      required: true,
    },
    qualified: {
      type: Boolean,
      required: true,
    },
  },
  { _id: false }
);

const liveContestSchema = new mongoose.Schema(
  {
    contestDate: {
      type: String, // "YYYY-MM-DD" in IST (e.g., "2026-12-13")
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    passage: {
      type: String,
      required: true,
    },
    words: {
      type: [String],
      required: true,
    },
    scheduledStartAt: {
      type: Date, // Exact 7:00 PM IST timestamp
      required: true,
      index: true,
    },
    scheduledEndAt: {
      type: Date, // 7:10 PM IST (plus small submission grace buffer if desired)
      required: true,
    },
    durationSeconds: {
      type: Number,
      required: true, // 600 seconds (10 minutes)
    },
    wordCount: {
      type: Number,
      required: true, // 200 words
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'completed'],
      required: true,
    },
    participantsCount: {
      type: Number,
      default: 0,
    },
    leaderboard: {
      type: [leaderboardEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LiveContest', liveContestSchema);