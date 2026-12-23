"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Dumbbell,
  Flame,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DonutRing, RepBarChart } from "@/components/Charts";
import { ExerciseGlyph } from "@/components/PoseVisuals";
import {
  formatDurationClock,
  useVisionFitStore,
} from "@/lib/visionfit-store";
import { useAnalyticsNow } from "@/lib/use-analytics-now";

type SortMode = "newest" | "oldest" | "highest-score";

const ITEMS_PER_PAGE = 5;

export default function HistoryPage() {
  const { state, deleteWorkoutRecord } = useVisionFitStore();
  const now = useAnalyticsNow();

  const [exerciseFilter, setExerciseFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<"all" | "last-7-days">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const uniqueExercises = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of state.workoutHistory) {
      map.set(item.exerciseSlug, item.exerciseName);
    }
    return Array.from(map.entries());
  }, [state.workoutHistory]);

  const filteredWorkouts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cutoff = new Date(now);
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - 6);

    const list = state.workoutHistory.filter((item) => {
      const performedAt = new Date(item.performedAt);
      if (!Number.isFinite(performedAt.getTime())) {
        return false;
      }
      if (exerciseFilter !== "all" && item.exerciseSlug !== exerciseFilter) {
        return false;
      }
      if (dateFilter === "last-7-days" && performedAt < cutoff) {
        return false;
      }
      if (query) {
        const haystack = `${item.exerciseName} ${item.displayDate} ${item.category}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      if (sortMode === "highest-score") {
        return (b.avgFormScore ?? -1) - (a.avgFormScore ?? -1);
      }
      const timeA = new Date(a.performedAt).getTime();
      const timeB = new Date(b.performedAt).getTime();
      return sortMode === "oldest" ? timeA - timeB : timeB - timeA;
    });

    return sorted;
  }, [state.workoutHistory, exerciseFilter, dateFilter, searchQuery, sortMode, now]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredWorkouts.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(page, totalPages);
  const pagedWorkouts = filteredWorkouts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const selectedWorkout =
    filteredWorkouts.find((item) => item.id === selectedId) ??
    pagedWorkouts[0] ??
    filteredWorkouts[0] ??
    null;

  const correctPercent = selectedWorkout
    ? Math.round(
        ((selectedWorkout.goodReps ?? 0) /
          Math.max(
            1,
            (selectedWorkout.goodReps ?? 0) +
              (selectedWorkout.needsImprovementReps ?? 0)
          )) *
          100
      )
    : 0;
  const incorrectPercent = 100 - correctPercent;

  function handleDownloadWorkoutReport() {
    if (!selectedWorkout) return;
    void import("@/lib/workout-report-pdf")
      .then(({ downloadWorkoutReportPdf }) =>
        downloadWorkoutReportPdf(selectedWorkout, state.profile.fullName)
      )
      .catch((error: unknown) => {
        console.error("Failed to generate workout PDF report.", error);
        window.alert("The PDF report could not be generated. Please try again.");
      });
  }

  function handleDeleteSelected() {
    if (!selectedWorkout) return;
    deleteWorkoutRecord(selectedWorkout.id);
    setSelectedId(null);
  }

  return (
    <AppShell
      activeNav="history"
      title="Workout History"
      subtitle="View and manage your past workouts, performance and reports."
      titleIcon={<Clock3 />}
    >
      <div className="vf-history-filters">
        <select
          aria-label="Filter by exercise"
          className="vf-select-control"
          value={exerciseFilter}
          onChange={(e) => {
            setExerciseFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Exercises</option>
          {uniqueExercises.map(([slug, label]) => (
            <option key={slug} value={slug}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by date range"
          className="vf-select-control"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(
              e.target.value === "last-7-days" ? "last-7-days" : "all"
            );
            setPage(1);
          }}
        >
          <option value="all">All Dates</option>
          <option value="last-7-days">Last 7 Days</option>
        </select>

        <div className="vf-search-control">
          <Search />
          <input
            type="search"
            placeholder="Search by exercise or date..."
            aria-label="Search workouts"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="vf-history-grid">
        <section className="vf-panel-card vf-history-list-panel">
          <div className="vf-history-list-header">
            <h2>Past Workouts ({filteredWorkouts.length})</h2>
            <label className="vf-sort-wrap">
              <span>Sort:</span>
              <select
                aria-label="Sort workouts"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest-score">Highest Score</option>
              </select>
            </label>
          </div>

          {pagedWorkouts.length === 0 ? (
            <div className="vf-empty-state">
              <p>No workouts match your current filters.</p>
            </div>
          ) : (
            <div className="vf-history-items">
              {pagedWorkouts.map((item) => {
                const isActive = selectedWorkout?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`vf-history-item ${isActive ? "active" : ""}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <div className="vf-history-item-left">
                      <span className="vf-history-icon">
                        <ExerciseGlyph slug={item.exerciseSlug} />
                      </span>
                      <div>
                        <strong>{item.exerciseName}</strong>
                        <span>
                          {item.displayDate} · {item.displayTime}
                        </span>
                      </div>
                    </div>

                    <div className="vf-history-item-mid">
                      <strong>
                        {item.isDurationBased
                          ? `${formatDurationClock(item.durationSeconds)} min`
                          : `${item.totalReps} reps`}
                      </strong>
                    </div>

                    <div className="vf-history-item-right">
                      <div>
                        <strong className="vf-lime-text">
                          {item.avgFormScore === null
                            ? "—"
                            : `${item.avgFormScore}%`}
                        </strong>
                        <span>Form Score</span>
                      </div>
                      <ChevronRight />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="vf-pagination">
            <button
              type="button"
              className="vf-page-btn"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft /> Prev
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (num) => (
                <button
                  key={num}
                  type="button"
                  className={`vf-page-num ${num === safePage ? "active" : ""}`}
                  onClick={() => setPage(num)}
                >
                  {num}
                </button>
              )
            )}

            <button
              type="button"
              className="vf-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight />
            </button>
          </div>
        </section>

        <section className="vf-panel-card vf-history-detail-panel">
          {selectedWorkout ? (
            <>
              <div className="vf-detail-header">
                <div className="vf-detail-title-wrap">
                  <span className="vf-history-icon lg">
                    <ExerciseGlyph slug={selectedWorkout.exerciseSlug} />
                  </span>
                  <div>
                    <h2>{selectedWorkout.exerciseName}</h2>
                    <span>
                      {selectedWorkout.displayDate} ·{" "}
                      {selectedWorkout.displayTime}
                    </span>
                  </div>
                </div>

                <div className="vf-detail-actions">
                  <button
                    type="button"
                    className="vf-outline-action-btn"
                    onClick={handleDownloadWorkoutReport}
                  >
                    <Download />
                    <span>Download PDF Report</span>
                  </button>

                  <button
                    type="button"
                    className="vf-danger-outline-btn"
                    onClick={handleDeleteSelected}
                  >
                    <Trash2 />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="vf-detail-section-label">
                <Calendar />
                <h3>Workout Summary</h3>
              </div>

              <div className="vf-summary-mini-grid">
                <div className="vf-summary-mini-card">
                  <Dumbbell className="vf-kpi-lime-icon" />
                  <div>
                    <strong>{selectedWorkout.totalReps}</strong>
                    <span>Total Reps</span>
                  </div>
                </div>

                <div className="vf-summary-mini-card">
                  <Award className="vf-kpi-lime-icon" />
                  <div>
                    <strong className="vf-lime-text">
                      {selectedWorkout.avgFormScore === null
                        ? "—"
                        : `${selectedWorkout.avgFormScore}%`}
                    </strong>
                    <span>Avg. Form Score</span>
                  </div>
                </div>

                <div className="vf-summary-mini-card">
                  <Flame className="vf-kpi-amber-icon" />
                  <div>
                    <strong>
                      {selectedWorkout.estCalories === null
                        ? "—"
                        : `≈ ${selectedWorkout.estCalories} kcal`}
                    </strong>
                    <span>Est. Calories</span>
                  </div>
                </div>

                <div className="vf-summary-mini-card">
                  <Clock3 className="vf-kpi-lime-icon" />
                  <div>
                    <strong>
                      {formatDurationClock(selectedWorkout.durationSeconds)} min
                    </strong>
                    <span>Duration</span>
                  </div>
                </div>
              </div>

              <div className="vf-history-charts-grid">
                <div className="vf-subpanel-card">
                  <div className="vf-panel-heading">
                    <BarChart3 />
                    <h4>Repetition Analysis</h4>
                  </div>

                  <div className="vf-rep-breakdown-body">
                    {selectedWorkout.goodReps === null ||
                    selectedWorkout.needsImprovementReps === null ? (
                      <div className="vf-empty-state">
                        Rep quality is unavailable until CV analysis is
                        connected.
                      </div>
                    ) : (
                      <>
                        <DonutRing
                          percentage={correctPercent}
                          primaryLabel={String(selectedWorkout.totalReps)}
                          secondaryLabel="Reps"
                          size={96}
                          strokeWidth={12}
                        />
                        <ul className="vf-legend-list">
                      <li>
                        <span className="vf-dot lime" />
                        <span>
                          {selectedWorkout.goodReps} Correct ({correctPercent}%)
                        </span>
                      </li>
                      <li>
                        <span className="vf-dot gray" />
                        <span>
                          {selectedWorkout.needsImprovementReps} Incorrect (
                          {incorrectPercent}%)
                        </span>
                      </li>
                        </ul>
                      </>
                    )}
                  </div>
                </div>

                <div className="vf-subpanel-card">
                  <div className="vf-panel-heading">
                    <TrendingUp />
                    <h4>Form Score per Repetition</h4>
                  </div>

                  {selectedWorkout.repScores.length > 0 ? (
                    <RepBarChart scores={selectedWorkout.repScores} />
                  ) : (
                    <div className="vf-empty-state">
                      Rep scores are unavailable until CV analysis is
                      connected.
                    </div>
                  )}
                </div>
              </div>

              <div className="vf-ai-insights-box">
                <div className="vf-ai-insights-title">
                  <Sparkles />
                  <h3>AI Insights</h3>
                </div>

                {selectedWorkout.insights.length > 0 ? (
                  <ul className="vf-insights-list">
                    {selectedWorkout.insights.map((insight) => (
                      <li key={insight.id}>
                        <CheckCircle2 className="good" />
                        <span>{insight.message}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="vf-empty-state">
                    AI insights will appear when analysis is available.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="vf-empty-state">
              <p>Select a workout session to view its detailed breakdown.</p>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
