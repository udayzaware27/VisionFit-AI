"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Dumbbell,
  Flame,
  Layers,
  Pencil,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getDashboardSummary } from "@/lib/analytics";
import { useAnalyticsNow } from "@/lib/use-analytics-now";
import { FITNESS_GOAL_LABELS } from "@/lib/mock-data";
import { useVisionFitStore } from "@/lib/visionfit-store";
import type { FitnessGoalId } from "@/types/visionfit";

function WeeklyActivityChart({
  weeklyActivity,
}: {
  weeklyActivity: { day: string; workouts: number }[];
}) {
  const maxWorkouts = Math.max(1, ...weeklyActivity.map((item) => item.workouts));
  const yTicks = Array.from({ length: 5 }, (_, index) =>
    Math.ceil((maxWorkouts * (4 - index)) / 4)
  );

  return (
    <div className="dashboard-chart">
      <div className="chart-heading">
        <ChartNoAxesColumnIncreasing />
        <h3>Weekly Activity</h3>
      </div>

      <div className="activity-chart">
        <div className="activity-y-axis">
          {yTicks.map((value, index) => (
            <span key={`${value}-${index}`}>{value}</span>
          ))}
        </div>

        <div className="activity-plot">
          {[0, 1, 2, 3, 4].map((value) => (
            <div
              className="activity-grid-line"
              style={{ bottom: `${(value / 4) * 100}%` }}
              key={value}
            />
          ))}

          <div className="activity-bars">
            {weeklyActivity.map((item) => (
              <div className="activity-bar-column" key={item.day}>
                <div
                  className="activity-bar"
                  style={{ height: `${(item.workouts / maxWorkouts) * 100}%` }}
                  title={`${item.workouts} workouts`}
                />
                <span>{item.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FormScoreChart({
  formScores,
}: {
  formScores: { day: string; score: number }[];
}) {
  const points = formScores
    .map((item, index) => {
      const x =
        formScores.length > 1
          ? 8 + (index * 84) / (formScores.length - 1)
          : 50;
      const y = 100 - ((item.score - 60) / 40) * 100;
      return `${x},${y}`;
    })
    .join(" ");
  const latestScore = formScores.at(-1)?.score;

  return (
    <div className="dashboard-chart">
      <div className="chart-heading">
        <TrendingUp />
        <h3>Form Score Trend</h3>
        <span className="chart-current-score">
          {latestScore === undefined ? "—" : `${latestScore}%`}
        </span>
      </div>

      <div className="form-chart">
        <div className="form-y-axis">
          {[100, 90, 80, 70, 60].map((value) => (
            <span key={value}>{value}%</span>
          ))}
        </div>

        <div className="form-plot">
          {formScores.length > 0 && [0, 1, 2, 3, 4].map((value) => (
            <div
              className="form-grid-line"
              style={{ top: `${value * 25}%` }}
              key={value}
            />
          ))}

          {formScores.length > 0 ? <svg
            className="form-svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label={`Weekly form score trend with ${formScores.length} analyzed days`}
          >
            <defs>
              <linearGradient
                id="formAreaGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#9bff35" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#9bff35" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <polygon
              points={`8,100 ${points} 92,100`}
              fill="url(#formAreaGradient)"
            />

            <polyline
              points={points}
              fill="none"
              stroke="#9bff35"
              strokeWidth="1.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />

            {formScores.map((item, index) => {
              const x =
                formScores.length > 1
                  ? 8 + (index * 84) / (formScores.length - 1)
                  : 50;
              const y = 100 - ((item.score - 60) / 40) * 100;

              return (
                <circle
                  key={item.day}
                  cx={x}
                  cy={y}
                  r="1.5"
                  fill="#9bff35"
                  stroke="#ffffff"
                  strokeWidth="0.5"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>
          : <p className="vf-empty-state">Form analysis will appear when CV results are available.</p>}

          {formScores.length > 0 && <div className="form-x-axis">
            {formScores.map((item) => (
              <span key={item.day}>{item.day}</span>
            ))}
          </div>}
        </div>
      </div>
    </div>
  );
}

const subscribeToNothing = () => () => {};

function getTimeBasedGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 12) {
    return "Good Morning";
  }
  if (hour < 17) {
    return "Good Afternoon";
  }
  return "Good Evening";
}

function isFitnessGoalId(value: string): value is FitnessGoalId {
  return Object.prototype.hasOwnProperty.call(FITNESS_GOAL_LABELS, value);
}

export default function DashboardPage() {
  const { state, setFitnessGoal } = useVisionFitStore();
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const now = useAnalyticsNow();
  const summary = getDashboardSummary(state.workoutHistory, now);

  // Calculate greeting only on the client snapshot to avoid SSR hydration mismatch.
  const greeting = useSyncExternalStore(
    subscribeToNothing,
    getTimeBasedGreeting,
    () => "Good Morning"
  );

  const firstName = state.profile.fullName.trim().split(" ")[0] || "Athlete";
  const stats = [
    {
      label: "Workouts",
      value: String(summary.workoutsCount),
      icon: Dumbbell,
      color: "lime",
    },
    {
      label: "Total Reps",
      value: String(summary.totalReps),
      icon: Layers,
      color: "cyan",
    },
    {
      label: "Avg. Form",
      value:
        summary.avgFormScore === null ? "—" : `${summary.avgFormScore}%`,
      icon: ShieldCheck,
      color: "green",
    },
    {
      label: "Streak",
      value: `${summary.currentStreakDays} Days`,
      icon: Flame,
      color: "orange",
    },
  ];

  return (
    <AppShell
      activeNav="dashboard"
      oneScreenDesktop
      title={
        <>
          {greeting}, {firstName}! <span>👋</span>
        </>
      }
      subtitle="Stay consistent. Get fitter with AI."
    >
      <section className="dashboard-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              className={`dashboard-stat-card ${stat.color}`}
              key={stat.label}
            >
              <div className="stat-icon">
                <Icon />
              </div>

              <div className="stat-content">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-feature-grid">
        <article className="workout-banner">
          <div className="workout-banner-content">
            <h2>Start a Workout</h2>

            <p>
              AI-powered exercise tracking,
              <br />
              rep counting and form analysis.
            </p>

            <Link
              href="/exercise-selection"
              className="choose-exercise-button"
            >
              Choose Exercise <ChevronRight />
            </Link>
          </div>

          <div className="workout-banner-athlete" />
        </article>

        <div className="dashboard-side-cards">
          <article className="dashboard-info-card">
            <h3>Your Fitness Goal</h3>

            <div className="dashboard-info-row">
              <Target />
              <span>{FITNESS_GOAL_LABELS[state.profile.fitnessGoal]}</span>

              <button
                type="button"
                className="edit-goal-button"
                onClick={() => setIsEditingGoal(!isEditingGoal)}
              >
                <Pencil />
                Edit
              </button>
            </div>

            {isEditingGoal && (
              <div className="goal-editor">
                <select
                  value={state.profile.fitnessGoal}
                  onChange={(event) => {
                    if (isFitnessGoalId(event.target.value)) {
                      setFitnessGoal(event.target.value);
                    }
                  }}
                  aria-label="Select fitness goal"
                >
                  <option value="build-muscle">Muscle Gain</option>
                  <option value="lose-weight">Weight Loss</option>
                  <option value="maintain-health">General Fitness</option>
                  <option value="improve-fitness">Improve Endurance</option>
                </select>

                <button type="button" onClick={() => setIsEditingGoal(false)}>
                  Save Goal
                </button>
              </div>
            )}
          </article>

          <article className="dashboard-info-card">
            <h3>Exercise Library</h3>

            <Link
              href="/exercise-selection"
              className="dashboard-info-row suggestion-row"
            >
              <Dumbbell />
              <span>Browse available exercises</span>
              <ChevronRight className="suggestion-arrow" />
            </Link>
          </article>
        </div>
      </section>

      <section className="dashboard-analytics">
        <WeeklyActivityChart weeklyActivity={summary.weeklyActivity} />
        <FormScoreChart formScores={summary.formScores} />
      </section>

      <footer className="dashboard-footer">
        <span>
          Keep moving. Keep improving. Train smarter with VisionFit-AI.
        </span>
      </footer>
    </AppShell>
  );
}
