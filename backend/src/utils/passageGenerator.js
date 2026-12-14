const { GoogleGenAI } = require('@google/genai');

const sanitizePassage = (rawText, difficulty) => {
  // Normalize smart quotes/dashes to plain ASCII
  let text = rawText
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim();

  if (difficulty === 'easy') {
    // Only letters, spaces, periods, and commas
    text = text.replace(/[^a-zA-Z\s.,]/g, '');
  } else if (difficulty === 'medium') {
    // Letters, digits, basic punctuation
    text = text.replace(/[^a-zA-Z0-9\s.,'"?!-]/g, '');
  } else {
    // Hard: full standard keyboard ASCII printable characters
    text = text.replace(/[^a-zA-Z0-9\s.,'"?!:;()\-/%&]/g, '');
  }

  // Collapse multiple spaces and clean stray spacing before punctuation
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

  return text;
};

const generatePassage = async ({ topic, wordCount, difficulty }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in .env');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const difficultyGuidance = {
    easy: 'Use simple everyday English words, short clear sentences, and only periods and commas. Avoid numbers, quotes, hyphens, or complex vocabulary.',
    medium:
      'Use formal administrative and general-awareness English suitable for WBPSC Clerkship exams, with moderate sentence length, occasional numbers, commas, periods, and apostrophes.',
    hard: 'Use dense official, economic, and current-affairs English with complex vocabulary, numbers, dates, percentages, hyphens, parentheses, and varied punctuation.',
  };

  // Request extra buffer words so exact trimming never falls short
  const targetBuffer = Math.ceil(wordCount * 1.35);

  const prompt = `Write an original, cohesive English prose passage on the topic: "${topic}".
Target length: approximately ${targetBuffer} words.
Style requirement: ${difficultyGuidance[difficulty]}
Rules:
- Output ONLY plain paragraph text.
- Do NOT include a title, headings, bullet points, markdown formatting, or word count notes.
- Use standard keyboard characters only.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
  });

  const rawText = response.text || '';
  const cleaned = sanitizePassage(rawText, difficulty);
  const allWords = cleaned.split(' ').filter(Boolean);

  if (allWords.length < wordCount) {
    throw new Error(
      `Generated passage had only ${allWords.length} words (needed ${wordCount}). Please try again.`
    );
  }

  const exactWords = allWords.slice(0, wordCount);
  // Ensure the final word ends cleanly with a period if it has no terminal punctuation
  const lastIdx = exactWords.length - 1;
  if (!/[.!?]$/.test(exactWords[lastIdx])) {
    exactWords[lastIdx] = exactWords[lastIdx].replace(/[,;:-]+$/, '') + '.';
  }

  return {
    passage: exactWords.join(' '),
    words: exactWords,
  };
};

module.exports = { generatePassage, sanitizePassage };