const mongoose = require('mongoose');

const testSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
      maxlength: 120,
    },
    topic: {
      type: String,
      required: [true, 'Passage topic is required'],
      trim: true,
      maxlength: 120,
    },
    passage: {
      type: String,
      required: [true, 'Passage text is required'],
    },
    words: {
      type: [String],
      required: true,
    },
    settings: {
      mode: {
        type: String,
        enum: ['softcopy', 'hardcopy'],
        required: [true, 'Mode (softcopy or hardcopy) is required'],
      },
      wordCount: {
        type: Number,
        required: [true, 'Word count is required'],
        min: [200, 'Minimum word count is 200'],
        max: [2000, 'Maximum word count is 2000'],
      },
      durationSeconds: {
        type: Number,
        required: [true, 'Duration in seconds is required'],
        min: [60, 'Minimum duration is 60 seconds'],
        max: [3600, 'Maximum duration is 3600 seconds'],
      },
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        required: [true, 'Difficulty level is required'],
      },
      backspaceAllowed: {
        type: Boolean,
        required: [true, 'backspaceAllowed setting is required'],
      },
      highlightEnabled: {
        type: Boolean,
        required: [true, 'highlightEnabled setting is required'],
      },
      showTimer: {
        type: Boolean,
        required: [true, 'showTimer setting is required'],
      },
      showLiveStats: {
        type: Boolean,
        required: [true, 'showLiveStats setting is required'],
      },
      repeatPassage: {
        type: Boolean,
        required: [true, 'repeatPassage setting is required'],
      },
    },
    status: {
      type: String,
      enum: ['created', 'started', 'completed'],
      required: true,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Test', testSchema);