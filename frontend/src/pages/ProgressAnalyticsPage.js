import React, { useEffect, useState } from 'react';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ReferenceLine,
} from 'recharts';
import { BarChart3, TrendingUp, AlertTriangle } from 'lucide-react';
import { api } from '../api/axiosClient';

const ProgressAnalyticsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadOverview = async () => {
            try {
                const res = await api.get('/progress/overview');
                setData(res);
            } catch (err) {
                setError(err.message || 'Failed to load analytics');
            } finally {
                setLoading(false);
            }
        };

        loadOverview();
    }, []);

    if (loading) {
        return (
            <div className="center-screen">
                <div className="spinner" />
                <p>Building your performance charts...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="page-container">
                <div className="alert alert-error">{error || 'No data available'}</div>
            </div>
        );
    }

    const { summary, trendChart, mistakeChart, modeBreakdown, difficultyBreakdown } =
        data;

    const mistakeBarData = [
        { name: 'Omitted', count: mistakeChart.omitted_word || 0 },
        { name: 'Extra Word', count: mistakeChart.extra_word || 0 },
        { name: 'Spelling', count: mistakeChart.spelling_error || 0 },
        { name: 'Attached Punct.', count: mistakeChart.punctuation_attached || 0 },
        { name: 'Punct. Error', count: mistakeChart.punctuation_error || 0 },
        { name: 'Case Error', count: mistakeChart.case_error || 0 },
    ];

    return (
        <div className="page-container">
            <div className="card-header">
                <div>
                    <h1>
                        <BarChart3 size={24} /> Graphical Progress &amp; Error Analytics
                    </h1>
                    <p className="subtitle">
                        Track your marks against the 140-mark WBPSC qualifying line, Net
                        WPM growth, and error patterns.
                    </p>
                </div>
            </div>

            {/* Summary Strip */}
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Average Marks</span>
                        <h3 className="kpi-value">{summary.avgMarks}</h3>
                        <small>Best: {summary.bestMarks}</small>
                    </div>
                </div>
                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Average Net WPM</span>
                        <h3 className="kpi-value">{summary.avgNetWpm}</h3>
                        <small>Best: {summary.bestNetWpm} WPM</small>
                    </div>
                </div>
                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Average Gross WPM</span>
                        <h3 className="kpi-value">{summary.avgGrossWpm}</h3>
                        <small>Accuracy: {summary.avgAccuracy}%</small>
                    </div>
                </div>
                <div className="kpi-card">
                    <div>
                        <span className="kpi-label">Qualified Attempts</span>
                        <h3 className="kpi-value">
                            {summary.qualifiedCount} / {summary.totalAttempts}
                        </h3>
                        <small>Pass Rate: {summary.qualificationRate}%</small>
                    </div>
                </div>
            </div>

            {trendChart.length === 0 ? (
                <div className="card empty-state">
                    <p>
                        Complete at least one typing test or 7:00 PM live mock to render
                        your progress charts.
                    </p>
                </div>
            ) : (
                <>
                    {/* Chart 1: WBPSC Marks Trend with 140 Cutoff Line */}
                    <div className="card">
                        <h2>
                            <TrendingUp size={20} /> WBPSC Marks Progression (Cutoff = 140)
                        </h2>
                        <div className="chart-box">
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={trendChart}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="attempt" tickFormatter={(v) => `#${v}`} />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <ReferenceLine
                                        y={140}
                                        stroke="#dc2626"
                                        strokeDasharray="6 6"
                                        label={{
                                            value: 'Qualifying Cutoff (140)',
                                            fill: '#dc2626',
                                            fontSize: 12,
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="marks"
                                        name="WBPSC Marks"
                                        stroke="#2563eb"
                                        strokeWidth={3}
                                        dot={{ r: 4 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Chart 2 & 3: Net vs Gross WPM + Mistake Category Breakdown */}
                    <div className="two-col-grid">
                        <div className="card">
                            <h2>Net WPM vs. Gross WPM Speed Trend</h2>
                            <div className="chart-box">
                                <ResponsiveContainer width="100%" height={280}>
                                    <AreaChart data={trendChart}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="attempt" tickFormatter={(v) => `#${v}`} />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Area
                                            type="monotone"
                                            dataKey="grossWpm"
                                            name="Gross WPM"
                                            stroke="#94a3b8"
                                            fill="#e2e8f0"
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="netWpm"
                                            name="Net WPM"
                                            stroke="#16a34a"
                                            fill="#bbf7d0"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="card">
                            <h2>
                                <AlertTriangle size={19} /> Total Mistakes by Category
                            </h2>
                            <div className="chart-box">
                                <ResponsiveContainer width="100%" height={280}>
                                    <BarChart data={mistakeBarData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                        <YAxis allowDecimals={false} />
                                        <Tooltip />
                                        <Bar
                                            dataKey="count"
                                            name="Mistake Count"
                                            fill="#f59e0b"
                                            radius={[6, 6, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Mode & Difficulty Breakdown */}
                    <div className="two-col-grid">
                        <div className="card">
                            <h2>Softcopy vs. Hardcopy Performance</h2>
                            <div className="breakdown-grid">
                                {['softcopy', 'hardcopy'].map((m) => (
                                    <div key={m} className="breakdown-item">
                                        <div>
                                            <strong>{m.toUpperCase()}</strong>
                                            <p className="item-meta">
                                                {modeBreakdown[m]?.count || 0} tests • Avg Marks:{' '}
                                                {modeBreakdown[m]?.avgMarks || 0}
                                            </p>
                                        </div>
                                        <strong>{modeBreakdown[m]?.avgNetWpm || 0} WPM</strong>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card">
                            <h2>Difficulty Level Breakdown</h2>
                            <div className="breakdown-grid">
                                {['easy', 'medium', 'hard'].map((d) => (
                                    <div key={d} className="breakdown-item">
                                        <div>
                                            <strong>{d.toUpperCase()}</strong>
                                            <p className="item-meta">
                                                {difficultyBreakdown[d]?.count || 0} tests • Avg
                                                Marks: {difficultyBreakdown[d]?.avgMarks || 0}
                                            </p>
                                        </div>
                                        <strong>
                                            {difficultyBreakdown[d]?.avgNetWpm || 0} WPM
                                        </strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ProgressAnalyticsPage;