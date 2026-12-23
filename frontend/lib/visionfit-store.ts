"use client";

import { useCallback, useSyncExternalStore } from "react";
import { INITIAL_APP_STATE } from "@/lib/mock-data";
import type {
  ExerciseSlug,
  FitnessGoalId,
  MeasurementUnit,
  UserProfile,
  UserSettings,
  VisionFitAppState,
  WorkoutSessionRecord,
} from "@/types/visionfit";

const STORAGE_KEY = "visionfit_ai_app_state_v1";
const SAMPLE_WORKOUT_IDS = new Set(
  Array.from({ length: 10 }, (_, index) => `wk_${String(index + 1).padStart(3, "0")}`)
);
const EXERCISE_SLUGS: string[] = [
  "push-up",
  "squat",
  "plank",
  "lunge",
  "jumping-jack",
];
const FITNESS_GOALS: string[] = [
  "build-muscle",
  "lose-weight",
  "improve-fitness",
  "maintain-health",
];

let cachedState: VisionFitAppState = INITIAL_APP_STATE;
let hasHydratedFromStorage = false;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumber(
  value: unknown,
  minimum = 0,
  maximum = Number.POSITIVE_INFINITY
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= minimum &&
    value <= maximum
  );
}

function isExerciseSlug(value: unknown): value is ExerciseSlug {
  return typeof value === "string" && EXERCISE_SLUGS.includes(value);
}

function isFitnessGoalId(value: unknown): value is FitnessGoalId {
  return typeof value === "string" && FITNESS_GOALS.includes(value);
}

function isNullableNumber(
  value: unknown,
  minimum = 0,
  maximum = Number.POSITIVE_INFINITY
): value is number | null {
  return value === null || isNumber(value, minimum, maximum);
}

function isWorkoutSessionRecord(value: unknown): value is WorkoutSessionRecord {
  if (!isRecord(value)) {
    return false;
  }

  const breakdown = value.formBreakdown;
  const validBreakdown =
    breakdown === null ||
    (isRecord(breakdown) &&
      isNumber(breakdown.bodyAlignment, 0, 100) &&
      isNumber(breakdown.rangeOfMotion, 0, 100) &&
      isNumber(breakdown.movementControl, 0, 100) &&
      isNumber(breakdown.coreEngagement, 0, 100));
  const validInsights =
    Array.isArray(value.insights) &&
    value.insights.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.message === "string" &&
        (item.status === "good" ||
          item.status === "warning" ||
          item.status === "error")
    );

  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    isExerciseSlug(value.exerciseSlug) &&
    typeof value.exerciseName === "string" &&
    (value.category === "Upper Body" ||
      value.category === "Lower Body" ||
      value.category === "Core" ||
      value.category === "Full Body") &&
    typeof value.performedAt === "string" &&
    Number.isFinite(Date.parse(value.performedAt)) &&
    typeof value.displayDate === "string" &&
    typeof value.displayTime === "string" &&
    isNumber(value.totalReps) &&
    isNumber(value.durationSeconds) &&
    (value.isDurationBased === undefined ||
      typeof value.isDurationBased === "boolean") &&
    isNullableNumber(value.avgFormScore, 0, 100) &&
    isNullableNumber(value.estCalories) &&
    isNullableNumber(value.goodReps) &&
    isNullableNumber(value.needsImprovementReps) &&
    Array.isArray(value.repScores) &&
    value.repScores.every((score) => isNumber(score, 0, 100)) &&
    validBreakdown &&
    validInsights
  );
}

function getString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function getNumber(value: unknown, fallback: number): number {
  return isNumber(value) ? value : fallback;
}

function getBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function readFromStorage(): VisionFitAppState {
  if (typeof window === "undefined") {
    return INITIAL_APP_STATE;
  }
  if (hasHydratedFromStorage) {
    return cachedState;
  }
  hasHydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedState = INITIAL_APP_STATE;
      return cachedState;
    }
    const parsedValue: unknown = JSON.parse(raw);
    if (!isRecord(parsedValue)) {
      throw new TypeError("Saved VisionFit data must be an object.");
    }
    const savedProfile = isRecord(parsedValue.profile)
      ? parsedValue.profile
      : {};
    const savedBodyMetrics = isRecord(savedProfile.bodyMetrics)
      ? savedProfile.bodyMetrics
      : {};
    const savedWorkoutPreferences = isRecord(savedProfile.workoutPreferences)
      ? savedProfile.workoutPreferences
      : {};
    const savedSettings = isRecord(parsedValue.settings)
      ? parsedValue.settings
      : {};
    const savedCookies = isRecord(savedSettings.cookiePreferences)
      ? savedSettings.cookiePreferences
      : {};
    const savedHistory = Array.isArray(parsedValue.workoutHistory)
      ? parsedValue.workoutHistory
      : [];
    const workoutHistory = savedHistory.filter(
      (item): item is WorkoutSessionRecord =>
        isWorkoutSessionRecord(item) && !SAMPLE_WORKOUT_IDS.has(item.id)
    );
    if (workoutHistory.length !== savedHistory.length) {
      console.warn(
        `Discarded ${savedHistory.length - workoutHistory.length} invalid or seeded workout record(s).`
      );
    }

    const savedFitnessGoal = isFitnessGoalId(savedProfile.fitnessGoal)
      ? savedProfile.fitnessGoal
      : INITIAL_APP_STATE.profile.fitnessGoal;
    const savedGender =
      savedProfile.gender === "Male" ||
      savedProfile.gender === "Female" ||
      savedProfile.gender === "Other" ||
      savedProfile.gender === "Prefer not to say"
        ? savedProfile.gender
        : INITIAL_APP_STATE.profile.gender;
    const savedFitnessLevel =
      savedWorkoutPreferences.fitnessLevel === "Beginner" ||
      savedWorkoutPreferences.fitnessLevel === "Intermediate" ||
      savedWorkoutPreferences.fitnessLevel === "Advanced"
        ? savedWorkoutPreferences.fitnessLevel
        : INITIAL_APP_STATE.profile.workoutPreferences.fitnessLevel;
    const savedPreferredDuration =
      savedWorkoutPreferences.preferredDuration === "15-20 minutes" ||
      savedWorkoutPreferences.preferredDuration === "30-45 minutes" ||
      savedWorkoutPreferences.preferredDuration === "45-60 minutes"
        ? savedWorkoutPreferences.preferredDuration
        : INITIAL_APP_STATE.profile.workoutPreferences.preferredDuration;
    const savedUnit: MeasurementUnit =
      savedSettings.measurementUnit === "imperial" ? "imperial" : "metric";
    cachedState = {
      profile: {
        ...INITIAL_APP_STATE.profile,
        id: getString(savedProfile.id, INITIAL_APP_STATE.profile.id),
        fullName: getString(
          savedProfile.fullName,
          INITIAL_APP_STATE.profile.fullName
        ),
        email: getString(savedProfile.email, INITIAL_APP_STATE.profile.email),
        joinedDate: getString(
          savedProfile.joinedDate,
          INITIAL_APP_STATE.profile.joinedDate
        ),
        gender: savedGender,
        dateOfBirth: getString(
          savedProfile.dateOfBirth,
          INITIAL_APP_STATE.profile.dateOfBirth
        ),
        avatarUrl: getString(
          savedProfile.avatarUrl,
          INITIAL_APP_STATE.profile.avatarUrl
        ),
        fitnessGoal: savedFitnessGoal,
        bodyMetrics: {
          ...INITIAL_APP_STATE.profile.bodyMetrics,
          heightCm: getNumber(
            savedBodyMetrics.heightCm,
            INITIAL_APP_STATE.profile.bodyMetrics.heightCm
          ),
          weightKg: getNumber(
            savedBodyMetrics.weightKg,
            INITIAL_APP_STATE.profile.bodyMetrics.weightKg
          ),
          bodyFatPercent: getNumber(
            savedBodyMetrics.bodyFatPercent,
            INITIAL_APP_STATE.profile.bodyMetrics.bodyFatPercent
          ),
        },
        workoutPreferences: {
          ...INITIAL_APP_STATE.profile.workoutPreferences,
          fitnessLevel: savedFitnessLevel,
          preferredDuration: savedPreferredDuration,
          workoutDaysPerWeek: isNumber(
            savedWorkoutPreferences.workoutDaysPerWeek,
            1,
            7
          )
            ? Math.floor(savedWorkoutPreferences.workoutDaysPerWeek)
            : INITIAL_APP_STATE.profile.workoutPreferences.workoutDaysPerWeek,
          focusArea: getString(
            savedWorkoutPreferences.focusArea,
            INITIAL_APP_STATE.profile.workoutPreferences.focusArea
          ),
        },
      },
      settings: {
        ...INITIAL_APP_STATE.settings,
        twoFactorEnabled: getBoolean(
          savedSettings.twoFactorEnabled,
          INITIAL_APP_STATE.settings.twoFactorEnabled
        ),
        videoProcessingConsent: getBoolean(
          savedSettings.videoProcessingConsent,
          INITIAL_APP_STATE.settings.videoProcessingConsent
        ),
        emailNotifications: getBoolean(
          savedSettings.emailNotifications,
          INITIAL_APP_STATE.settings.emailNotifications
        ),
        browserNotifications: getBoolean(
          savedSettings.browserNotifications,
          INITIAL_APP_STATE.settings.browserNotifications
        ),
        measurementUnit: savedUnit,
        cookiePreferences: {
          ...INITIAL_APP_STATE.settings.cookiePreferences,
          essential: true,
          analytics: getBoolean(
            savedCookies.analytics,
            INITIAL_APP_STATE.settings.cookiePreferences.analytics
          ),
          personalization: getBoolean(
            savedCookies.personalization,
            INITIAL_APP_STATE.settings.cookiePreferences.personalization
          ),
        },
      },
      workoutHistory,
    };
  } catch (error) {
    console.error("Unable to read VisionFit data from browser storage.", error);
    cachedState = INITIAL_APP_STATE;
  }
  return cachedState;
}

function persistState(nextState: VisionFitAppState) {
  cachedState = nextState;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (error) {
      console.error("Unable to save VisionFit data to browser storage.", error);
    }
  }
  emitChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function handleStorage(event: StorageEvent) {
    if (event.key !== STORAGE_KEY && event.key !== null) {
      return;
    }
    hasHydratedFromStorage = false;
    readFromStorage();
    emitChange();
  }
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): VisionFitAppState {
  return readFromStorage();
}

function getServerSnapshot(): VisionFitAppState {
  return INITIAL_APP_STATE;
}

export function useVisionFitStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const updateProfile = useCallback(
    (updater: (prev: UserProfile) => UserProfile) => {
      const current = getSnapshot();
      persistState({
        ...current,
        profile: updater(current.profile),
      });
    },
    []
  );

  const setFitnessGoal = useCallback((goal: FitnessGoalId) => {
    const current = getSnapshot();
    persistState({
      ...current,
      profile: {
        ...current.profile,
        fitnessGoal: goal,
      },
    });
  }, []);

  const updateSettings = useCallback(
    (updater: (prev: UserSettings) => UserSettings) => {
      const current = getSnapshot();
      persistState({
        ...current,
        settings: updater(current.settings),
      });
    },
    []
  );

  const addWorkoutRecord = useCallback((record: WorkoutSessionRecord) => {
    const current = getSnapshot();
    persistState({
      ...current,
      workoutHistory: [record, ...current.workoutHistory],
    });
  }, []);

  const deleteWorkoutRecord = useCallback((id: string) => {
    const current = getSnapshot();
    persistState({
      ...current,
      workoutHistory: current.workoutHistory.filter((item) => item.id !== id),
    });
  }, []);

  const clearWorkoutData = useCallback(() => {
    const current = getSnapshot();
    persistState({
      ...current,
      workoutHistory: [],
    });
  }, []);

  const resetAllData = useCallback(() => {
    persistState(INITIAL_APP_STATE);
  }, []);

  return {
    state,
    updateProfile,
    setFitnessGoal,
    updateSettings,
    addWorkoutRecord,
    deleteWorkoutRecord,
    clearWorkoutData,
    resetAllData,
  };
}

export function calculateBmi(heightCm: number, weightKg: number): number {
  if (
    !Number.isFinite(heightCm) ||
    !Number.isFinite(weightKg) ||
    heightCm <= 0 ||
    weightKg <= 0
  ) {
    return 0;
  }
  const meters = heightCm / 100;
  return Number((weightKg / (meters * meters)).toFixed(1));
}

export function getBmiCategory(bmi: number): {
  label: string;
  range: string;
} {
  if (!Number.isFinite(bmi) || bmi <= 0) {
    return { label: "Not available", range: "—" };
  }
  if (bmi < 18.5) {
    return { label: "Underweight", range: "< 18.5" };
  }
  if (bmi < 25) {
    return { label: "Normal", range: "18.5 – 24.9" };
  }
  if (bmi < 30) {
    return { label: "Overweight", range: "25.0 – 29.9" };
  }
  return { label: "Obese", range: "≥ 30.0" };
}

export function calculateAgeFromDob(dob: string, today: Date): number | null {
  const [year, month, day] = dob.split("-").map(Number);
  if (
    !year ||
    !month ||
    !day ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const birthDate = new Date(year, month - 1, day);
  if (
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month - 1 ||
    birthDate.getDate() !== day
  ) {
    return null;
  }
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() - (month - 1);
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < day)
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function getLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatHeight(heightCm: number, unit: MeasurementUnit): string {
  if (unit === "metric") {
    return `${Math.round(heightCm)} cm`;
  }
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}" ft`;
}

export function formatWeight(weightKg: number, unit: MeasurementUnit): string {
  if (unit === "metric") {
    return `${Math.round(weightKg)} kg`;
  }
  return `${Math.round(weightKg * 2.20462)} lb`;
}

export function formatDurationClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatDurationLong(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function triggerJsonDownload(filename: string, payload: unknown) {
  if (typeof window === "undefined") {
    return;
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
