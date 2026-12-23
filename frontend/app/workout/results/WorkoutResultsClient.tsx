"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Flame,
  Home,
  Lightbulb,
  Play,
  RefreshCw,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DonutRing, RepBarChart } from "@/components/Charts";
import { ExerciseGlyph, ExercisePosePreview } from "@/components/PoseVisuals";
import { EXERCISES } from "@/lib/mock-data";
import {
  formatDurationClock,
  useVisionFitStore,
} from "@/lib/visionfit-store";

export function WorkoutResultsClient() {
  const searchParams = useSearchParams();
  const { state } = useVisionFitStore();

  const recordId = searchParams.get("id");
  const requestedSlug = searchParams.get("exercise") ?? "push-up";

  const matchedRecord = recordId
    ? state.workoutHistory.find((item) => item.id === recordId)
    : undefined;

  const exercise =
    EXERCISES.find(
      (item) => item.slug === (matchedRecord?.exerciseSlug ?? requestedSlug)
    ) ?? EXERCISES[0];

  if (!matchedRecord) {
    return (
      <AppShell
        activeNav="workout"
        pageClassName="vf-route-results"
        title="Workout Results"
        subtitle="No saved result is available for this workout."
        backHref="/exercise-selection"
        backLabel="Back to Choose a Workout"
      >
        <section className="vf-panel-card vf-empty-state">
          <p>
            This session may have been removed or is not available in this
            browser. Start a workout to create a session record.
          </p>
          <Link href="/exercise-selection" className="vf-action-primary">
            Choose an Exercise
          </Link>
        </section>
      </AppShell>
    );
  }

  const reportRecord = matchedRecord;
  const totalReps = reportRecord.totalReps;
  const avgFormScore = reportRecord.avgFormScore;
  const durationSeconds = reportRecord.durationSeconds;
  const estCalories = reportRecord.estCalories;
  const goodReps = reportRecord.goodReps;
  const needsImprovementReps = reportRecord.needsImprovementReps;
  const goodPercent = Math.round(
    ((goodReps ?? 0) /
      Math.max(1, (goodReps ?? 0) + (needsImprovementReps ?? 0))) *
      100
  );
  const needsPercent = 100 - goodPercent;
  const repScores = reportRecord.repScores;
  const breakdown = reportRecord.formBreakdown;
  const insights = reportRecord.insights;

  function handleDownloadReport() {
    void import("@/lib/workout-report-pdf")
      .then(({ downloadWorkoutReportPdf }) =>
        downloadWorkoutReportPdf(reportRecord, state.profile.fullName)
      )
      .catch((error: unknown) => {
        console.error("Failed to generate workout PDF report.", error);
        window.alert("The PDF report could not be generated. Please try again.");
      });
  }

  return (
    <AppShell
      activeNav="workout"
      pageClassName="vf-route-results"
      title="Workout Results"
      subtitle="Here's how you performed in this session."
      backHref="/exercise-selection"
      backLabel="Back to Choose a Workout"
    >
      <section className="vf-celebration-banner">
        <div className="vf-celebration-left">
          <div className="vf-trophy-badge" aria-hidden="true">
            <Trophy />
          </div>
          <div>
            <h2>Great Workout! 🎉</h2>
            <p>You completed your {exercise.name} session.</p>
          </div>
        </div>

        <button
          type="button"
          className="vf-outline-action-btn"
          onClick={handleDownloadReport}
        >
          <span>Download PDF Report</span>
          <Download />
        </button>
      </section>

      <section className="vf-results-kpi-grid">
        <article className="vf-results-kpi-card">
          <span className="vf-kpi-icon-lime">
            <ExerciseGlyph slug={exercise.slug} />
          </span>
          <span className="vf-kpi-label">Exercise</span>
          <strong>{exercise.name}</strong>
        </article>

        <article className="vf-results-kpi-card">
          <RefreshCw className="vf-kpi-lime-icon" />
          <span className="vf-kpi-label">
            {matchedRecord.isDurationBased ? "Hold Time" : "Total Reps"}
          </span>
          <strong>
            {matchedRecord.isDurationBased
              ? formatDurationClock(durationSeconds)
              : totalReps}
          </strong>
        </article>

        <article className="vf-results-kpi-card">
          <Award className="vf-kpi-lime-icon" />
          <span className="vf-kpi-label">Average Form Score</span>
          <strong className="vf-lime-text">
            {avgFormScore === null ? "—" : `${avgFormScore}%`}
          </strong>
        </article>

        <article className="vf-results-kpi-card">
          <Clock3 className="vf-kpi-lime-icon" />
          <span className="vf-kpi-label">Duration</span>
          <strong>{formatDurationClock(durationSeconds)}</strong>
        </article>

        <article className="vf-results-kpi-card">
          <Flame className="vf-kpi-amber-icon" />
          <span className="vf-kpi-label">Estimated Calories</span>
          <strong>{estCalories === null ? "—" : `≈ ${estCalories} kcal`}</strong>
        </article>
      </section>

      <section className="vf-results-mid-grid">
        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Activity />
            <h3>Form Analysis</h3>
          </div>

          <div className="vf-form-analysis-body">
            {avgFormScore === null || !breakdown ? (
              <div className="vf-empty-state">
                Form analysis is unavailable until CV results are connected.
              </div>
            ) : (
              <>
                <DonutRing
                  percentage={avgFormScore}
                  primaryLabel={`${avgFormScore}%`}
                  secondaryLabel="Form Score"
                  size={106}
                  strokeWidth={12}
                />
                <ul className="vf-breakdown-list">
              <li>
                <span className="vf-breakdown-label">
                  <CheckCircle2 className="good" /> Body alignment
                </span>
                <strong>{breakdown.bodyAlignment}%</strong>
              </li>
              <li>
                <span className="vf-breakdown-label">
                  <CheckCircle2 className="good" /> Range of motion
                </span>
                <strong>{breakdown.rangeOfMotion}%</strong>
              </li>
              <li>
                <span className="vf-breakdown-label">
                  <CheckCircle2 className="good" /> Movement control
                </span>
                <strong>{breakdown.movementControl}%</strong>
              </li>
              <li>
                <span className="vf-breakdown-label">
                  <AlertCircle className="warning" /> Core engagement
                </span>
                <strong className="vf-warning-text">
                  {breakdown.coreEngagement}%
                </strong>
              </li>
                </ul>
              </>
            )}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <TrendingUp />
            <h3>
              Rep Consistency{" "}
              <span className="vf-muted-inline">(Form Score per Rep)</span>
            </h3>
          </div>

          {repScores.length > 0 ? (
            <RepBarChart scores={repScores} />
          ) : (
            <div className="vf-empty-state">
              Per-repetition scores will appear when CV results are available.
            </div>
          )}
        </article>
      </section>

      <section className="vf-results-bottom-grid">
        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Activity />
            <h3>Repetition Breakdown</h3>
          </div>

          <div className="vf-rep-breakdown-body">
            {goodReps === null || needsImprovementReps === null ? (
              <div className="vf-empty-state">
                Rep quality results are unavailable until CV analysis is
                connected.
              </div>
            ) : (
              <>
                <DonutRing
                  percentage={goodPercent}
                  primaryLabel={String(totalReps)}
                  secondaryLabel="Reps"
                  size={94}
                  strokeWidth={11}
                  trackColor="#f5b84b"
                />
                <ul className="vf-legend-list">
              <li>
                <span className="vf-dot lime" />
                <span>Good Reps ({goodReps})</span>
                <strong>{goodPercent}%</strong>
              </li>
              <li>
                <span className="vf-dot amber" />
                <span>Needs Improvement ({needsImprovementReps})</span>
                <strong>{needsPercent}%</strong>
              </li>
                </ul>
              </>
            )}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Lightbulb />
            <h3>Key Insights</h3>
          </div>

          {insights.length > 0 ? (
            <ul className="vf-insights-list">
              {insights.map((insight) => (
                <li key={insight.id}>
                  {insight.status === "good" ? (
                    <CheckCircle2 className="good" />
                  ) : (
                    <AlertCircle className="warning" />
                  )}
                  <span>{insight.message}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="vf-empty-state">
              AI insights will appear when analysis is available.
            </div>
          )}
        </article>

        <article className="vf-panel-card">
          <div className="vf-panel-heading">
            <Activity />
            <h3>
              Rep Visualisation <span className="vf-muted-inline">(Example)</span>
            </h3>
          </div>

          <div className="vf-vis-compare">
            <div className="vf-vis-item">
              <ExercisePosePreview slug={exercise.slug} variant="good" />
              <span className="vf-vis-badge good">
                <Check /> Good Form Example
              </span>
            </div>

            <div className="vf-vis-item">
              <ExercisePosePreview slug={exercise.slug} variant="issue" />
              <span className="vf-vis-badge issue">
                <X /> Form Issue Example
              </span>
            </div>
          </div>
        </article>
      </section>

      <section className="vf-results-actions">
        <Link href="/dashboard" className="vf-action-secondary">
          <Home />
          <span>Back to Dashboard</span>
        </Link>

        <Link
          href={`/workout?exercise=${exercise.slug}`}
          className="vf-action-secondary"
        >
          <RefreshCw />
          <span>Do Another Set</span>
        </Link>

        <Link href="/exercise-selection" className="vf-action-primary">
          <Play />
          <span>Choose Another Exercise</span>
        </Link>
      </section>
    </AppShell>
  );
}
