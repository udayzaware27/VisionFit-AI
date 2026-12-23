export type ExerciseCategory =
  | "All"
  | "Upper Body"
  | "Lower Body"
  | "Core"
  | "Full Body";

export type ExerciseSlug =
  | "push-up"
  | "squat"
  | "plank"
  | "lunge"
  | "jumping-jack";

export type FitnessGoalId =
  | "build-muscle"
  | "lose-weight"
  | "improve-fitness"
  | "maintain-health";

export type MeasurementUnit = "metric" | "imperial";

export type AnalyticsTimeframe =
  | "this-week"
  | "this-month"
  | "last-3-months"
  | "all-time";

export type FeedbackStatus = "good" | "warning" | "error";

export interface FormFeedbackItem {
  id: string;
  status: FeedbackStatus;
  message: string;
}

export interface ExerciseDefinition {
  slug: ExerciseSlug;
  name: string;
  category: Exclude<ExerciseCategory, "All">;
  description: string;
  targetMuscles: string;
  estimatedDurationLabel: string;
  estimatedCaloriesLabel: string;
  defaultTargetReps: number;
  isDurationBased?: boolean;
  defaultTargetSeconds?: number;
  kcalPerRep: number;
  kcalPerSecond: number;
  cvTrackedFeatures: string[];
  imageSrc: string;
  recommendedForGoals: FitnessGoalId[];
  selectableOnGrid: boolean;
}

export interface FormBreakdownMetrics {
  bodyAlignment: number;
  rangeOfMotion: number;
  movementControl: number;
  coreEngagement: number;
}

export interface WorkoutSessionRecord {
  id: string;
  exerciseSlug: ExerciseSlug;
  exerciseName: string;
  category: Exclude<ExerciseCategory, "All">;
  performedAt: string; // ISO 8601 timestamp
  displayDate: string;
  displayTime: string;
  totalReps: number;
  durationSeconds: number;
  isDurationBased?: boolean;
  avgFormScore: number | null;
  estCalories: number | null;
  goodReps: number | null;
  needsImprovementReps: number | null;
  repScores: number[];
  formBreakdown: FormBreakdownMetrics | null;
  insights: FormFeedbackItem[];
}

export interface BodyMetrics {
  heightCm: number;
  weightKg: number;
  bodyFatPercent: number;
}

export interface WorkoutPreferences {
  fitnessLevel: "Beginner" | "Intermediate" | "Advanced";
  preferredDuration: "15-20 minutes" | "30-45 minutes" | "45-60 minutes";
  workoutDaysPerWeek: number;
  focusArea: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  joinedDate: string;
  gender: "Male" | "Female" | "Other" | "Prefer not to say";
  dateOfBirth: string;
  avatarUrl: string;
  bodyMetrics: BodyMetrics;
  fitnessGoal: FitnessGoalId;
  workoutPreferences: WorkoutPreferences;
}

export interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  personalization: boolean;
}

export interface UserSettings {
  twoFactorEnabled: boolean;
  videoProcessingConsent: boolean;
  emailNotifications: boolean;
  browserNotifications: boolean;
  measurementUnit: MeasurementUnit;
  cookiePreferences: CookiePreferences;
}

export interface ProgressTrendPoint {
  label: string;
  score: number;
}

export interface ExercisePerformanceItem {
  name: string;
  slug: ExerciseSlug;
  avgScore: number;
}

export interface PersonalRecordItem {
  slug: ExerciseSlug;
  exerciseName: string;
  bestLabel: string;
  bestScore: number | null;
}

export interface ProgressSnapshot {
  timeframe: AnalyticsTimeframe;
  label: string;
  dateRangeLabel: string;
  workoutsCount: number;
  totalReps: number;
  avgFormScore: number | null;
  estCaloriesBurned: number | null;
  trendPoints: ProgressTrendPoint[];
  consistencyDaysCompleted: number;
  consistencyDaysTarget: number;
  currentStreakDays: number;
  longestStreakDays: number;
  exercisePerformance: ExercisePerformanceItem[];
  personalRecords: PersonalRecordItem[];
  insights: string[];
}

export interface FaqItem {
  id: string;
  category: "FAQs" | "Troubleshooting";
  question: string;
  answer: string;
}

export interface SupportContactPayload {
  name: string;
  email: string;
  contactNumber?: string;
  subject:
    | "General Question"
    | "Troubleshooting"
    | "Report a Bug"
    | "Feature Request"
    | "Account & Privacy";
  message: string;
}

export interface VisionFitAppState {
  profile: UserProfile;
  settings: UserSettings;
  workoutHistory: WorkoutSessionRecord[];
}
