import type {
  ExerciseDefinition,
  FaqItem,
  FitnessGoalId,
  UserProfile,
  UserSettings,
  VisionFitAppState,
} from "@/types/visionfit";

export const FITNESS_GOAL_LABELS: Record<FitnessGoalId, string> = {
  "build-muscle": "Muscle Gain",
  "lose-weight": "Weight Loss",
  "improve-fitness": "Improve Endurance",
  "maintain-health": "General Fitness",
};

export const FITNESS_GOAL_CARDS: {
  id: FitnessGoalId;
  title: string;
}[] = [
  { id: "build-muscle", title: "Build Muscle" },
  { id: "lose-weight", title: "Lose Weight" },
  { id: "improve-fitness", title: "Improve Fitness" },
  { id: "maintain-health", title: "Maintain Health" },
];

export const EXERCISES: ExerciseDefinition[] = [
  {
    slug: "push-up",
    name: "Push-up",
    category: "Upper Body",
    description: "Targets chest, shoulders and triceps.",
    targetMuscles: "Chest, Shoulders, Triceps",
    estimatedDurationLabel: "10 – 15 Minutes",
    estimatedCaloriesLabel: "≈ 80 – 120 kcal",
    defaultTargetReps: 20,
    kcalPerRep: 0.9,
    kcalPerSecond: 0.12,
    cvTrackedFeatures: [
      "left_elbow_angle",
      "right_elbow_angle",
      "left_body_alignment_angle",
      "right_body_alignment_angle",
      "body_alignment_deviation",
    ],
    imageSrc: "/assets/exercises/push-up.jpg",
    recommendedForGoals: ["build-muscle", "improve-fitness"],
    selectableOnGrid: true,
  },
  {
    slug: "squat",
    name: "Squat",
    category: "Lower Body",
    description: "Targets thighs, glutes and calves.",
    targetMuscles: "Quads, Glutes, Calves",
    estimatedDurationLabel: "10 – 15 Minutes",
    estimatedCaloriesLabel: "≈ 95 – 140 kcal",
    defaultTargetReps: 20,
    kcalPerRep: 1.05,
    kcalPerSecond: 0.14,
    cvTrackedFeatures: [
      "left_knee_angle",
      "right_knee_angle",
      "left_hip_angle",
      "right_hip_angle",
      "hip_ankle_vertical_offset_2d",
    ],
    imageSrc: "/assets/exercises/squat.jpg",
    recommendedForGoals: ["build-muscle", "lose-weight"],
    selectableOnGrid: true,
  },
  {
    slug: "plank",
    name: "Plank",
    category: "Core",
    description: "Builds core strength and stability.",
    targetMuscles: "Core, Abs, Lower Back",
    estimatedDurationLabel: "5 – 10 Minutes",
    estimatedCaloriesLabel: "≈ 45 – 75 kcal",
    defaultTargetReps: 60,
    isDurationBased: true,
    defaultTargetSeconds: 60,
    kcalPerRep: 0.1,
    kcalPerSecond: 0.11,
    cvTrackedFeatures: [
      "left_body_alignment_angle",
      "right_body_alignment_angle",
      "body_alignment_deviation",
    ],
    imageSrc: "/assets/exercises/plank.jpg",
    recommendedForGoals: ["maintain-health", "improve-fitness"],
    selectableOnGrid: true,
  },
  {
    slug: "lunge",
    name: "Lunge",
    category: "Lower Body",
    description: "Improves unilateral leg strength, balance and hip mobility.",
    targetMuscles: "Quads, Glutes, Hamstrings",
    estimatedDurationLabel: "10 – 15 Minutes",
    estimatedCaloriesLabel: "≈ 85 – 125 kcal",
    defaultTargetReps: 20,
    kcalPerRep: 0.95,
    kcalPerSecond: 0.13,
    cvTrackedFeatures: [
      "left_knee_angle",
      "right_knee_angle",
      "left_hip_angle",
      "right_hip_angle",
      "knee_angle_asymmetry",
    ],
    imageSrc: "/assets/exercises/lunge.jpg",
    recommendedForGoals: ["build-muscle", "maintain-health"],
    selectableOnGrid: true,
  },
  {
    slug: "jumping-jack",
    name: "Jumping Jack",
    category: "Full Body",
    description:
      "A full-body cardio exercise that boosts stamina and burns calories.",
    targetMuscles: "Full Body, Cardiovascular",
    estimatedDurationLabel: "10 – 15 Minutes",
    estimatedCaloriesLabel: "≈ 110 – 160 kcal",
    defaultTargetReps: 30,
    kcalPerRep: 0.75,
    kcalPerSecond: 0.18,
    cvTrackedFeatures: [
      "left_arm_elevation_angle",
      "right_arm_elevation_angle",
      "leg_separation_ratio",
      "arm_separation_ratio",
    ],
    imageSrc: "/assets/exercises/jumping-jack.jpg",
    recommendedForGoals: ["lose-weight", "improve-fitness", "maintain-health"],
    selectableOnGrid: true,
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  id: "usr_visionfit_01",
  fullName: "Uday Zaware",
  email: "uday@udayzaware.in",
  joinedDate: "Oct 01, 2026",
  gender: "Male",
  dateOfBirth: "2004-04-14",
  avatarUrl: "",
  bodyMetrics: {
    heightCm: 175,
    weightKg: 70,
    bodyFatPercent: 14,
  },
  fitnessGoal: "build-muscle",
  workoutPreferences: {
    fitnessLevel: "Intermediate",
    preferredDuration: "30-45 minutes",
    workoutDaysPerWeek: 5,
    focusArea: "Upper Body, Core",
  },
};

export const DEFAULT_SETTINGS: UserSettings = {
  twoFactorEnabled: false,
  videoProcessingConsent: false,
  emailNotifications: false,
  browserNotifications: false,
  measurementUnit: "metric",
  cookiePreferences: {
    essential: true,
    analytics: false,
    personalization: false,
  },
};

export const INITIAL_APP_STATE: VisionFitAppState = {
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  workoutHistory: [],
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    category: "FAQs",
    question: "How does VisionFit-AI recognize my exercise?",
    answer:
      "VisionFit-AI uses AI-based pose estimation to analyze your body movements in real time and classify the exercise, count repetitions, and evaluate your form.",
  },
  {
    id: "faq-2",
    category: "FAQs",
    question: "Do you store my workout videos?",
    answer:
      "No raw video frames are permanently stored by default. Only anonymized pose landmarks, joint-angle metrics, repetition counts, and session summaries are saved to track your progress.",
  },
  {
    id: "faq-3",
    category: "FAQs",
    question: "What kind of exercises are supported?",
    answer:
      "VisionFit-AI supports 5 core CV-tracked exercises: Squat, Push-up, Plank, Lunge, and Jumping Jack.",
  },
  {
    id: "faq-4",
    category: "Troubleshooting",
    question: "How accurate is the form analysis?",
    answer:
      "Form analysis evaluates key joint angles and alignment thresholds (such as knee flexion, elbow depth, and torso alignment). Good lighting, full-body framing, and a side or 45-degree camera angle provide the highest accuracy.",
  },
  {
    id: "faq-5",
    category: "Troubleshooting",
    question: "Can I use it on a mobile browser?",
    answer:
      "Yes! VisionFit-AI is responsive across desktop, tablet, and mobile browsers. Make sure camera permissions are allowed in your browser site settings for live webcam tracking.",
  },
  {
    id: "faq-6",
    category: "FAQs",
    question: "Is my personal data safe?",
    answer:
      "Yes. You have full control over video processing consent, notifications, and data exports or deletion directly from the Settings page.",
  },
];
