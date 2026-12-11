
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  Home,
  Layers,
  LogOut,
  Pencil,
  ShieldCheck,
  Target,
  TrendingUp,
  UserRound,
} from "lucide-react";

const user = {
  name: "Athlete",
  profilePhoto: "",
};

const weeklyActivity = [
  { day: "Mon", workouts: 1 },
  { day: "Tue", workouts: 2 },
  { day: "Wed", workouts: 2 },
  { day: "Thu", workouts: 3 },
  { day: "Fri", workouts: 2 },
  { day: "Sat", workouts: 3 },
  { day: "Sun", workouts: 4 },
];

const formScores = [
  { day: "Mon", score: 71 },
  { day: "Tue", score: 77 },
  { day: "Wed", score: 82 },
  { day: "Thu", score: 86 },
  { day: "Fri", score: 84 },
  { day: "Sat", score: 90 },
  { day: "Sun", score: 92 },
];

const stats = [
  { label: "Workouts", value: "12", icon: Dumbbell, color: "lime" },
  { label: "Total Reps", value: "480", icon: Layers, color: "cyan" },
  { label: "Avg. Form", value: "92%", icon: ShieldCheck, color: "green" },
  { label: "Streak", value: "5 Days", icon: Flame, color: "orange" },
];

function WeeklyActivityChart() {
  return (
    <div className="dashboard-chart">
      <div className="chart-heading">
        <ChartNoAxesColumnIncreasing />
        <h3>Weekly Activity</h3>
      </div>

      <div className="activity-chart">
        <div className="activity-y-axis">
          {[4, 3, 2, 1, 0].map((value) => (
            <span key={value}>{value}</span>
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
                  style={{ height: `${(item.workouts / 4) * 100}%` }}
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

function FormScoreChart() {
  const points = formScores
    .map((item, index) => {
      const x = 8 + index * 14;
      const y = 100 - ((item.score - 60) / 40) * 100;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="dashboard-chart">
      <div className="chart-heading">
        <TrendingUp />
        <h3>Form Score Trend</h3>
        <span className="chart-current-score">92%</span>
      </div>

      <div className="form-chart">
        <div className="form-y-axis">
          {[100, 90, 80, 70, 60].map((value) => (
            <span key={value}>{value}%</span>
          ))}
        </div>

        <div className="form-plot">
          {[0, 1, 2, 3, 4].map((value) => (
            <div
              className="form-grid-line"
              style={{ top: `${value * 25}%` }}
              key={value}
            />
          ))}

          <svg
            className="form-svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label="Weekly form score trend from 71 to 92 percent"
          >
            <defs>
              <linearGradient
                id="formAreaGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#8df500" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#8df500" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <polygon
              points={`8,100 ${points} 92,100`}
              fill="url(#formAreaGradient)"
            />

            <polyline
              points={points}
              fill="none"
              stroke="#a5f51d"
              strokeWidth="1.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />

            {formScores.map((item, index) => {
              const x = 8 + index * 14;
              const y = 100 - ((item.score - 60) / 40) * 100;

              return (
                <circle
                  key={item.day}
                  cx={x}
                  cy={y}
                  r="1.5"
                  fill="#a5f51d"
                  stroke="#ffffff"
                  strokeWidth="0.5"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>

          <div className="form-x-axis">
            {formScores.map((item) => (
              <span key={item.day}>{item.day}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [fitnessGoal, setFitnessGoal] = useState("Muscle Gain");
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const firstName = user.name.trim().split(" ")[0] || "Athlete";
  const greeting = "Welcome back";

  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/dashboard" className="dashboard-brand">
          <img
            src="/assets/visionfit-logo.png"
            alt="VisionFit-AI"
            className="dashboard-logo"
          />
        </Link>

        <nav className="dashboard-navigation">
          <Link href="/dashboard" className="dashboard-nav-link active">
            <Home />
            <span>Dashboard</span>
          </Link>

          <Link href="/exercise-selection" className="dashboard-nav-link">
            <Dumbbell />
            <span>Workout</span>
          </Link>

          <Link href="/progress" className="dashboard-nav-link">
            <ChartNoAxesColumnIncreasing />
            <span>Progress</span>
          </Link>

          <Link href="/history" className="dashboard-nav-link">
            <Clock3 />
            <span>History</span>
          </Link>
        </nav>

        <Link href="/login" className="dashboard-logout">
          <LogOut />
          <span>Logout</span>
        </Link>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-welcome">
            <h1>
              {greeting}, {firstName}! <span>👋</span>
            </h1>
            <p>Stay consistent. Get fitter with AI.</p>
          </div>

          <div className="dashboard-header-actions">
            <div className="notification-wrapper">
              <button
                className="notification-button"
                aria-label="Notifications"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell />
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <strong>Notifications</strong>
                  <p>You&apos;re all caught up!</p>
                </div>
              )}
            </div>

            <button
              className="dashboard-avatar"
              aria-label="User profile"
              title="User profile"
            >
              {user.profilePhoto ? (
                <img src={user.profilePhoto} alt="User profile" />
              ) : (
                <UserRound />
              )}
            </button>
          </div>
        </header>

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
                <span>{fitnessGoal}</span>

                <button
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
                    value={fitnessGoal}
                    onChange={(event) => setFitnessGoal(event.target.value)}
                    aria-label="Select fitness goal"
                  >
                    <option>Muscle Gain</option>
                    <option>Weight Loss</option>
                    <option>General Fitness</option>
                    <option>Improve Endurance</option>
                  </select>

                  <button onClick={() => setIsEditingGoal(false)}>
                    Save Goal
                  </button>
                </div>
              )}
            </article>

            <article className="dashboard-info-card">
              <h3>Today&apos;s Suggestion</h3>

              <Link
                href="/exercise-selection"
                className="dashboard-info-row suggestion-row"
              >
                <Dumbbell />
                <span>Upper Body Workout</span>
                <ChevronRight className="suggestion-arrow" />
              </Link>
            </article>
          </div>
        </section>

        <section className="dashboard-analytics">
          <WeeklyActivityChart />
          <FormScoreChart />
        </section>

        <footer className="dashboard-footer">
          <span>
            Keep moving. Keep improving. Train smarter with VisionFit-AI.
          </span>
        </footer>
      </section>
    </main>
  );
}
