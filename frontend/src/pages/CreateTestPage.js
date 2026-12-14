import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Sliders, FileText, CheckCircle } from 'lucide-react';
import { api } from '../api/axiosClient';

const CreateTestPage = () => {
    // Zero defaults: user must explicitly choose every single setting
    const [mode, setMode] = useState('');
    const [wordCount, setWordCount] = useState('');
    const [durationMinutes, setDurationMinutes] = useState('');
    const [difficulty, setDifficulty] = useState('');
    const [backspaceAllowed, setBackspaceAllowed] = useState(null);
    const [highlightEnabled, setHighlightEnabled] = useState(null);
    const [showTimer, setShowTimer] = useState(null);
    const [showLiveStats, setShowLiveStats] = useState(null);
    const [repeatPassage, setRepeatPassage] = useState(null);

    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    const applyOfficialPreset = () => {
        setMode('softcopy');
        setWordCount('200');
        setDurationMinutes('10');
        setDifficulty('medium');
        setBackspaceAllowed(true);
        setHighlightEnabled(false);
        setShowTimer(true);
        setShowLiveStats(false);
        setRepeatPassage(true);
    };

    const isFormComplete =
        mode !== '' &&
        Number(wordCount) >= 200 &&
        Number(durationMinutes) >= 1 &&
        difficulty !== '' &&
        backspaceAllowed !== null &&
        highlightEnabled !== null &&
        showTimer !== null &&
        showLiveStats !== null &&
        repeatPassage !== null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormComplete) {
            setError('Please explicitly configure every setting above.');
            return;
        }

        setError('');
        setGenerating(true);

        try {
            const data = await api.post('/tests', {
                settings: {
                    mode,
                    wordCount: Number(wordCount),
                    durationSeconds: Number(durationMinutes) * 60,
                    difficulty,
                    backspaceAllowed,
                    highlightEnabled,
                    showTimer,
                    showLiveStats,
                    repeatPassage,
                },
            });

            navigate(`/test/${data.test._id}`);
        } catch (err) {
            setError(err.message || 'Failed to generate test');
        } finally {
            setGenerating(false);
        }
    };

    const renderBooleanGroup = (label, description, value, setter) => (
        <div className="toggle-setting-card">
            <div>
                <strong>{label}</strong>
                <p>{description}</p>
            </div>
            <div className="choice-pills">
                <button
                    type="button"
                    className={`pill-btn ${value === true ? 'active' : ''}`}
                    onClick={() => setter(true)}
                >
                    Yes / Enabled
                </button>
                <button
                    type="button"
                    className={`pill-btn ${value === false ? 'active' : ''}`}
                    onClick={() => setter(false)}
                >
                    No / Disabled
                </button>
            </div>
        </div>
    );

    return (
        <div className="page-container narrow-container">
            <div className="card">
                <div className="card-header">
                    <div>
                        <h1>
                            <Sliders size={22} /> Configure Practice Test
                        </h1>
                        <p className="subtitle">
                            Test titles (Test 1, Test 2, ...) and passage topics are generated
                            automatically. Select every rule parameter below.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={applyOfficialPreset}
                        className="btn btn-outline btn-sm"
                    >
                        <CheckCircle size={15} />
                        <span>Fill Official WBPSC Exam Setup</span>
                    </button>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit} className="form-stack">
                    {/* Mode Selection */}
                    <div className="form-group">
                        <label>Practice Mode *</label>
                        <div className="choice-pills">
                            <button
                                type="button"
                                className={`pill-btn ${mode === 'softcopy' ? 'active' : ''}`}
                                onClick={() => setMode('softcopy')}
                            >
                                <FileText size={16} />
                                <span>Softcopy Mode (On-Screen Passage)</span>
                            </button>
                            <button
                                type="button"
                                className={`pill-btn ${mode === 'hardcopy' ? 'active' : ''}`}
                                onClick={() => setMode('hardcopy')}
                            >
                                <FileText size={16} />
                                <span>Hardcopy Mode (Download A4 PDF + Type Blind)</span>
                            </button>
                        </div>
                    </div>

                    {/* Word Count, Duration, Difficulty */}
                    <div className="three-col-inputs">
                        <div className="form-group">
                            <label>Exact Word Count (min 200) *</label>
                            <input
                                type="number"
                                min={200}
                                max={1000}
                                placeholder="e.g., 200"
                                value={wordCount}
                                onChange={(e) => setWordCount(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Duration in Minutes *</label>
                            <input
                                type="number"
                                min={1}
                                max={60}
                                placeholder="e.g., 10"
                                value={durationMinutes}
                                onChange={(e) => setDurationMinutes(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Passage Difficulty *</label>
                            <select
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                                required
                            >
                                <option value="" disabled>
                                    -- Select Difficulty --
                                </option>
                                <option value="easy">Easy (Simple words, basic punctuation)</option>
                                <option value="medium">Medium (Official WBPSC standard)</option>
                                <option value="hard">Hard (Numbers, symbols, dense prose)</option>
                            </select>
                        </div>
                    </div>

                    {/* Explicit Boolean Controls */}
                    <div className="settings-grid">
                        {renderBooleanGroup(
                            'Backspace Key Allowed *',
                            'Allow correcting previously typed characters using Backspace.',
                            backspaceAllowed,
                            setBackspaceAllowed
                        )}
                        {renderBooleanGroup(
                            'Live Word Highlighting *',
                            'Highlight current expected word in Softcopy mode (off in real exam).',
                            highlightEnabled,
                            setHighlightEnabled
                        )}
                        {renderBooleanGroup(
                            'Countdown Timer Visible *',
                            'Display remaining time countdown on screen during the test.',
                            showTimer,
                            setShowTimer
                        )}
                        {renderBooleanGroup(
                            'Live WPM & Word Counter *',
                            'Show typed word count and live speed while typing.',
                            showLiveStats,
                            setShowLiveStats
                        )}
                        {renderBooleanGroup(
                            'Allow Repeating Passage *',
                            'If you finish all words early, continue typing from the start.',
                            repeatPassage,
                            setRepeatPassage
                        )}
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-block"
                        disabled={!isFormComplete || generating}
                    >
                        <Sparkles size={18} />
                        <span>
                            {generating
                                ? 'Generating Random AI Passage...'
                                : 'Generate Passage & Launch Test'}
                        </span>
                    </button>
                </form>
            </div>
        </div>
    );
};

export default CreateTestPage;