"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  Clock3,
  Dumbbell,
  Flame,
  Footprints,
  Sparkles,
  Target,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ExercisePosePreview } from "@/components/PoseVisuals";
import { EXERCISES, FITNESS_GOAL_LABELS } from "@/lib/mock-data";
import { useVisionFitStore } from "@/lib/visionfit-store";
import type { ExerciseCategory, ExerciseSlug } from "@/types/visionfit";

const CATEGORIES: {
  id: ExerciseCategory;
  label: string;
  icon: typeof Dumbbell | null;
}[] = [
  { id: "All", label: "All", icon: null },
  { id: "Upper Body", label: "Upper Body", icon: Dumbbell },
  { id: "Lower Body", label: "Lower Body", icon: Footprints },
  { id: "Core", label: "Core", icon: Activity },
  { id: "Full Body", label: "Full Body", icon: Sparkles },
];

export default function ExerciseSelectionPage() {
  const { state } = useVisionFitStore();
  const [selectedCategory, setSelectedCategory] =
    useState<ExerciseCategory>("All");
  const [selectedSlug, setSelectedSlug] = useState<ExerciseSlug>("push-up");

  const gridExercises = EXERCISES.filter((ex) => ex.selectableOnGrid);
  const filteredExercises =
    selectedCategory === "All"
      ? gridExercises
      : gridExercises.filter((ex) => ex.category === selectedCategory);

  const selectedExercise =
    filteredExercises.find((ex) => ex.slug === selectedSlug) ??
    filteredExercises[0] ??
    gridExercises[0];

  const recommendedExercise =
    gridExercises.find((ex) =>
      ex.recommendedForGoals.includes(state.profile.fitnessGoal)
    ) ?? gridExercises[0];

  return (
    <AppShell
      activeNav="workout"
      title="Choose a Workout"
      subtitle="Select an exercise to start AI tracking with real-time form analysis and rep counting."
      backHref="/dashboard"
      backLabel="Back to Dashboard"
    >
      <div className="vf-category-pills" role="tablist" aria-label="Exercise categories">
        {CATEGORIES.map((category) => {
          const Icon = category.icon;
          const isActive = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`vf-pill-button ${isActive ? "active" : ""}`}
              onClick={() => setSelectedCategory(category.id)}
            >
              {Icon && <Icon />}
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>

      <section className="vf-exercise-grid" aria-label="Available workouts">
        {filteredExercises.map((exercise) => {
          const isSelected = exercise.slug === selectedExercise.slug;
          return (
            <article
              key={exercise.slug}
              className={`vf-exercise-card ${isSelected ? "selected" : ""}`}
              onClick={() => setSelectedSlug(exercise.slug)}
            >
              {isSelected && (
                <span className="vf-selected-check" aria-label="Selected">
                  <Check />
                </span>
              )}

              <div className="vf-exercise-preview">
                <ExercisePosePreview slug={exercise.slug} />
              </div>

              <div className="vf-exercise-body">
                <div className="vf-exercise-title-row">
                  <div className="vf-exercise-name-wrap">
                    <Dumbbell className="vf-inline-lime" />
                    <h2>{exercise.name}</h2>
                  </div>
                  <span className="vf-category-badge">{exercise.category}</span>
                </div>

                <p>{exercise.description}</p>

                <Link
                  href={`/workout?exercise=${exercise.slug}`}
                  className={`vf-start-tracking-btn ${
                    isSelected ? "primary" : ""
                  }`}
                >
                  <span>Start Tracking</span>
                  <ArrowRight />
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      <section className="vf-workout-meta-bar" aria-label="Recommended workout info">
        <div className="vf-meta-item">
          <div className="vf-meta-icon">
            <Target />
          </div>
          <div>
            <span>Your Fitness Goal</span>
            <strong className="vf-lime-text">
              {FITNESS_GOAL_LABELS[state.profile.fitnessGoal]}
            </strong>
          </div>
        </div>

        <div className="vf-meta-item">
          <div className="vf-meta-icon">
            <BarChart3 />
          </div>
          <div>
            <span>Matches Your Goal</span>
            <strong className="vf-lime-text">{recommendedExercise.name}</strong>
          </div>
        </div>

        <div className="vf-meta-item">
          <div className="vf-meta-icon">
            <Clock3 />
          </div>
          <div>
            <span>Estimated Duration</span>
            <strong className="vf-lime-text">
              {selectedExercise.estimatedDurationLabel}
            </strong>
          </div>
        </div>

        <div className="vf-meta-item">
          <div className="vf-meta-icon">
            <Flame />
          </div>
          <div>
            <span>Estimated Calories</span>
            <strong className="vf-lime-text">
              {selectedExercise.estimatedCaloriesLabel}
            </strong>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
