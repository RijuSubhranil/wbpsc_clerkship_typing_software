import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  FileDown,
  Send,
  AlertTriangle,
  EyeOff,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { api } from '../api/axiosClient';

const TypingTestPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Exam state
  const [hasStarted, setHasStarted] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const textareaRef = useRef(null);
  const submittedRef = useRef(false);
  const typedTextRef = useRef('');
  const secondsLeftRef = useRef(0);

  useEffect(() => {
    typedTextRef.current = typedText;
  }, [typedText]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    const loadTest = async () => {
      try {
        const data = await api.get(`/tests/${id}`);
        if (data.test.status === 'completed') {
          navigate('/dashboard');
          return;
        }
        setTest(data.test);
        setSecondsLeft(data.test.settings.durationSeconds);
      } catch (err) {
        setError(err.message || 'Failed to load test');
      } finally {
        setLoading(false);
      }
    };

    loadTest();
  }, [id, navigate]);

  const handleFinalSubmit = useCallback(async () => {
    if (submittedRef.current || !test) return;
    submittedRef.current = true;
    setSubmitting(true);

    const totalDuration = test.settings.durationSeconds;
    const elapsed = Math.max(1, totalDuration - secondsLeftRef.current);

    try {
      const data = await api.post(`/tests/${test._id}/submit`, {
        typedText: typedTextRef.current,
        timeTakenSeconds: elapsed,
      });
      navigate(`/result/${data.result._id}`);
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err.message || 'Submission failed');
    }
  }, [test, navigate]);

  useEffect(() => {
    if (!hasStarted || !test) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [hasStarted, test, handleFinalSubmit]);

  const handleStartExam = async () => {
    try {
      await api.post(`/tests/${test._id}/start`, {});
      setHasStarted(true);
      setTimeout(() => {
        if (textareaRef.current) textareaRef.current.focus();
      }, 50);
    } catch (err) {
      setError(err.message || 'Could not start test');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      await api.downloadPdf(
        `/tests/${test._id}/pdf`,
        `WBPSC_${test.title.replace(/\s+/g, '_')}.pdf`
      );
    } catch (err) {
      alert(err.message || 'Failed to download PDF');
    }
  };

  const handleKeyDown = (e) => {
    if (!test) return;

    if (
      !test.settings.backspaceAllowed &&
      (e.key === 'Backspace' || e.key === 'Delete')
    ) {
      e.preventDefault();
    }

    if (e.key === 'Tab') {
      e.preventDefault();
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <p>Preparing exam environment...</p>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="page-container">
        <div className="alert alert-error">{error || 'Test unavailable'}</div>
      </div>
    );
  }

  const { settings } = test;
  const trimmedTyped = typedText.trim();
  const typedWordsArray = trimmedTyped
    ? trimmedTyped.split(/\s+/).filter(Boolean)
    : [];
  const typedWordCount = typedWordsArray.length;

  // A word is only "completed" once the user types trailing whitespace after it
  const hasTrailingSpace = /\s$/.test(typedText);
  const completedWordCount =
    typedWordCount === 0
      ? 0
      : hasTrailingSpace
      ? typedWordCount
      : typedWordCount - 1;

  const elapsedSeconds = Math.max(1, settings.durationSeconds - secondsLeft);
  const liveGrossWpm = Math.round((typedWordCount / elapsedSeconds) * 60);

  // Highlight the word currently being typed (advances only after Space)
  const activeWordIndex = settings.repeatPassage
    ? completedWordCount % test.words.length
    : completedWordCount;

  return (
    <div className="page-container">
      {/* Top Exam Control Bar */}
      <div className="exam-topbar">
        <div>
          <h2>{test.title}</h2>
          <p className="item-meta">
            Mode: <strong>{settings.mode.toUpperCase()}</strong> • Target:{' '}
            <strong>{settings.wordCount} words</strong> • Difficulty:{' '}
            <strong>{settings.difficulty.toUpperCase()}</strong>
            {!settings.backspaceAllowed && (
              <span className="badge badge-red ml-2">
                <Lock size={12} /> Backspace Locked
              </span>
            )}
          </p>
        </div>

        <div className="exam-metrics">
          {settings.showLiveStats && (
            <>
              <div className="metric-pill">
                <span>Words Typed</span>
                <strong>
                  {typedWordCount} / {settings.wordCount}
                </strong>
              </div>
              <div className="metric-pill">
                <span>Live WPM</span>
                <strong>{hasStarted ? liveGrossWpm : 0}</strong>
              </div>
            </>
          )}

          {settings.showTimer && (
            <div
              className={`metric-pill timer-pill ${
                secondsLeft <= 60 ? 'urgent' : ''
              }`}
            >
              <Clock size={18} />
              <strong>{formatTime(secondsLeft)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Pre-Start Instructions Gate */}
      {!hasStarted ? (
        <div className="card prestart-card">
          <h3>Ready to Begin Your Typing Test?</h3>
          <ul className="rules-list">
            <li>
              <strong>WBPSC Qualifying Rule:</strong> Minimum 200 words
              required and at least <strong>140 Marks</strong> to qualify.
            </li>
            <li>
              <strong>Penalty Scheme:</strong> Full/Major mistake ={' '}
              <code>-0.33</code> marks; Half/Minor mistake (case or punctuation)
              = <code>-0.15</code> marks.
            </li>
            <li>
              <strong>Copy/Paste Disabled:</strong> Manual keyboard entry is
              strictly enforced.
            </li>
            {settings.mode === 'hardcopy' && (
              <li>
                <strong>Hardcopy Mode Active:</strong> Download and print/open
                your A4 PDF sheet first—the passage will remain hidden on
                screen during typing.
              </li>
            )}
          </ul>

          <div className="hero-actions">
            {settings.mode === 'hardcopy' && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="btn btn-outline"
              >
                <FileDown size={18} />
                <span>Download Hardcopy A4 PDF</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStartExam}
              className="btn btn-primary"
            >
              <CheckCircle2 size={18} />
              <span>Start Timer & Begin Typing</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="exam-workspace">
          {/* Reference Passage Box (Softcopy vs Hardcopy) */}
          {settings.mode === 'softcopy' ? (
            <div className="passage-box" onCopy={(e) => e.preventDefault()}>
              {settings.highlightEnabled ? (
                <p className="passage-text">
                  {test.words.map((word, idx) => {
                    let cls = 'p-word';
                    if (idx === activeWordIndex) {
                      cls += ' current-word';
                    } else if (
                      !settings.repeatPassage &&
                      idx < completedWordCount
                    ) {
                      cls +=
                        typedWordsArray[idx] === word
                          ? ' done-correct'
                          : ' done-wrong';
                    }
                    return (
                      <span key={idx} className={cls}>
                        {word}{' '}
                      </span>
                    );
                  })}
                </p>
              ) : (
                <p className="passage-text">{test.passage}</p>
              )}
            </div>
          ) : (
            <div className="hardcopy-banner">
              <EyeOff size={22} />
              <div>
                <strong>Hardcopy Mode Active — Passage Hidden</strong>
                <p>
                  Read directly from your printed/downloaded A4 sheet and type
                  below.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="btn btn-outline btn-sm"
              >
                <FileDown size={15} />
                <span>Re-download PDF</span>
              </button>
            </div>
          )}

          {/* Typing Input Area */}
          <div className="typing-box-wrapper">
            <textarea
              ref={textareaRef}
              className="typing-textarea"
              rows={9}
              placeholder="Start typing the passage here..."
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={(e) => e.preventDefault()}
              onDrop={(e) => e.preventDefault()}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              disabled={submitting}
            />

            <div className="typing-footer">
              <span className="hint-text">
                <AlertTriangle size={14} /> Proofread carefully before submitting—
                every 3 major mistakes deduct 1 full mark.
              </span>

              <button
                type="button"
                onClick={handleFinalSubmit}
                className="btn btn-primary"
                disabled={submitting || typedWordCount === 0}
              >
                <Send size={16} />
                <span>
                  {submitting
                    ? 'Evaluating via WBPSC Engine...'
                    : 'Submit & Evaluate'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TypingTestPage;