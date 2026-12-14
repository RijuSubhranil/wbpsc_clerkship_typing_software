import React from 'react';
import { Link } from 'react-router-dom';
import {
    Keyboard,
    ArrowRight,
    LogIn,
    Sparkles,
    FileText,
    Trophy,
    BarChart3,
    ShieldCheck,
    CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
    const { user } = useAuth();

    return (
        <div className="landing-page">
            {/* Top Public Header */}
            <header className="navbar">
                <div className="navbar-inner">
                    <Link to="/" className="brand-logo">
                        <Keyboard size={22} />
                        <span>WBPSC Clerkship Typing</span>
                    </Link>

                    <div className="hero-actions">
                        {user ? (
                            <Link to="/dashboard" className="btn btn-primary btn-sm">
                                <span>Go to Dashboard</span>
                                <ArrowRight size={16} />
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" className="btn btn-outline btn-sm">
                                    <LogIn size={16} />
                                    <span>Sign In</span>
                                </Link>
                                <Link to="/signup" className="btn btn-primary btn-sm">
                                    <span>Start Free Practice</span>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="landing-hero">
                <div className="landing-hero-inner">
                    <span className="landing-pill">
                        Official WBPSC Clerkship Computer Typing Exam Simulator
                    </span>
                    <h1>
                        Master the 200-Word, 10-Minute Typing Test &amp; Score Above 140
                    </h1>
                    <p>
                        Built specifically around WBPSC Clerkship evaluation rules—with
                        AI-generated exam passages, printable A4 hardcopy mode, daily 7:00
                        PM IST live mocks, and exact major/minor mistake diagnostics.
                    </p>

                    <div className="landing-cta-row">
                        {user ? (
                            <Link to="/dashboard" className="btn btn-primary btn-lg">
                                <span>Open Your Workspace</span>
                                <ArrowRight size={18} />
                            </Link>
                        ) : (
                            <>
                                <Link to="/signup" className="btn btn-primary btn-lg">
                                    <span>Create Candidate Account</span>
                                    <ArrowRight size={18} />
                                </Link>
                                <Link to="/login" className="btn btn-outline btn-lg">
                                    <span>Sign In</span>
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Official Exam Rule Strip */}
                    <div className="rule-strip">
                        <div className="rule-chip">
                            <strong>10 Mins</strong>
                            <span>Strict Duration</span>
                        </div>
                        <div className="rule-chip">
                            <strong>200 Words</strong>
                            <span>Minimum Required</span>
                        </div>
                        <div className="rule-chip">
                            <strong>140 Marks</strong>
                            <span>Qualifying Cutoff</span>
                        </div>
                        <div className="rule-chip">
                            <strong>-0.33 / -0.15</strong>
                            <span>Major / Minor Penalty</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Core Features Grid */}
            <section className="page-container">
                <div className="section-heading">
                    <h2>Everything You Need for Clerkship Skill Test Readiness</h2>
                    <p>
                        Configure every parameter manually—zero hidden defaults, realistic
                        constraints, and instant server-side scoring.
                    </p>
                </div>

                <div className="features-grid">
                    <div className="card feature-card">
                        <div className="kpi-icon blue">
                            <Sparkles size={22} />
                        </div>
                        <h3>AI-Curated Exam Passages</h3>
                        <p>
                            Generate fresh, exact-word-count passages on administrative,
                            economic, and current-affairs topics tailored to Easy, Medium, or
                            Hard difficulty.
                        </p>
                    </div>

                    <div className="card feature-card">
                        <div className="kpi-icon purple">
                            <FileText size={22} />
                        </div>
                        <h3>Softcopy &amp; A4 Hardcopy Modes</h3>
                        <p>
                            Practice on-screen or download a formatted printable A4 PDF sheet
                            to simulate real desk-to-screen hardcopy typing with the screen
                            passage hidden.
                        </p>
                    </div>

                    <div className="card feature-card">
                        <div className="kpi-icon amber">
                            <Trophy size={22} />
                        </div>
                        <h3>Daily 7:00 PM IST Live Mock</h3>
                        <p>
                            Compete simultaneously with fellow candidates on an unseen
                            200-word passage every evening at 7:00 PM IST with transparent
                            marks-based rankings.
                        </p>
                    </div>

                    <div className="card feature-card">
                        <div className="kpi-icon green">
                            <BarChart3 size={22} />
                        </div>
                        <h3>Graphical Progress &amp; Error Audit</h3>
                        <p>
                            Inspect every omitted, extra, spelling, case, and punctuation
                            mistake alongside trend charts tracking your score against the
                            140-mark cutoff.
                        </p>
                    </div>
                </div>

                {/* Formula & Zero-Service Security Callout */}
                <div className="two-col-grid">
                    <div className="card">
                        <h3>
                            <CheckCircle2 size={19} /> Official WBPSC Scoring Formula
                        </h3>
                        <p className="subtitle mt-3">
                            Every submission is aligned word-by-word using dynamic programming
                            and evaluated strictly as:
                        </p>
                        <div className="formula-box">
                            Marks = Typed Words &minus; (0.33 &times; Major Mistakes) &minus;
                            (0.15 &times; Minor Mistakes)
                        </div>
                        <p className="item-meta">
                            Typing fewer than 200 words or scoring below 140 marks marks the
                            attempt as Not Qualified.
                        </p>
                    </div>

                    <div className="card">
                        <h3>
                            <ShieldCheck size={19} /> Privacy-First Backup Recovery Key
                        </h3>
                        <p className="subtitle mt-3">
                            No spam emails or third-party OTP dependencies. Upon registration,
                            you receive a unique 12-character Backup Recovery Key (
                            <code>WBPSC-XXXX-XXXX-XXXX</code>) for instant offline password
                            resets with automatic key rotation.
                        </p>
                    </div>
                </div>
            </section>

            <footer className="landing-footer">
                <p>
                    WBPSC Clerkship Computer Typing Practice Platform • Built for focused,
                    distraction-free exam preparation
                </p>
            </footer>
        </div>
    );
};

export default LandingPage;