const mongoose = require('mongoose');

const mistakeDetailSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['major', 'minor'],
      required: true,
    },
    category: {
      type: String,
      enum: [
        'omitted_word',
        'extra_word',
        'spelling_error',
        'punctuation_attached',
        'punctuation_error',
        'case_error',
      ],
      required: true,
    },
    expected: {
      type: String,
      default: '',
    },
    typed: {
      type: String,
      default: '',
    },
    position: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Present for personal practice tests; null for daily 7 PM live contests
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      default: null,
    },
    // Present for daily 7 PM live contests; null for personal practice tests
    liveContest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LiveContest',
      default: null,
    },
    typedText: {
      type: String,
      required: true,
    },
    timeTakenSeconds: {
      type: Number,
      required: true,
      min: 1,
    },
    typedWordsCount: {
      type: Number,
      required: true,
      min: 0,
    },
    referenceWordsCount: {
      type: Number,
      required: true,
      min: 1,
    },
    majorMistakes: {
      type: Number,
      required: true,
      min: 0,
    },
    minorMistakes: {
      type: Number,
      required: true,
      min: 0,
    },
    // Pre-aggregated counts for bar/donut progress charts
    mistakeBreakdown: {
      omitted_word: { type: Number, default: 0 },
      extra_word: { type: Number, default: 0 },
      spelling_error: { type: Number, default: 0 },
      punctuation_attached: { type: Number, default: 0 },
      punctuation_error: { type: Number, default: 0 },
      case_error: { type: Number, default: 0 },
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
    qualified: {
      type: Boolean,
      required: true,
    },
    disqualificationReason: {
      type: String,
      default: null,
    },
    mistakes: {
      type: [mistakeDetailSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Prevent duplicate submissions for the same personal test or same live contest
resultSchema.index(
  { user: 1, test: 1 },
  { unique: true, partialFilterExpression: { test: { $type: 'objectId' } } }
);
resultSchema.index(
  { user: 1, liveContest: 1 },
  {
    unique: true,
    partialFilterExpression: { liveContest: { $type: 'objectId' } },
  }
);

module.exports = mongoose.model('Result', resultSchema);