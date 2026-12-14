import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Trophy,
    Clock,
    Send,
    Users,
    CheckCircle2,
    XCircle,
    Calendar,
    Award,
} from 'lucide-react';
import { api } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const LiveContestPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [contestData, setContestData] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [pastContests, setPastContests] = useState([]);
    const [selectedContestTitle, setSelectedContestTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Countdown & active typing state
    const [countdownText, setCountdownText] = useState('');
    const [isTypingActive, setIsTypingActive] = useState(false);
    const [typedText, setTypedText] = useState('');
    const [secondsLeft, setSecondsLeft] = useState(600);
    const [submitting, setSubmitting] = useState(false);

    const submittedRef = useRef(false);
    const typedTextRef = useRef('');
    const secondsLeftRef = useRef(600);
    const textareaRef = useRef(null);

    useEffect(() => {
        typedTextRef.current = typedText;
    }, [typedText]);

    useEffect(() => {
        secondsLeftRef.current = secondsLeft;
    }, [secondsLeft]);

    const fetchTodayAndHistory = useCallback(async () => {
        try {
            const [todayRes, historyRes] = await Promise.all([
                api.get('/live-contests/today'),
                api.get('/live-contests/history'),
            ]);
            setContestData(todayRes);
            setPastContests(historyRes.contests || []);

            if (todayRes.contest?._id) {
                const lbRes = await api.get(
                    `/live-contests/${todayRes.contest._id}/leaderboard`
                );
                setLeaderboard(lbRes.leaderboard || []);
                setSelectedContestTitle(todayRes.contest.title);
            }
        } catch (err) {
            setError(err.message || 'Failed to load daily live contest');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTodayAndHistory();
    }, [fetchTodayAndHistory]);

    // Countdown until 7:00 PM IST when status === 'scheduled'
    useEffect(() => {
        const contest = contestData?.contest;
        if (!contest || contest.status !== 'scheduled') return;

        const interval = setInterval(() => {
            const target = new Date(contest.scheduledStartAt).getTime();
            const diff = target - Date.now();

            if (diff <= 0) {
                clearInterval(interval);
                fetchTodayAndHistory(); // Re-fetch immediately at 7:00 PM IST to unlock passage
                return;
            }

            const hrs = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diff % (1000 * 60)) / 1000);
            setCountdownText(
                `${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(
                    2,
                    '0'
                )}m : ${String(secs).padStart(2, '0')}s`
            );
        }, 1000);

        return () => clearInterval(interval);
    }, [contestData, fetchTodayAndHistory]);

    const handleSubmitContest = useCallback(async () => {
        const contest = contestData?.contest;
        if (submittedRef.current || !contest) return;
        submittedRef.current = true;
        setSubmitting(true);

        const elapsed = Math.max(
            1,
            contest.durationSeconds - secondsLeftRef.current
        );

        try {
            const res = await api.post(`/live-contests/${contest._id}/submit`, {
                typedText: typedTextRef.current,
                timeTakenSeconds: elapsed,
            });
            navigate(`/result/${res.result._id}`);
        } catch (err) {
            submittedRef.current = false;
            setSubmitting(false);
            setError(err.message || 'Failed to submit contest entry');
        }
    }, [contestData, navigate]);

    // 10-minute active contest timer
    useEffect(() => {
        if (!isTypingActive) return;

        const timer = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmitContest();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isTypingActive, handleSubmitContest]);

    const handleStartLiveTyping = () => {
        const contest = contestData?.contest;
        if (!contest) return;
        // Cap remaining time by the 7:10 PM IST window if user joins a few minutes late
        const msRemainingInWindow =
            new Date(contest.scheduledEndAt).getTime() - Date.now() - 60 * 1000;
        const allowedSecs = Math.max(
            30,
            Math.min(
                contest.durationSeconds,
                Math.floor(msRemainingInWindow / 1000)
            )
        );
        setSecondsLeft(allowedSecs);
        setIsTypingActive(true);
        setTimeout(() => {
            if (textareaRef.current) textareaRef.current.focus();
        }, 50);
    };

    const handleLoadPastLeaderboard = async (pastContest) => {
        try {
            const lbRes = await api.get(
                `/live-contests/${pastContest._id}/leaderboard`
            );
            setLeaderboard(lbRes.leaderboard || []);
            setSelectedContestTitle(pastContest.title);
        } catch (err) {
            alert(err.message || 'Failed to load leaderboard');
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
                <p>Connecting to Daily 7:00 PM Live Arena...</p>
            </div>
        );
    }

    const contest = contestData?.contest;
    const alreadySubmitted = contestData?.alreadySubmitted;
    const myResult = contestData?.myResult;
    const typedWordsCount = typedText.trim()
        ? typedText.trim().split(/\s+/).filter(Boolean).length
        : 0;

    return (
        <div className="page-container">
            {error && <div className="alert alert-error">{error}</div>}

            {/* Contest Header Card */}
            {contest && (
                <div className="card contest-hero">
                    <div className="contest-header-row">
                        <div>
                            <span
                                className={`badge ${contest.status === 'live'
                                        ? 'badge-green'
                                        : contest.status === 'scheduled'
                                            ? 'badge-amber'
                                            : 'badge-gray'
                                    }`}
                            >
                                {contest.status === 'live'
                                    ? '● LIVE NOW (7:00 PM IST)'
                                    : contest.status === 'scheduled'
                                        ? 'SCHEDULED FOR 7:00 PM IST'
                                        : 'COMPLETED'}
                            </span>
                            <h1>{contest.title}</h1>
                            <p className="item-meta">
                                Topic: <strong>{contest.topic}</strong> •{' '}
                                {contest.wordCount} words • 10 Minutes • Difficulty:{' '}
                                {contest.difficulty.toUpperCase()}
                            </p>
                        </div>

                        <div className="metric-pill">
                            <Users size={18} />
                            <div>
                                <span>Participants</span>
                                <strong>{contest.participantsCount}</strong>
                            </div>
                        </div>
                    </div>

                    {/* State 1: Scheduled before 7:00 PM IST */}
                    {contest.status === 'scheduled' && (
                        <div className="countdown-panel">
                            <Clock size={28} />
                            <div>
                                <p>Today&apos;s Live Contest unlocks automatically in:</p>
                                <h2 className="countdown-digits">
                                    {countdownText || 'Calculating...'}
                                </h2>
                                <small>
                                    All candidates type the exact same unseen 200-word passage at
                                    7:00 PM IST.
                                </small>
                            </div>
                        </div>
                    )}

                    {/* State 2: Live and user hasn't started typing yet */}
                    {contest.status === 'live' &&
                        !alreadySubmitted &&
                        !isTypingActive && (
                            <div className="live-ready-box">
                                <p>
                                    The 7:00 PM IST contest window is open! Click below to begin
                                    your 10-minute run. (Passage repeats automatically if you
                                    finish 200 words early.)
                                </p>
                                <button
                                    type="button"
                                    onClick={handleStartLiveTyping}
                                    className="btn btn-primary"
                                >
                                    <Trophy size={18} />
                                    <span>Enter Live Contest & Start Typing</span>
                                </button>
                            </div>
                        )}

                    {/* State 3: Active Live Typing Workspace */}
                    {contest.status === 'live' &&
                        !alreadySubmitted &&
                        isTypingActive && (
                            <div className="exam-workspace mt-3">
                                <div className="exam-topbar">
                                    <div className="metric-pill">
                                        <span>Words Typed</span>
                                        <strong>{typedWordsCount}</strong>
                                    </div>
                                    <div
                                        className={`metric-pill timer-pill ${secondsLeft <= 60 ? 'urgent' : ''
                                            }`}
                                    >
                                        <Clock size={18} />
                                        <strong>{formatTime(secondsLeft)}</strong>
                                    </div>
                                </div>

                                <div className="passage-box" onCopy={(e) => e.preventDefault()}>
                                    <p className="passage-text">{contest.passage}</p>
                                </div>

                                <textarea
                                    ref={textareaRef}
                                    className="typing-textarea"
                                    rows={8}
                                    placeholder="Type the live contest passage here..."
                                    value={typedText}
                                    onChange={(e) => setTypedText(e.target.value)}
                                    onPaste={(e) => e.preventDefault()}
                                    onDrop={(e) => e.preventDefault()}
                                    spellCheck={false}
                                    autoComplete="off"
                                    disabled={submitting}
                                />

                                <div className="typing-footer">
                                    <span className="hint-text">
                                        Auto-submits when timer hits 00:00.
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleSubmitContest}
                                        className="btn btn-primary"
                                        disabled={submitting || typedWordsCount === 0}
                                    >
                                        <Send size={16} />
                                        <span>
                                            {submitting ? 'Submitting Entry...' : 'Submit Live Entry'}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        )}

                    {/* State 4: Already Submitted */}
                    {alreadySubmitted && myResult && (
                        <div className="verdict-banner verdict-pass mt-3">
                            <Award size={28} />
                            <div>
                                <strong>Your Live Contest Score Recorded!</strong>
                                <p>
                                    Marks: <strong>{myResult.marks}</strong> • Net WPM:{' '}
                                    <strong>{myResult.netWpm}</strong> • Accuracy:{' '}
                                    <strong>{myResult.accuracy}%</strong> • Status:{' '}
                                    {myResult.qualified ? 'QUALIFIED' : 'NOT QUALIFIED'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigate(`/result/${myResult._id}`)}
                                className="btn btn-outline btn-sm"
                            >
                                View Full Report
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Leaderboard & Past Contests Grid */}
            <div className="two-col-grid">
                {/* Leaderboard Table */}
                <section className="card">
                    <div className="card-header">
                        <h2>
                            <Trophy size={20} /> {selectedContestTitle || 'Leaderboard'}
                        </h2>
                        <button
                            type="button"
                            onClick={fetchTodayAndHistory}
                            className="btn btn-outline btn-sm"
                        >
                            Refresh Ranks
                        </button>
                    </div>
                    <p className="subtitle">
                        Ranked strictly by WBPSC Marks (standard competition ranking: equal
                        marks share the same rank).
                    </p>

                    {leaderboard.length === 0 ? (
                        <div className="empty-state">
                            <p>No submissions recorded for this contest yet.</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Rank</th>
                                        <th>Candidate</th>
                                        <th>Marks</th>
                                        <th>Net WPM</th>
                                        <th>Accuracy</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaderboard.map((row, idx) => {
                                        const rowUserId = row.user || row.userId;
                                        const isMe = String(rowUserId) === String(user?.id);
                                        return (
                                            <tr key={idx} className={isMe ? 'highlight-row' : ''}>
                                                <td>
                                                    <strong>#{row.rank}</strong>
                                                </td>
                                                <td>
                                                    {row.userName} {isMe && <strong>(You)</strong>}
                                                </td>
                                                <td>
                                                    <strong>{row.marks}</strong>
                                                </td>
                                                <td>{row.netWpm}</td>
                                                <td>{row.accuracy}%</td>
                                                <td>
                                                    {row.qualified ? (
                                                        <span className="badge badge-green">
                                                            <CheckCircle2 size={12} /> Qualified
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-red">
                                                            <XCircle size={12} /> Disqualified
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Past Daily Contests Archive */}
                <section className="card">
                    <div className="card-header">
                        <h2>
                            <Calendar size={20} /> Past 7 PM Contests
                        </h2>
                    </div>

                    {pastContests.length === 0 ? (
                        <div className="empty-state">
                            <p>Completed daily contests will appear here.</p>
                        </div>
                    ) : (
                        <div className="list-stack">
                            {pastContests.map((pc) => (
                                <div key={pc._id} className="list-item">
                                    <div className="list-item-main">
                                        <strong>{pc.title}</strong>
                                        <p className="item-meta">
                                            {pc.topic} • {pc.participantsCount} contestants
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleLoadPastLeaderboard(pc)}
                                        className="btn btn-outline btn-sm"
                                    >
                                        View Ranks
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default LiveContestPage;