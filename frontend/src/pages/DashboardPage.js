import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    PlusCircle,
    Trophy,
    FileDown,
    Play,
    CheckCircle2,
    XCircle,
    Clock,
    Award,
    Target,
    Zap,
    Eye,
} from 'lucide-react';
import { api } from '../api/axiosClient';

const DashboardPage = () => {
    const [tests, setTests] = useState([]);
    const [overview, setOverview] = useState(null);
    const [todayContest, setTodayContest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const [testsRes, overviewRes, contestRes] = await Promise.all([
                    api.get('/tests'),
                    api.get('/progress/overview'),
                    api.get('/live-contests/today'),
                ]);
                setTests(testsRes.tests || []);
                setOverview(overviewRes);
                setTodayContest(contestRes.contest);
            } catch (err) {
                setError(err.message || 'Failed to load dashboard');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const handleDownloadPdf = async (test) => {
        try {
            await api.downloadPdf(
                `/tests/${test._id}/pdf`,
                `WBPSC_${test.title.replace(/\s+/g, '_')}.pdf`
            );
        } catch (err) {
            alert(err.message || 'Failed to download PDF');
        }
    };

    if (loading) {
        return (
            <div className="center-screen">
                <div className="spinner" />
                <p>Loading your workspace...</p>
            </div>
        );
    }

    const summary = overview?.summary || {};
    const recentResults = overview?.recentResults || [];

    return (
        <div className="page-container">
            {error && <div className="alert alert-error">{error}</div>}

            {/* Top Action Banner */}
            <div className="hero-banner">
                <div>
                    <h1>WBPSC Clerkship Typing Dashboard</h1>
                    <p>
                        Official standard rules: Minimum 200 words in 10 minutes • Qualifying
                        cutoff: <strong>140 Marks</strong> (Major: -0.33, Minor: -0.15)
                    </p>
                </div>
                <div className="hero-actions">
                    <Link to="/create-test" className="btn btn-primary">
                        <PlusCircle size={18} />
                        <span>Create Custom Test</span>
                    </Link>
                    <Link to="/live-contest" className="btn btn-amber">
                        <Trophy size={18} />
                        <span>
                            7:00 PM Live Mock{' '}
                            {todayContest?.status === 'live' ? '(LIVE NOW)' : ''}
                        </span>
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-icon blue">
                        <Award size={22} />
                    </div>
                    <div>
                        <span className="kpi-label">Best Marks</span>
                        <h3 className="kpi-value">{summary.bestMarks ?? 0}</h3>
                        <small>Cutoff: 140.00</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon green">
                        <Zap size={22} />
                    </div>
                    <div>
                        <span className="kpi-label">Best Net WPM</span>
                        <h3 className="kpi-value">{summary.bestNetWpm ?? 0}</h3>
                        <small>Avg: {summary.avgNetWpm ?? 0} WPM</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon purple">
                        <Target size={22} />
                    </div>
                    <div>
                        <span className="kpi-label">Avg Accuracy</span>
                        <h3 className="kpi-value">{summary.avgAccuracy ?? 0}%</h3>
                        <small>{summary.totalAttempts ?? 0} total attempts</small>
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-icon amber">
                        <CheckCircle2 size={22} />
                    </div>
                    <div>
                        <span className="kpi-label">Qualification Rate</span>
                        <h3 className="kpi-value">{summary.qualificationRate ?? 0}%</h3>
                        <small>
                            {summary.qualifiedCount ?? 0} passed /{' '}
                            {summary.disqualifiedCount ?? 0} failed
                        </small>
                    </div>
                </div>
            </div>

            {/* Two-Column Section: My Practice Tests & Recent Results */}
            <div className="two-col-grid">
                {/* Left: Practice Tests */}
                <section className="card">
                    <div className="card-header">
                        <h2>My Practice Tests ({tests.length})</h2>
                        <Link to="/create-test" className="text-link">
                            + New Test
                        </Link>
                    </div>

                    {tests.length === 0 ? (
                        <div className="empty-state">
                            <p>No custom practice tests created yet.</p>
                            <Link to="/create-test" className="btn btn-primary btn-sm">
                                Create Your First Test
                            </Link>
                        </div>
                    ) : (
                        <div className="list-stack">
                            {tests.map((test) => (
                                <div key={test._id} className="list-item">
                                    <div className="list-item-main">
                                        <div className="item-title-row">
                                            <strong>{test.title}</strong>
                                            <span
                                                className={`badge ${test.settings.mode === 'hardcopy'
                                                        ? 'badge-purple'
                                                        : 'badge-blue'
                                                    }`}
                                            >
                                                {test.settings.mode.toUpperCase()}
                                            </span>
                                            <span className="badge badge-gray">
                                                {test.settings.difficulty.toUpperCase()}
                                            </span>
                                        </div>
                                        <p className="item-meta">
                                            Topic: {test.topic} • {test.settings.wordCount} words •{' '}
                                            {Math.round(test.settings.durationSeconds / 60)} min
                                        </p>
                                    </div>

                                    <div className="list-item-actions">
                                        {test.settings.mode === 'hardcopy' && (
                                            <button
                                                type="button"
                                                onClick={() => handleDownloadPdf(test)}
                                                className="btn btn-outline btn-sm"
                                                title="Download Printable A4 Hardcopy PDF"
                                            >
                                                <FileDown size={15} />
                                                <span>PDF</span>
                                            </button>
                                        )}

                                        {test.status === 'completed' ? (
                                            <span className="status-pill done">Completed</span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/test/${test._id}`)}
                                                className="btn btn-primary btn-sm"
                                            >
                                                <Play size={15} />
                                                <span>
                                                    {test.status === 'started' ? 'Resume' : 'Start'}
                                                </span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Right: Recent Evaluated Results */}
                <section className="card">
                    <div className="card-header">
                        <h2>Recent Evaluated Attempts</h2>
                        <Link to="/progress" className="text-link">
                            Full Analytics
                        </Link>
                    </div>

                    {recentResults.length === 0 ? (
                        <div className="empty-state">
                            <p>Complete a practice test or 7 PM live mock to see scores.</p>
                        </div>
                    ) : (
                        <div className="list-stack">
                            {recentResults.slice(0, 8).map((res) => (
                                <div key={res._id} className="list-item">
                                    <div className="list-item-main">
                                        <div className="item-title-row">
                                            <strong>
                                                {res.test?.title ||
                                                    res.liveContest?.title ||
                                                    'Typing Attempt'}
                                            </strong>
                                            {res.qualified ? (
                                                <span className="badge badge-green">
                                                    <CheckCircle2 size={12} /> QUALIFIED
                                                </span>
                                            ) : (
                                                <span className="badge badge-red">
                                                    <XCircle size={12} /> NOT QUALIFIED
                                                </span>
                                            )}
                                        </div>
                                        <p className="item-meta">
                                            Marks: <strong>{res.marks}</strong> • Net WPM:{' '}
                                            <strong>{res.netWpm}</strong> • Acc:{' '}
                                            <strong>{res.accuracy}%</strong> • Major:{' '}
                                            {res.majorMistakes}, Minor: {res.minorMistakes}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => navigate(`/result/${res._id}`)}
                                        className="btn btn-outline btn-sm"
                                    >
                                        <Eye size={15} />
                                        <span>Report</span>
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

export default DashboardPage;