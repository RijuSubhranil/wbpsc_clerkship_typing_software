const stripPunctuation = (word) => word.replace(/^[^\w]+|[^\w]+$/g, '');
const extractLeadingPunct = (word) => (word.match(/^[^\w]+/) || [''])[0];
const extractTrailingPunct = (word) => (word.match(/[^\w]+$/) || [''])[0];

const classifySubstitution = (expected, typed, position) => {
    if (expected === typed) return null;

    const expCore = stripPunctuation(expected);
    const typCore = stripPunctuation(typed);
    const expLead = extractLeadingPunct(expected);
    const typLead = extractLeadingPunct(typed);
    const expTrail = extractTrailingPunct(expected);
    const typTrail = extractTrailingPunct(typed);

    if (expCore === typCore) {
        if (expLead !== typLead || expTrail !== typTrail) {
            if (!expLead && !expTrail && (typLead || typTrail)) {
                return {
                    type: 'major',
                    category: 'punctuation_attached',
                    expected,
                    typed,
                    position,
                };
            }
            return {
                type: 'minor',
                category: 'punctuation_error',
                expected,
                typed,
                position,
            };
        }
    }

    if (
        expCore.toLowerCase() === typCore.toLowerCase() &&
        expLead === typLead &&
        expTrail === typTrail
    ) {
        return {
            type: 'minor',
            category: 'case_error',
            expected,
            typed,
            position,
        };
    }

    return {
        type: 'major',
        category: 'spelling_error',
        expected,
        typed,
        position,
    };
};

const evaluateTyping = ({
    referenceWords,
    typedText,
    timeTakenSeconds,
    repeatPassage,
}) => {
    const typedWords = typedText.trim().split(/\s+/).filter(Boolean);
    const typedWordsCount = typedWords.length;

    let effectiveRef = [...referenceWords];
    if (repeatPassage && typedWordsCount > referenceWords.length) {
        while (effectiveRef.length < typedWordsCount) {
            effectiveRef = effectiveRef.concat(referenceWords);
        }
        effectiveRef = effectiveRef.slice(0, typedWordsCount);
    }

    const m = effectiveRef.length;
    const n = typedWords.length;

    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const cost = effectiveRef[i - 1] === typedWords[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost
            );
        }
    }

    let i = m;
    let j = n;
    const mistakes = [];

    while (i > 0 || j > 0) {
        if (
            i > 0 &&
            j > 0 &&
            dp[i][j] ===
            dp[i - 1][j - 1] + (effectiveRef[i - 1] === typedWords[j - 1] ? 0 : 1)
        ) {
            if (effectiveRef[i - 1] !== typedWords[j - 1]) {
                const mistake = classifySubstitution(
                    effectiveRef[i - 1],
                    typedWords[j - 1],
                    i - 1
                );
                if (mistake) mistakes.push(mistake);
            }
            i--;
            j--;
        } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
            mistakes.push({
                type: 'major',
                category: 'omitted_word',
                expected: effectiveRef[i - 1],
                typed: '',
                position: i - 1,
            });
            i--;
        } else {
            mistakes.push({
                type: 'major',
                category: 'extra_word',
                expected: '',
                typed: typedWords[j - 1],
                position: i,
            });
            j--;
        }
    }

    mistakes.reverse();

    let majorMistakes = 0;
    let minorMistakes = 0;
    const mistakeBreakdown = {
        omitted_word: 0,
        extra_word: 0,
        spelling_error: 0,
        punctuation_attached: 0,
        punctuation_error: 0,
        case_error: 0,
    };

    for (const mk of mistakes) {
        if (mk.type === 'major') majorMistakes++;
        else minorMistakes++;
        if (mistakeBreakdown[mk.category] !== undefined) {
            mistakeBreakdown[mk.category]++;
        }
    }

    // WBPSC Clerkship official formula:
    // Marks = typed words - 0.33 * major mistakes - 0.15 * minor mistakes
    const rawMarks = typedWordsCount - 0.33 * majorMistakes - 0.15 * minorMistakes;
    const marks = Number(Math.max(0, rawMarks).toFixed(2));

    const minutes = Math.max(timeTakenSeconds, 1) / 60;
    const grossWpm = Number((typedWordsCount / minutes).toFixed(2));
    const netWpm = Number((marks / minutes).toFixed(2));

    const totalCompared = Math.max(typedWordsCount, 1);
    const errorWords = Math.min(majorMistakes + minorMistakes, totalCompared);
    const accuracy = Number(
        (((totalCompared - errorWords) / totalCompared) * 100).toFixed(2)
    );

    let qualified = true;
    let disqualificationReason = null;

    if (typedWordsCount < 200) {
        qualified = false;
        disqualificationReason =
            'Disqualified: Typed fewer than 200 words (minimum 200 words required).';
    } else if (marks < 140) {
        qualified = false;
        disqualificationReason = `Not Qualified: Scored ${marks} marks (minimum 140 marks required).`;
    }

    return {
        typedWordsCount,
        referenceWordsCount: effectiveRef.length,
        majorMistakes,
        minorMistakes,
        mistakeBreakdown,
        marks,
        grossWpm,
        netWpm,
        accuracy,
        qualified,
        disqualificationReason,
        mistakes,
    };
};

module.exports = { evaluateTyping };