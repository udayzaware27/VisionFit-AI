# VisionFit-AI — Frontend Module

## 1. Overview

The `frontend/` application is the Next.js App Router web interface for **VisionFit-AI**. It implements the dark-emerald/lime-cyan-blue glassmorphic design system across authentication, dashboard analytics, exercise selection, camera preview and manual workout logging, progress analytics, workout history, profile management, settings, and help/support. Pose analysis is not currently connected.

### Tech Stack
- **Framework**: Next.js `16.5.0` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **UI Library**: React `19.3.1` + TypeScript `^5`
- **Styling**: Tailwind CSS `4.3.3` + custom design tokens in `app/globals.css`
- **Icons**: `lucide-react` `^1.87.0`
- **Workout report export**: jsPDF + jsPDF-AutoTable

---

## 2. Updated Color Theme Tokens

Defined under `:root` in [`app/globals.css`](app/globals.css):

| Token | Value | Purpose |
|---|---|---|
| `--background` | `#06120f` | Primary canvas background |
| `--secondary-background` | `#0b1c17` | Sidebar & nested panel surface |
| `--card-background` | `#102820` | Primary glassmorphic card surface |
| `--foreground` | `#f4f8f5` | Primary text |
| `--muted` | `#9bafa5` | Secondary labels & subtitles |
| `--lime` / `--lime-bright` | `#9bff35` | Active indicators, keypoints, highlights |
| `--cyan` | `#21d6c5` | Secondary accent & gradient midpoint |
| `--blue` | `#2589e8` | Primary gradient endpoint |
| `--border` | `rgba(155, 255, 53, 0.16)` | Subtle card & divider borders |
| `--success` | `#55d98b` | Positive form feedback |
| `--warning` | `#f5b84b` | Form caution / calorie accent |
| `--error` | `#ff626f` | Error & form-issue indicators |
| `--primary-gradient` | `linear-gradient(135deg, #9bff35 0%, #21d6c5 55%, #2589e8 100%)` | Primary buttons & chart bars |

---

## 3. Directory Structure

```text
frontend/
├── app/
│   ├── globals.css                   # Design tokens, shared shell & screen styles
│   ├── layout.tsx                    # Root layout & metadata
│   ├── page.tsx                      # Root route (307 redirect -> /login, instant=false)
│   ├── login/page.tsx                # Login screen
│   ├── signup/page.tsx               # Multi-section registration screen
│   ├── dashboard/page.tsx            # Main athlete dashboard
│   ├── exercise-selection/page.tsx   # Choose a Workout screen
│   ├── workout/
│   │   ├── page.tsx                  # Live Workout route (<Suspense> wrapper)
│   │   ├── LiveWorkoutClient.tsx     # Camera preview and manual workout logging
│   │   └── results/
│   │       ├── page.tsx              # Workout Results route (<Suspense> wrapper)
│   │       └── WorkoutResultsClient.tsx
│   ├── progress/page.tsx             # Progress & Analytics screen
│   ├── history/page.tsx              # Workout History master-detail screen
│   ├── profile/page.tsx              # User Profile, Body Metrics & Preferences
│   ├── settings/page.tsx             # Security, Privacy, Camera & Unit Settings
│   └── help/page.tsx                 # FAQs & Contact Support screen
├── components/
│   ├── AppShell.tsx                  # Fixed sidebar, header, notifications & avatar link
│   ├── Charts.tsx                    # Reusable DonutRing & RepBarChart components
│   └── PoseVisuals.tsx               # Exercise pose-skeleton SVG previews & glyphs
├── lib/
│   ├── mock-data.ts                  # Exercise catalog, defaults & FAQs
│   └── visionfit-store.ts            # localStorage-backed store + unit/BMI/time helpers
├── types/
│   └── visionfit.ts                  # TypeScript schemas for all frontend entities
├── public/assets/
│   ├── exercises/                    # AI-generated pose-tracking imagery (squat, push-up, plank, lunge, jumping-jack)
│   └── ...                           # Static logos and background artwork
├── next.config.ts                    # Next.js configuration (cacheComponents, partialPrefetching)
├── eslint.config.mjs                 # ESLint configuration
├── tsconfig.json                     # TypeScript configuration (@/* path alias)
└── README.md                         # This documentation
```

---

## 4. Routes & Screens

| Route | Screen | Key Capabilities |
|---|---|---|
| `/` | Root Entry | Redirects to `/login` (`instant = false` for Cache Components compatibility) |
| `/login` | Login | Email/password sign-in form with visibility toggle |
| `/signup` | Create Account | Multi-step personal info, body metrics, fitness profile & password validation |
| `/dashboard` | Dashboard | Greeting, 4 KPI cards, workout launcher, editable goal, weekly activity & form trend |
| `/exercise-selection` | Choose a Workout | Category filtering (`All`, `Upper Body`, `Lower Body`, `Core`, `Full Body`), exercise cards, goal-based recommendation |
| `/workout` | Live Workout | Camera preview (`getUserMedia`), timer and manual rep logging; no CV analysis |
| `/workout/results` | Workout Results | Saved-session summary and PDF workout report; CV metrics remain unavailable until supplied by the analysis service |
| `/progress` | Progress & Analytics | Timeframe switching, JSON report export, trend area chart, consistency donut, streak tracker, exercise bars & PRs |
| `/history` | Workout History | Exercise/date/search filters, sort & pagination, master-detail view, session PDF export & deletion |
| `/profile` | Profile | Editable personal info, auto-calculated BMI & category, unit-aware metrics, goal selector & workout preferences |
| `/settings` | Settings | Password modal, 2FA toggle, camera permission check, video consent, notifications, Metric/Imperial toggle, data export/reset |
| `/help` | Help & Support | Quick-action category cards, searchable FAQ accordion & validated support contact form |

---

## 5. Frontend Data Schemas (`types/visionfit.ts`)

All frontend entities are strongly typed in [`types/visionfit.ts`](types/visionfit.ts) and designed to integrate cleanly with the repository's CV and repetition-counting outputs (`docs/FEATURE_SCHEMA.md`, `docs/COUNTER_SCHEMA.md`, and `cv/pose_3d/movement_analysis.py`).

### `ExerciseDefinition`
```ts
export interface ExerciseDefinition {
  slug: ExerciseSlug; // "push-up" | "squat" | "plank" | "lunge" | "jumping-jack"
  name: string;
  category: "Upper Body" | "Lower Body" | "Core" | "Full Body";
  description: string;
  targetMuscles: string;
  estimatedDurationLabel: string;
  estimatedCaloriesLabel: string;
  defaultTargetReps: number;
  isDurationBased?: boolean;
  defaultTargetSeconds?: number;
  kcalPerRep: number;
  kcalPerSecond: number;
  cvTrackedFeatures: string[]; // Maps directly to cv/pose_3d/movement_analysis.py EXERCISE_FEATURES
  imageSrc: string;            // Public asset path under /assets/exercises/<slug>.jpg
  recommendedForGoals: FitnessGoalId[];
  selectableOnGrid: boolean;
}
```

### `WorkoutSessionRecord`
Represents a completed workout session displayed in `/workout/results` and `/history`:
```ts
export interface FormBreakdownMetrics {
  bodyAlignment: number;   // 0–100 (%)
  rangeOfMotion: number;   // 0–100 (%)
  movementControl: number; // 0–100 (%)
  coreEngagement: number;  // 0–100 (%)
}

export interface FormFeedbackItem {
  id: string;
  status: "good" | "warning" | "error";
  message: string;
}

export interface WorkoutSessionRecord {
  id: string;
  exerciseSlug: ExerciseSlug;
  exerciseName: string;
  category: "Upper Body" | "Lower Body" | "Core" | "Full Body";
  performedAt: string; // ISO 8601 timestamp
  displayDate: string;
  displayTime: string;
  totalReps: number;
  durationSeconds: number;
  isDurationBased?: boolean;
  avgFormScore: number | null; // 0–100 (%) when analyzed
  estCalories: number | null;
  goodReps: number | null;
  needsImprovementReps: number | null;
  repScores: number[]; // Empty until per-repetition analysis is available
  formBreakdown: FormBreakdownMetrics | null;
  insights: FormFeedbackItem[];
}
```

### `UserProfile` & `BodyMetrics`
```ts
export interface BodyMetrics {
  heightCm: number;       // Canonical metric storage; formatted to ft/in when Imperial is selected
  weightKg: number;       // Canonical metric storage; formatted to lb when Imperial is selected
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
  dateOfBirth: string; // YYYY-MM-DD
  avatarUrl: string;
  bodyMetrics: BodyMetrics;
  fitnessGoal: "build-muscle" | "lose-weight" | "improve-fitness" | "maintain-health";
  workoutPreferences: WorkoutPreferences;
}
```

### `UserSettings`
```ts
export interface UserSettings {
  twoFactorEnabled: boolean;
  videoProcessingConsent: boolean;
  emailNotifications: boolean;
  browserNotifications: boolean;
  measurementUnit: "metric" | "imperial";
  cookiePreferences: {
    essential: boolean;
    analytics: boolean;
    personalization: boolean;
  };
}
```

### `ProgressSnapshot`
Aggregated analytics payload keyed by `AnalyticsTimeframe` (`"this-week" | "this-month" | "last-3-months" | "all-time"`):
```ts
export interface ProgressSnapshot {
  timeframe: AnalyticsTimeframe;
  label: string;
  dateRangeLabel: string;
  workoutsCount: number;
  totalReps: number;
  avgFormScore: number | null;
  estCaloriesBurned: number | null;
  trendPoints: { label: string; score: number }[];
  consistencyDaysCompleted: number;
  consistencyDaysTarget: number;
  currentStreakDays: number;
  longestStreakDays: number;
  exercisePerformance: { name: string; slug: ExerciseSlug; avgScore: number }[];
  personalRecords: { slug: ExerciseSlug; exerciseName: string; bestLabel: string; bestScore: number }[];
  insights: string[];
}
```

### `SupportContactPayload` & `FaqItem`
```ts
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
  subject: "General Question" | "Troubleshooting" | "Report a Bug" | "Feature Request" | "Account & Privacy";
  message: string;
}
```

### CV & Rep-Counter Integration Notes
- **Canonical units**: `UserProfile.bodyMetrics` stores `heightCm` and `weightKg` in metric units regardless of UI display preference (`measurementUnit`), preventing conversion drift.
- **CV Feature Mapping**: `ExerciseDefinition.cvTrackedFeatures` aligns with the column names exported by `cv/pose_3d/movement_analysis.py` (`left_knee_angle`, `right_knee_angle`, `left_elbow_angle`, `right_elbow_angle`, `body_alignment_deviation`, `leg_separation_ratio`, etc.).
- **Missing Landmarks**: Per [`../docs/FEATURE_SCHEMA.md`](../docs/FEATURE_SCHEMA.md), missing/low-confidence joint angles remain `null`/`None` on the CV side and are not treated as `0°` when computing session `avgFormScore` or `repScores`.

---

## 6. Development & Verification

From the `frontend/` directory:

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Lint (ESLint + React 19 + Next.js rules)
npm run lint

# Type-check TypeScript
npx tsc --noEmit

# Production build
npm run build
```

### Next.js 16 `cacheComponents` Conventions
- Pages reading `useSearchParams()` (`/workout`, `/workout/results`) isolate the hook inside a child Client Component wrapped in `<Suspense>`.
- Pure redirect entry points (`app/page.tsx`) export `export const instant = false`.
- Client-side browser state (`localStorage`, time-of-day greeting and date-dependent analytics) uses `useSyncExternalStore` with deterministic server snapshots to avoid prerender and hydration errors.

## Backend Integration Boundary

The frontend does not currently call an HTTP API or connect directly to a
database. `lib/visionfit-store.ts` is a browser-local prototype store; it is
not an authentication or persistence boundary for production. Keep database
credentials and database access on the backend, and replace or adapt the store
operations to call the backend API once its routes are available.

`types/visionfit.ts` is the frontend payload contract. Use `ExerciseSlug` as
the stable exercise identifier and `performedAt` as the canonical ISO-8601 UTC
timestamp. Profile metrics are stored canonically in centimetres and
kilograms. Workout analysis fields (`avgFormScore`, calorie estimates, rep
quality, per-rep scores, breakdown and insights) can be `null` or empty until
the CV service returns real results; do not fill these fields with demo values.
The live workout currently records elapsed time and manually logged reps only.

`lib/analytics.ts` derives dashboard and progress summaries from saved session
records. Once the backend provides authoritative aggregates, replace this
client-side derivation with API data while keeping the same `ProgressSnapshot`
shape. The frontend intentionally does not prescribe endpoint paths or request
transport until the backend contract is agreed.

Workout report downloads from the result and history screens produce a PDF
matching the supplied session-report layout and include the VisionFit-AI logo
from `public/assets/visionfit-report-logo.png`. Report fields come from the
saved session and current profile; absent CV scores, rep-quality values, and
insights are explicitly labeled unavailable rather than filled with sample
data.
Progress analytics export remains a JSON data export because it is a
time-range aggregate, not a single-session report.

The browser store migrates away its old seeded sample workout IDs, syncs
changes from other tabs, and reports browser-storage failures to the console.
Treat this as development-only behavior; a production API should own identity,
authorization, validation, durable storage, and analytics.
