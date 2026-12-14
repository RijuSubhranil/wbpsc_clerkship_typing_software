import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    CheckCircle2,
    XCircle,
    ArrowLeft,
    BarChart3,
    FileText,
} from 'lucide-react';
import { api } from '../api/axiosClient';

const CATEGORY_LABELS = {
    omitted_word: 'Omitted Word (Major -0.33)',
    extra_word: 'Extra Word (Major -0.33)',
    spelling_error: 'Spelling / Wrong Word (Major -0.33)',
    punctuation_attached: 'Extra Punctuation Attached (Major -0.33)',
    punctuation_error: 'Punctuation Mismatch (Minor -0.15)',
    case_error: 'Capitalization / Case Error (Minor -0.15)',
};

const stripPunctuation = (w) => w.replace(/^[^\w]+|[^\w]+$/g, '');

// Align reference passage words against typed words for green/red highlighting
const buildAlignedComparison = (baseWords, typedText, repeatPassage) => {
    const typedWords = typedText.trim()
        ? typedText.trim().split(/\s+/).filter(Boolean)
        : [];

    if (!baseWords || baseWords.length === 0) {
        return {
            refTokens: [],
            typedTokens: typedWords.map((w) => ({ word: w, status: 'correct' })),
        };
    }

    let effectiveRef = [...baseWords];
    if (repeatPassage && typedWords.length > baseWords.length) {
        const repeats = Math.ceil(typedWords.length / baseWords.length);
        effectiveRef = [];
        for (let r = 0; r < repeats; r++) {
            effectiveRef.push(...baseWords);
        }
    }

    const compareLen = Math.min(effectiveRef.length, typedWords.length);
    const compareTarget = effectiveRef.slice(0, compareLen);

    const m = compareTarget.length;
    const n = typedWords.length;

    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            if (compareTarget[i - 1] === typedWords[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];
            } else {
                const subCost =
                    stripPunctuation(compareTarget[i - 1]).toLowerCase() ===
                        stripPunctuation(typedWords[j - 1]).toLowerCase()
                        ? 0.4
                        : 1;
                dp[i][j] = Math.min(
                    dp[i - 1][j - 1] + subCost,
                    dp[i - 1][j] + 1,
                    dp[i][j - 1] + 1
                );
            }
        }
    }

    const refTokens = [];
    const typedTokens = [];

    let i = m;
    let j = n;

    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && compareTarget[i - 1] === typedWords[j - 1]) {
            refTokens.push({ word: compareTarget[i - 1], status: 'correct' });
            typedTokens.push({ word: typedWords[j - 1], status: 'correct' });
            i--;
            j--;
        } else {
            const subCost =
                i > 0 && j > 0
                    ? stripPunctuation(compareTarget[i - 1]).toLowerCase() ===
                        stripPunctuation(typedWords[j - 1]).toLowerCase()
                        ? 0.4
                        : 1
                    : Infinity;

            if (
                i > 0 &&
                j > 0 &&
                Math.abs(dp[i][j] - (dp[i - 1][j - 1] + subCost)) < 1e-6
            ) {
                refTokens.push({ word: compareTarget[i - 1], status: 'error' });
                typedTokens.push({ word: typedWords[j - 1], status: 'error' });
                i--;
                j--;
            } else if (i > 0 && Math.abs(dp[i][j] - (dp[i - 1][j] + 1)) < 1e-6) {
                refTokens.push({ word: compareTarget[i - 1], status: 'omitted' });
                i--;
            } else {
                typedTokens.push({ word: typedWords[j - 1], status: 'extra' });
                j--;
            }
        }
    }

    refTokens.reverse();
    typedTokens.reverse();

    // Append remaining unreached words of the reference passage as neutral
    for (let k = compareLen; k < effectiveRef.length; k++) {
        refTokens.push({ word: effectiveRef[k], status: 'unreached' });
    }

    return { refTokens, typedTokens };
};

const ResultReportPage = () => {
    const { id } = useParams();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const data = await api.get(`/progress/results/${id}`);
                setResult(data.result);
            } catch (err) {
                setError(err.message || 'Failed to load evaluation report');
            } finally {
                setLoading(false);
            }
        };

        fetchResult();
    }, [id]);

    const { refTokens, typedTokens } = useMemo(() => {
        if (!result) return { refTokens: [], typedTokens: [] };

        const sourceObj = result.test || result.liveContest;
        const baseWords =
            sourceObj?.words && sourceObj.words.length > 0
                ? sourceObj.words
                : sourceObj?.passage
                    ? sourceObj.passage.trim().split(/\s+/).filter(Boolean)
                    : [];

        const repeatPassage =
            result.sourceType === 'live_contest'
                ? true
                : Boolean(result.test?.settings?.repeatPassage);

        return buildAlignedComparison(baseWords, result.typedText || '', repeatPassage);
    }, [result]);

    if (loading) {
        return (
            <div className="center-screen">
                <div className="spinner" />
                <p>Loading WBPSC Scorecard...</p>
            </div>
        );
    }

    if (error || !result) {
        return (
            <div className="page-container">
                <div className="alert alert-error">{error || 'Result not found'}</div>
            </div>
        );
    }

    const title =
        result.test?.title || result.liveContest?.title || 'Typing Evaluation';
    const breakdown = result.mistakeBreakdown || {};

    return (
        <div className="page-container">
            <div className="top-nav-row">
                <Link to="/dashboard" className="btn btn-outline btn-sm">
                    <ArrowLeft size={16} />
                    <span>Back to Dashboard</span>
                </Link>
                <Link to="/progress" className="btn btn-outline btn-sm">
                    <BarChart3 size={16} />
                    <span>View Progress Graphs</span>
                </Link>
            </div>

            {/* Qualification Banner */}
            <div
                className={`verdict-banner ${result.qualified ? 'verdict-pass' : 'verdict-fail'
                    }`}
            >
                {result.qualified ? (
                    <CheckCircle2 size={34} />
                ) : (
                    <XCircle size={34} />
                )}
                <div>
                    <h2>
                        {result.qualified
                            ? 'QUALIFIED — Meets Official WBPSC Clerkship Cutoff'
                            : 'NOT QUALIFIED'}
                    </h2>
                    <p>
                        {result.qualified
                            ? `Scored ${result.marks} marks with ${result.typedWordsCount} words typed (Minimum required: 200 words & 140 marks).`
                            : result.disqualificationReason}
                    </p>
                </div>
            </div>

            {/* Core Scorecard KPIs */}
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Final WBPSC Marks</span>
                        <h3 className="kpi-value">{result.marks}</h3>
                        <small>Cutoff: 140.00</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Net Speed / Gross Speed</span>
                        <h3 className="kpi-value">
                            {result.netWpm} <small>Net WPM</small>
                        </h3>
                        <small>Gross: {result.grossWpm} WPM</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Words Typed / Accuracy</span>
                        <h3 className="kpi-value">
                            {result.typedWordsCount} <small>words</small>
                        </h3>
                        <small>Accuracy: {result.accuracy}%</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Mistake Deductions</span>
                        <h3 className="kpi-value">
                            -
                            {Number(
                                (0.33 * result.majorMistakes + 0.15 * result.minorMistakes).toFixed(
                                    2
                                )
                            )}
                        </h3>
                        <small>
                            Major: {result.majorMistakes} (-0.33) | Minor:{' '}
                            {result.minorMistakes} (-0.15)
                        </small>
                    </div>
                </div>
            </div>

            {/* Side-by-Side Passage Comparison Blocks (Green = Correct, Red = Mistake/Omitted) */}
            <div className="two-col-grid">
                <div className="card">
                    <div className="card-header">
                        <h3>
                            <FileText size={18} /> Given Passage (Reference)
                        </h3>
                        <div className="legend-row">
                            <span className="legend-dot green-dot">Matched</span>
                            <span className="legend-dot red-dot">Omitted / Mistake</span>
                        </div>
                    </div>
                    <div className="diff-passage-box">
                        {refTokens.length === 0 ? (
                            <span className="item-meta">Reference passage unavailable.</span>
                        ) : (
                            refTokens.map((tok, idx) => (
                                <span
                                    key={idx}
                                    className={`diff-word ${tok.status === 'correct'
                                            ? 'diff-green'
                                            : tok.status === 'omitted' || tok.status === 'error'
                                                ? 'diff-red'
                                                : 'diff-neutral'
                                        }`}
                                >
                                    {tok.word}{' '}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>
                            <FileText size={18} /> Passage Written by You
                        </h3>
                        <div className="legend-row">
                            <span className="legend-dot green-dot">Correct</span>
                            <span className="legend-dot red-dot">Mistake / Extra</span>
                        </div>
                    </div>
                    <div className="diff-passage-box">
                        {typedTokens.length === 0 ? (
                            <span className="item-meta">No words submitted.</span>
                        ) : (
                            typedTokens.map((tok, idx) => (
                                <span
                                    key={idx}
                                    className={`diff-word ${tok.status === 'correct' ? 'diff-green' : 'diff-red'
                                        }`}
                                >
                                    {tok.word}{' '}
                                </span>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Mistake Breakdown Summary */}
            <div className="card">
                <h2>{title} — Error Category Breakdown</h2>
                <div className="breakdown-grid">
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <div key={key} className="breakdown-item">
                            <span>{label}</span>
                            <strong>{breakdown[key] || 0}</strong>
                        </div>
                    ))}
                </div>
            </div>

            {/* Detailed Mistake Log */}
            <div className="card">
                <h2>Word-by-Word Mistake Audit ({result.mistakes.length} errors)</h2>
                {result.mistakes.length === 0 ? (
                    <div className="empty-state">
                        <p>Flawless run! Zero mistakes detected.</p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Severity</th>
                                    <th>Category</th>
                                    <th>Expected Word</th>
                                    <th>You Typed</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.mistakes.map((m, idx) => (
                                    <tr key={idx}>
                                        <td>{idx + 1}</td>
                                        <td>
                                            <span
                                                className={`badge ${m.type === 'major' ? 'badge-red' : 'badge-amber'
                                                    }`}
                                            >
                                                {m.type.toUpperCase()} (
                                                {m.type === 'major' ? '-0.33' : '-0.15'})
                                            </span>
                                        </td>
                                        <td>{CATEGORY_LABELS[m.category] || m.category}</td>
                                        <td className="mono-cell">{m.expected || '— (none) —'}</td>
                                        <td className="mono-cell error-text">
                                            {m.typed || '— (omitted) —'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ResultReportPage;