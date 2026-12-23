"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Activity,
  BarChart3,
  Calendar,
  CalendarDays,
  Check,
  Dumbbell,
  Flame,
  Gauge,
  HeartPulse,
  Info,
  Mail,
  Pencil,
  Percent,
  Ruler,
  Save,
  SlidersHorizontal,
  Sparkles,
  Target,
  UserRound,
  Weight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FITNESS_GOAL_CARDS } from "@/lib/mock-data";
import {
  calculateAgeFromDob,
  calculateBmi,
  formatHeight,
  formatWeight,
  getLocalDateInputValue,
  getBmiCategory,
  useVisionFitStore,
} from "@/lib/visionfit-store";
import { useAnalyticsNow } from "@/lib/use-analytics-now";
import type { FitnessGoalId, UserProfile } from "@/types/visionfit";

const GOAL_ICONS: Record<FitnessGoalId, typeof Dumbbell> = {
  "build-muscle": Dumbbell,
  "lose-weight": Flame,
  "improve-fitness": HeartPulse,
  "maintain-health": Sparkles,
};

function formatDobDisplay(dob: string, now: Date): string {
  const [year, month, day] = dob.split("-").map(Number);
  if (!year || !month || !day) {
    return dob;
  }
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return dob;
  }
  const formatted = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
  const age = calculateAgeFromDob(dob, now);
  return age !== null ? `${formatted} (${age} years)` : formatted;
}

export default function ProfilePage() {
  const { state, updateProfile, setFitnessGoal } = useVisionFitStore();
  const now = useAnalyticsNow();
  const { profile, settings } = state;

  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [editingGoals, setEditingGoals] = useState(false);
  const [editingPrefs, setEditingPrefs] = useState(false);
  const [validationError, setValidationError] = useState("");

  const [draftPersonal, setDraftPersonal] = useState({
    fullName: profile.fullName,
    email: profile.email,
    gender: profile.gender,
    dateOfBirth: profile.dateOfBirth,
  });

  const [draftMetrics, setDraftMetrics] = useState({
    heightCm: String(profile.bodyMetrics.heightCm),
    weightKg: String(profile.bodyMetrics.weightKg),
    bodyFatPercent: String(profile.bodyMetrics.bodyFatPercent),
  });

  const bmi = calculateBmi(
    profile.bodyMetrics.heightCm,
    profile.bodyMetrics.weightKg
  );
  const bmiCategory = getBmiCategory(bmi);

  function togglePersonalEdit() {
    if (editingPersonal) {
      const fullName = draftPersonal.fullName.trim();
      const email = draftPersonal.email.trim();
      if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setValidationError("Enter a name and a valid email address.");
        return;
      }
      const age = draftPersonal.dateOfBirth
        ? calculateAgeFromDob(draftPersonal.dateOfBirth, now)
        : null;
      if (draftPersonal.dateOfBirth && (age === null || age < 13)) {
        setValidationError("Enter a valid date of birth that is not in the future.");
        return;
      }
      updateProfile((prev) => ({
        ...prev,
        fullName,
        email,
        gender: draftPersonal.gender,
        dateOfBirth: draftPersonal.dateOfBirth || prev.dateOfBirth,
      }));
      setEditingPersonal(false);
      setValidationError("");
    } else {
      setDraftPersonal({
        fullName: profile.fullName,
        email: profile.email,
        gender: profile.gender,
        dateOfBirth: profile.dateOfBirth,
      });
      setEditingPersonal(true);
      setValidationError("");
    }
  }

  function toggleMetricsEdit() {
    if (editingMetrics) {
      const h = Number(draftMetrics.heightCm);
      const w = Number(draftMetrics.weightKg);
      const bf = Number(draftMetrics.bodyFatPercent);
      if (
        !Number.isFinite(h) ||
        h < 50 ||
        h > 250 ||
        !Number.isFinite(w) ||
        w < 20 ||
        w > 350 ||
        !Number.isFinite(bf) ||
        bf < 3 ||
        bf > 60
      ) {
        setValidationError(
          "Enter a height of 50–250 cm, weight of 20–350 kg, and body fat of 3–60%."
        );
        return;
      }
      updateProfile((prev) => ({
        ...prev,
        bodyMetrics: {
          heightCm: h,
          weightKg: w,
          bodyFatPercent: bf,
        },
      }));
      setEditingMetrics(false);
      setValidationError("");
    } else {
      setDraftMetrics({
        heightCm: String(profile.bodyMetrics.heightCm),
        weightKg: String(profile.bodyMetrics.weightKg),
        bodyFatPercent: String(profile.bodyMetrics.bodyFatPercent),
      });
      setEditingMetrics(true);
      setValidationError("");
    }
  }

  return (
    <AppShell
      activeNav="profile"
      title="Profile"
      subtitle="Manage your personal details, body metrics and fitness goals."
      titleIcon={<UserRound />}
    >
      <section className="vf-profile-hero">
        <div className="vf-profile-hero-left">
          <div className="vf-profile-avatar-lg">
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={profile.fullName}
                width={84}
                height={84}
                unoptimized
              />
            ) : (
              <UserRound />
            )}
          </div>

          <div className="vf-profile-hero-info">
            <h2>{profile.fullName}</h2>
            <p>
              <Mail />
              <span>{profile.email}</span>
            </p>
            <p>
              <Calendar />
              <span>Joined: {profile.joinedDate}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          className="vf-outline-action-btn"
          onClick={togglePersonalEdit}
        >
          {editingPersonal ? <Save /> : <Pencil />}
          <span>{editingPersonal ? "Save Profile" : "Edit Profile"}</span>
        </button>
      </section>
      {validationError && (
        <p className="vf-modal-error" role="alert">
          {validationError}
        </p>
      )}

      <section className="vf-profile-grid">
        <article className="vf-panel-card">
          <div className="vf-card-top-row">
            <div className="vf-panel-heading">
              <UserRound />
              <h3>Personal Information</h3>
            </div>

            <button
              type="button"
              className="vf-mini-edit-btn"
              onClick={togglePersonalEdit}
            >
              {editingPersonal ? <Save /> : <Pencil />}
              <span>{editingPersonal ? "Save" : "Edit"}</span>
            </button>
          </div>

          <div className="vf-info-table">
            <div className="vf-info-table-row">
              <span className="vf-info-key">
                <UserRound /> Full Name
              </span>
              {editingPersonal ? (
                <input
                  type="text"
                  className="vf-inline-input"
                  value={draftPersonal.fullName}
                  onChange={(e) =>
                    setDraftPersonal((p) => ({ ...p, fullName: e.target.value }))
                  }
                />
              ) : (
                <strong>{profile.fullName}</strong>
              )}
            </div>

            <div className="vf-info-table-row">
              <span className="vf-info-key">
                <Mail /> Email
              </span>
              {editingPersonal ? (
                <input
                  type="email"
                  className="vf-inline-input"
                  value={draftPersonal.email}
                  onChange={(e) =>
                    setDraftPersonal((p) => ({ ...p, email: e.target.value }))
                  }
                />
              ) : (
                <strong>{profile.email}</strong>
              )}
            </div>

            <div className="vf-info-table-row">
              <span className="vf-info-key">
                <Activity /> Gender
              </span>
              {editingPersonal ? (
                <select
                  className="vf-inline-input"
                  value={draftPersonal.gender}
                  onChange={(e) =>
                    setDraftPersonal((p) => ({
                      ...p,
                      gender: e.target.value as UserProfile["gender"],
                    }))
                  }
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              ) : (
                <strong>{profile.gender}</strong>
              )}
            </div>

            <div className="vf-info-table-row">
              <span className="vf-info-key">
                <CalendarDays /> Date of Birth
              </span>
              {editingPersonal ? (
                <input
                  type="date"
                  max={getLocalDateInputValue(now)}
                  className="vf-inline-input"
                  value={draftPersonal.dateOfBirth}
                  onChange={(e) =>
                    setDraftPersonal((p) => ({
                      ...p,
                      dateOfBirth: e.target.value,
                    }))
                  }
                />
              ) : (
                <strong>                {formatDobDisplay(profile.dateOfBirth, now)}</strong>
              )}
            </div>
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-card-top-row">
            <div className="vf-panel-heading">
              <BarChart3 />
              <h3>Body Metrics</h3>
            </div>

            <button
              type="button"
              className="vf-mini-edit-btn"
              onClick={toggleMetricsEdit}
            >
              {editingMetrics ? <Save /> : <Pencil />}
              <span>{editingMetrics ? "Save" : "Edit"}</span>
            </button>
          </div>

          <div className="vf-metrics-four-grid">
            <div className="vf-metric-tile">
              <span className="vf-metric-badge">
                <Ruler />
              </span>
              {editingMetrics ? (
                <input
                  type="number"
                  className="vf-metric-input"
                  aria-label="Height in centimeters"
                  value={draftMetrics.heightCm}
                  onChange={(e) =>
                    setDraftMetrics((m) => ({ ...m, heightCm: e.target.value }))
                  }
                />
              ) : (
                <strong>
                  {formatHeight(
                    profile.bodyMetrics.heightCm,
                    settings.measurementUnit
                  )}
                </strong>
              )}
              <span>Height {editingMetrics ? "(cm)" : ""}</span>
            </div>

            <div className="vf-metric-tile">
              <span className="vf-metric-badge">
                <Weight />
              </span>
              {editingMetrics ? (
                <input
                  type="number"
                  className="vf-metric-input"
                  aria-label="Weight in kilograms"
                  value={draftMetrics.weightKg}
                  onChange={(e) =>
                    setDraftMetrics((m) => ({ ...m, weightKg: e.target.value }))
                  }
                />
              ) : (
                <strong>
                  {formatWeight(
                    profile.bodyMetrics.weightKg,
                    settings.measurementUnit
                  )}
                </strong>
              )}
              <span>Weight {editingMetrics ? "(kg)" : ""}</span>
            </div>

            <div className="vf-metric-tile">
              <span className="vf-metric-badge">
                <Gauge />
              </span>
              <strong>{bmi.toFixed(1)}</strong>
              <span className="vf-bmi-label">
                BMI <Info aria-hidden="true" />
              </span>
            </div>

            <div className="vf-metric-tile">
              <span className="vf-metric-badge">
                <Percent />
              </span>
              {editingMetrics ? (
                <input
                  type="number"
                  className="vf-metric-input"
                  aria-label="Body fat percentage"
                  value={draftMetrics.bodyFatPercent}
                  onChange={(e) =>
                    setDraftMetrics((m) => ({
                      ...m,
                      bodyFatPercent: e.target.value,
                    }))
                  }
                />
              ) : (
                <strong>{profile.bodyMetrics.bodyFatPercent} %</strong>
              )}
              <span>Body Fat</span>
            </div>
          </div>

          <div className="vf-bmi-banner">
            <Info />
            <span>
              BMI Category:{" "}
              <strong className="vf-lime-text">
                {bmiCategory.label} ({bmiCategory.range})
              </strong>
            </span>
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-card-top-row">
            <div className="vf-panel-heading">
              <Target />
              <h3>Fitness Goals</h3>
            </div>

            <button
              type="button"
              className="vf-mini-edit-btn"
              onClick={() => setEditingGoals((prev) => !prev)}
            >
              <Pencil />
              <span>{editingGoals ? "Done" : "Edit"}</span>
            </button>
          </div>

          <div className="vf-goals-four-grid">
            {FITNESS_GOAL_CARDS.map((goal) => {
              const Icon = GOAL_ICONS[goal.id];
              const isSelected = profile.fitnessGoal === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  className={`vf-goal-card ${isSelected ? "selected" : ""}`}
                  disabled={!editingGoals}
                  onClick={() => editingGoals && setFitnessGoal(goal.id)}
                >
                  {isSelected && (
                    <span className="vf-goal-check" aria-hidden="true">
                      <Check />
                    </span>
                  )}
                  <Icon className={isSelected ? "vf-lime-text" : ""} />
                  <span>{goal.title}</span>
                </button>
              );
            })}
          </div>
        </article>

        <article className="vf-panel-card">
          <div className="vf-card-top-row">
            <div className="vf-panel-heading">
              <SlidersHorizontal />
              <h3>Workout Preferences</h3>
            </div>

            <button
              type="button"
              className="vf-mini-edit-btn"
              onClick={() => setEditingPrefs((prev) => !prev)}
            >
              <Pencil />
              <span>{editingPrefs ? "Done" : "Edit"}</span>
            </button>
          </div>

          <div className="vf-pref-list">
            <div className="vf-pref-row">
              <span className="vf-info-key">
                <Dumbbell /> Fitness Level
              </span>
              <select
                aria-label="Fitness Level"
                className="vf-pref-select"
                disabled={!editingPrefs}
                value={profile.workoutPreferences.fitnessLevel}
                onChange={(e) =>
                  updateProfile((prev) => ({
                    ...prev,
                    workoutPreferences: {
                      ...prev.workoutPreferences,
                      fitnessLevel: e.target
                        .value as UserProfile["workoutPreferences"]["fitnessLevel"],
                    },
                  }))
                }
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="vf-pref-row">
              <span className="vf-info-key">
                <Activity /> Preferred Workout Duration
              </span>
              <select
                aria-label="Preferred Workout Duration"
                className="vf-pref-select"
                disabled={!editingPrefs}
                value={profile.workoutPreferences.preferredDuration}
                onChange={(e) =>
                  updateProfile((prev) => ({
                    ...prev,
                    workoutPreferences: {
                      ...prev.workoutPreferences,
                      preferredDuration: e.target
                        .value as UserProfile["workoutPreferences"]["preferredDuration"],
                    },
                  }))
                }
              >
                <option value="15-20 minutes">15-20 minutes</option>
                <option value="30-45 minutes">30-45 minutes</option>
                <option value="45-60 minutes">45-60 minutes</option>
              </select>
            </div>

            <div className="vf-pref-row">
              <span className="vf-info-key">
                <CalendarDays /> Workout Days per Week
              </span>
              <select
                aria-label="Workout Days per Week"
                className="vf-pref-select"
                disabled={!editingPrefs}
                value={profile.workoutPreferences.workoutDaysPerWeek}
                onChange={(e) =>
                  updateProfile((prev) => ({
                    ...prev,
                    workoutPreferences: {
                      ...prev.workoutPreferences,
                      workoutDaysPerWeek: Number(e.target.value),
                    },
                  }))
                }
              >
                {[2, 3, 4, 5, 6, 7].map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>

            <div className="vf-pref-row">
              <span className="vf-info-key">
                <Target /> Focus Area
              </span>
              <select
                aria-label="Focus Area"
                className="vf-pref-select"
                disabled={!editingPrefs}
                value={profile.workoutPreferences.focusArea}
                onChange={(e) =>
                  updateProfile((prev) => ({
                    ...prev,
                    workoutPreferences: {
                      ...prev.workoutPreferences,
                      focusArea: e.target.value,
                    },
                  }))
                }
              >
                <option value="Upper Body, Core">Upper Body, Core</option>
                <option value="Lower Body">Lower Body</option>
                <option value="Full Body">Full Body</option>
                <option value="Core & Mobility">Core & Mobility</option>
              </select>
            </div>
          </div>
        </article>
      </section>
    </AppShell>
  );
}
