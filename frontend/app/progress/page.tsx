"use client";

import { useState } from "react";
import {
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Dumbbell,
  Flame,
  RefreshCw,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DonutRing } from "@/components/Charts";
import { ExerciseGlyph } from "@/components/PoseVisuals";
import { getProgressSnapshot } from "@/lib/analytics";
import { triggerJsonDownload, useVisionFitStore } from "@/lib/visionfit-store";
import { useAnalyticsNow } from "@/lib/use-analytics-now";
import type { AnalyticsTimeframe } from "@/types/visionfit";

const TIMEFRAME_OPTIONS: { id: AnalyticsTimeframe; label: string }[] = [
  { id: "this-week", label: "This Week" },
  { id: "this-month", label: "This Month" },
  { id: "last-3-months", label: "Last 3 Months" },
  { id: "all-time", label: "All Time" },
];

export default function ProgressPage() {
  const { state } = useVisionFitStore();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>("this-week");
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const now = useAnalyticsNow();
  const snapshot = getProgressSnapshot(state.workoutHistory, timeframe, now);
  const consistencyPercent = Math.round(
    (snapshot.consistencyDaysCompleted /
      Math.max(1, snapshot.consistencyDaysTarget)) *
      100
  );
  const restDays = Math.max(
    0,
    snapshot.consistencyDaysTarget - snapshot.consistencyDaysCompleted
  );

  // Build SVG polyline/polygon coordinates for Form Score Trend (75% - 100%).
  const svgPoints = snapshot.trendPoints.map((point, index) => {
    const x =
      snapshot.trendPoints.length > 1
        ? 8 + (index * 84) / (snapshot.trendPoints.length - 1)
        : 50;
    const clamped = Math.max(75, Math.min(100, point.score));
    const y = 92 - ((clamped - 75) / 25) * 76;
    return { ...point, x, y };
  });

  const polylineStr = svgPoints.map((pt) => `${pt.x},${pt.y}`).join(" ");

  function handleDownload(tf: AnalyticsTimeframe) {
    const data = getProgressSnapshot(state.workoutHistory, tf, new Date());
    triggerJsonDownload(`visionfit-progress-${tf}.json`, {
      exportedAt: new Date().toISOString(),
      ...data,
    });
    setShowDownloadMenu(false);
  }

  return (
    <AppShell
      activeNav="progress"
      title="Progress & Analytics"
      subtitle="Track your performance, improvement and workout consistency."
      titleIcon={<TrendingUp />}
    >
      <div className="vf-progress-toolbar">
        <div className="vf-category-pills" role="tablist" aria-label="Timeframe">
          {TIMEFRAME_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={timeframe === option.id}
              className={`vf-pill-button ${
                timeframe === option.id ? "active" : ""
              }`}
              onClick={() => setTimeframe(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="vf-progress-actions">
          <div className="vf-date-chip">
            <Calendar />
            <span>{snapshot.dateRangeLabel}</span>
            <ChevronDown />
          </div>

          <div className="vf-dropdown-wrap">
            <button
              type="button"
              className="vf-download-primary-btn"
              onClick={() => setShowDownloadMenu((prev) => !prev)}
            >
              <Download />
              <span>Export Progress Data</span>
              <ChevronDown />
            </button>

            {showDownloadMenu && (
              <div className="vf-download-menu" role="menu">
                {TIMEFRAME_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitem"
                    className={`vf-download-menu-item ${
                      timeframe === option.id ? "active" : ""
                    }`}
                    onClick={() => handleDownload(option.id)}
                  >
                    <span>Export {option.label} Data (JSON)</span>
                    {timeframe === option.id && <Check />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="dashboard-stats">
        <article className="dashboard-stat-card">
          <div className="stat-icon">
            <Dumbbell />
          </div>
          <div className="stat-content">
            <strong>{snapshot.workoutsCount}</strong>
            <span>Workouts</span>
          </div>
        </article>

        <article className="dashboard-stat-card cyan">
          <div className="stat-icon">
            <RefreshCw />
          </div>
          <div className="stat-content">
            <strong>{snapshot.totalReps}</strong>
            <span>Total Reps</span>
          </div>
        </article>

        <article className="dashboard-stat-card green">
          <div className="stat-icon">
            <Award />
          </div>
          <div className="stat-content">
            <strong>
              {snapshot.avgFormScore === null
                ? "—"
                : `${snapshot.avgFormScore}%`}
            </strong>
            <span>Avg. Form Score</span>
          </div>
        </article>

        <article className="dashboard-stat-card orange">
          <div className="stat-icon">
            <Flame />
          </div>
          <div className="stat-content">
            <strong>
              {snapshot.estCaloriesBurned === null
                ? "—"
                : `≈ ${snapshot.estCaloriesBurned} kcal`}
            </strong>
            <span>Est. Calories Burned</span>
          </div>
        </article>
      </section>

      <section className="vf-progress-mid-grid">
        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <TrendingUp />
            <div>
              <h3>Form Score Trend</h3>
              <p className="vf-panel-sub">Your average form score over time.</p>
            </div>
          </div>

          <div className="vf-trend-chart">
            <div className="vf-trend-y">
              {[100, 95, 90, 85, 80, 75].map((tick) => (
                <span key={tick}>{tick}%</span>
              ))}
            </div>

            <div className="vf-trend-plot">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="vf-rep-grid-line"
                  style={{ top: `${idx * 18}%` }}
                />
              ))}

              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="vf-trend-svg"
                role="img"
                aria-label="Form score trend"
              >
                <defs>
                  <linearGradient
                    id="progressAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#9bff35" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#9bff35" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                <polygon
                  points={
                    svgPoints.length > 0
                      ? `${svgPoints[0].x},95 ${polylineStr} ${
                          svgPoints[svgPoints.length - 1].x
                        },95`
                      : ""
                  }
                  fill="url(#progressAreaGrad)"
                />

                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="#9bff35"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />

                {svgPoints.map((pt) => (
                  <circle
                    key={pt.label}
                    cx={pt.x}
                    cy={pt.y}
                    r="1.9"
                    fill="#9bff35"
                    stroke="#ffffff"
                    strokeWidth="0.6"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
              {svgPoints.length === 0 && (
                <div className="vf-empty-state">
                  Form analysis will appear when CV results are available.
                </div>
              )}

              <div className="vf-trend-labels" aria-hidden="true">
                {svgPoints.map((pt) => (
                  <span
                    key={pt.label}
                    className="vf-trend-point-label"
                    style={{
                      left: `${pt.x}%`,
                      top: `calc(${pt.y}% - 16px)`,
                    }}
                  >
                    {pt.score}%
                  </span>
                ))}
              </div>

              <div className="vf-trend-x">
                {svgPoints.map((pt) => (
                  <span key={pt.label}>{pt.label}</span>
                ))}
              </div>
            </div>
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Calendar />
            <div>
              <h3>Workout Consistency</h3>
              <p className="vf-panel-sub">How regularly you work out.</p>
            </div>
          </div>

          <div className="vf-consistency-body">
            <DonutRing
              percentage={consistencyPercent}
              primaryLabel={`${snapshot.consistencyDaysCompleted} / ${snapshot.consistencyDaysTarget}`}
              secondaryLabel="Days"
              size={114}
              strokeWidth={13}
            />

            <div className="vf-consistency-stats">
              <strong className="vf-consistency-pct">
                {consistencyPercent}%
              </strong>
              <span className="vf-consistency-label">Consistency</span>

              <ul className="vf-legend-list compact">
                <li>
                  <span className="vf-dot lime" />
                  <span>Workout Days ({snapshot.consistencyDaysCompleted})</span>
                </li>
                <li>
                  <span className="vf-dot teal" />
                  <span>Rest Days ({restDays})</span>
                </li>
              </ul>
            </div>
          </div>
        </article>

        <article className="vf-panel-card vf-streak-card">
          <div className="vf-panel-heading">
            <Flame />
            <h3>Your Streak</h3>
          </div>

          <div className="vf-streak-highlight">
            <strong>{snapshot.currentStreakDays} Days</strong>
            <span>Current Streak</span>
          </div>

          <div className="vf-streak-best">
            <Trophy />
            <div>
              <span>Longest Streak</span>
              <strong>{snapshot.longestStreakDays} Days</strong>
            </div>
          </div>
        </article>
      </section>

      <section className="vf-progress-bottom-grid">
        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Dumbbell />
            <div>
              <h3>Exercise Performance</h3>
              <p className="vf-panel-sub">
                Average form score for each exercise.
              </p>
            </div>
          </div>

          <div className="vf-ex-perf-list">
            {snapshot.exercisePerformance.length === 0 ? (
              <div className="vf-empty-state">
                No form analysis data is available yet.
              </div>
            ) : snapshot.exercisePerformance.map((item) => (
              <div key={item.slug} className="vf-ex-perf-row">
                <span className="vf-ex-perf-name">{item.name}</span>
                <div className="vf-ex-perf-track">
                  <div
                    className="vf-ex-perf-fill"
                    style={{ width: `${item.avgScore}%` }}
                  />
                </div>
                <strong>{item.avgScore}%</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Trophy />
            <div>
              <h3>Personal Records</h3>
              <p className="vf-panel-sub">Your best performance so far.</p>
            </div>
          </div>

          <div className="vf-pr-list">
            {snapshot.personalRecords.map((record) => (
              <div key={record.slug} className="vf-pr-row">
                <div className="vf-pr-left">
                  <span className="vf-pr-icon">
                    <ExerciseGlyph slug={record.slug} />
                  </span>
                  <strong>{record.exerciseName}</strong>
                </div>
                <span className="vf-pr-badge">{record.bestLabel}</span>
                {record.bestScore !== null && (
                  <strong className="vf-lime-text">
                    {record.bestScore}% form
                  </strong>
                )}
              </div>
            ))}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <BarChart3 />
            <h3>Key Insights</h3>
          </div>

          <ul className="vf-insights-list">
            {snapshot.insights.map((insight, index) => (
              <li key={index}>
                <CheckCircle2 className="good" />
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </AppShell>
  );
}
