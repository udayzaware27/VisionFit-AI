import type {
  AnalyticsTimeframe,
  ExerciseSlug,
  ProgressSnapshot,
  WorkoutSessionRecord,
} from "@/types/visionfit";

type DatedRecord = {
  record: WorkoutSessionRecord;
  date: Date;
  day: string;
};

export interface DashboardSummary {
  workoutsCount: number;
  totalReps: number;
  avgFormScore: number | null;
  currentStreakDays: number;
  weeklyActivity: { day: string; workouts: number }[];
  formScores: { day: string; score: number }[];
}

function toDatedRecords(
  records: WorkoutSessionRecord[],
  now: Date
): DatedRecord[] {
  return records.flatMap((record) => {
    const date = new Date(record.performedAt);
    if (!Number.isFinite(date.getTime()) || date > now) {
      return [];
    }
    return [{ record, date, day: getDayKey(date) }];
  });
}

function getDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDayOrdinal(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, date) / 86_400_000);
}

function getStreaks(days: Set<string>, today: string) {
  const sortedDays = [...days].sort();
  let longest = 0;
  let current = 0;
  let previousOrdinal: number | null = null;

  for (const day of sortedDays) {
    const ordinal = getDayOrdinal(day);
    current = previousOrdinal !== null && ordinal === previousOrdinal + 1
      ? current + 1
      : 1;
    longest = Math.max(longest, current);
    previousOrdinal = ordinal;
  }

  let currentStreak = 0;
  let expectedOrdinal = getDayOrdinal(today);
  if (!days.has(today)) {
    expectedOrdinal -= 1;
  }
  while (days.has(new Date(expectedOrdinal * 86_400_000).toISOString().slice(0, 10))) {
    currentStreak += 1;
    expectedOrdinal -= 1;
  }

  return { currentStreak, longest };
}

function getWeekStart(now: Date): Date {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function getRangeStart(
  timeframe: AnalyticsTimeframe,
  now: Date,
  records: DatedRecord[]
): Date {
  if (timeframe === "this-week") {
    return getWeekStart(now);
  }
  if (timeframe === "this-month") {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (timeframe === "last-3-months") {
    return new Date(now.getFullYear(), now.getMonth() - 2, 1);
  }

  const earliest = records.reduce<Date | null>(
    (start, item) => (!start || item.date < start ? item.date : start),
    null
  );
  return earliest
    ? new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate())
    : new Date(now.getFullYear(), now.getMonth(), 1);
}

function formatDate(date: Date, includeYear = false): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    ...(includeYear ? { year: "numeric" as const } : {}),
  });
}

function getAverage(values: number[]): number | null {
  const validValues = values.filter(
    (value) => Number.isFinite(value) && value >= 0 && value <= 100
  );
  if (validValues.length === 0) {
    return null;
  }
  return Math.round(
    validValues.reduce((sum, value) => sum + value, 0) / validValues.length
  );
}

function isScore(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0 && value <= 100;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function getDashboardSummary(
  records: WorkoutSessionRecord[],
  now: Date
): DashboardSummary {
  const datedRecords = toDatedRecords(records, now);
  const today = getDayKey(now);
  const streaks = getStreaks(
    new Set(datedRecords.map((item) => item.day)),
    today
  );
  const activityByDay = new Map<string, number>();
  const scoresByDay = new Map<string, number[]>();

  for (const { record, day } of datedRecords) {
    activityByDay.set(day, (activityByDay.get(day) ?? 0) + 1);
    if (isScore(record.avgFormScore)) {
      const dayScores = scoresByDay.get(day) ?? [];
      dayScores.push(record.avgFormScore);
      scoresByDay.set(day, dayScores);
    }
  }

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    const day = getDayKey(date);
    return {
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      workouts: activityByDay.get(day) ?? 0,
    };
  });

  const formScores = weeklyActivity.flatMap(({ day: weekday }, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
    const dayScores = scoresByDay.get(getDayKey(date));
    if (!dayScores?.length) {
      return [];
    }
    return [
      {
        day: weekday,
        score: Math.round(
          dayScores.reduce((sum, score) => sum + score, 0) / dayScores.length
        ),
      },
    ];
  });

  return {
    workoutsCount: datedRecords.length,
    totalReps: datedRecords.reduce(
      (total, { record }) =>
        total + (record.isDurationBased ? 0 : Math.max(0, record.totalReps)),
      0
    ),
    avgFormScore: getAverage(
      datedRecords.flatMap(({ record }) =>
        isScore(record.avgFormScore) ? [record.avgFormScore] : []
      )
    ),
    currentStreakDays: streaks.currentStreak,
    weeklyActivity,
    formScores,
  };
}

export function getProgressSnapshot(
  records: WorkoutSessionRecord[],
  timeframe: AnalyticsTimeframe,
  now: Date
): ProgressSnapshot {
  const allRecords = toDatedRecords(records, now);
  const rangeStart = getRangeStart(timeframe, now, allRecords);
  const startDay = getDayKey(rangeStart);
  const filteredRecords = allRecords.filter(({ day }) => day >= startDay);
  const scores = filteredRecords.flatMap(({ record }) =>
    isScore(record.avgFormScore) ? [record.avgFormScore] : []
  );
  const days = new Set(allRecords.map((item) => item.day));
  const streaks = getStreaks(days, getDayKey(now));
  const rangeDays =
    getDayOrdinal(getDayKey(now)) - getDayOrdinal(startDay) + 1;
  const startLabel = formatDate(rangeStart, true);
  const endLabel = formatDate(now, true);
  const scoreByDay = new Map<string, number[]>();

  for (const { record, day } of filteredRecords) {
    if (isScore(record.avgFormScore)) {
      const dayScores = scoreByDay.get(day) ?? [];
      dayScores.push(record.avgFormScore);
      scoreByDay.set(day, dayScores);
    }
  }

  const trendPoints = [...scoreByDay.entries()]
    .sort(([dayA], [dayB]) => dayA.localeCompare(dayB))
    .slice(-7)
    .map(([day, dayScores]) => {
      const [year, month, date] = day.split("-").map(Number);
      return {
        label: formatDate(new Date(year, month - 1, date)),
        score: Math.round(
          dayScores.reduce((sum, score) => sum + score, 0) / dayScores.length
        ),
      };
    });

  const performanceByExercise = new Map<ExerciseSlug, number[]>();
  const recordsByExercise = new Map<ExerciseSlug, WorkoutSessionRecord[]>();
  for (const { record } of filteredRecords) {
    const exerciseRecords = recordsByExercise.get(record.exerciseSlug) ?? [];
    exerciseRecords.push(record);
    recordsByExercise.set(record.exerciseSlug, exerciseRecords);

    if (isScore(record.avgFormScore)) {
      const exerciseScores = performanceByExercise.get(record.exerciseSlug) ?? [];
      exerciseScores.push(record.avgFormScore);
      performanceByExercise.set(record.exerciseSlug, exerciseScores);
    }
  }

  const exerciseNames = new Map<ExerciseSlug, string>();
  for (const { record } of filteredRecords) {
    exerciseNames.set(record.exerciseSlug, record.exerciseName.replace(/ Workout$/, ""));
  }

  const exercisePerformance = [...performanceByExercise.entries()].map(
    ([slug, exerciseScores]) => ({
      name: exerciseNames.get(slug) ?? slug,
      slug,
      avgScore: getAverage(exerciseScores) ?? 0,
    })
  );

  const personalRecords = [...recordsByExercise.entries()].map(
    ([slug, exerciseRecords]) => {
      const best = exerciseRecords.reduce((currentBest, record) => {
        const value = record.isDurationBased
          ? record.durationSeconds
          : record.totalReps;
        const bestValue = currentBest.isDurationBased
          ? currentBest.durationSeconds
          : currentBest.totalReps;
        return value > bestValue ? record : currentBest;
      });
      return {
        slug,
        exerciseName: exerciseNames.get(slug) ?? slug,
        bestLabel: best.isDurationBased
          ? `Best hold: ${formatDuration(best.durationSeconds)}`
          : `Best: ${best.totalReps} reps`,
        bestScore: isScore(best.avgFormScore) ? best.avgFormScore : null,
      };
    }
  );

  const insights =
    filteredRecords.length === 0
      ? ["Complete a workout to start building your progress history."]
      : [
          `${filteredRecords.length} workout session${filteredRecords.length === 1 ? "" : "s"} recorded in this period.`,
          scores.length > 0
            ? `Average form score is ${getAverage(scores)}% across analyzed sessions.`
            : "Form analysis will appear when CV results are available.",
        ];
  const calorieRecords = filteredRecords.flatMap(({ record }) =>
    record.estCalories !== null && Number.isFinite(record.estCalories)
        ? [record.estCalories]
        : []
  );

  return {
    timeframe,
    label:
      timeframe === "this-week"
        ? "This Week"
        : timeframe === "this-month"
          ? "This Month"
          : timeframe === "last-3-months"
            ? "Last 3 Months"
            : "All Time",
    dateRangeLabel: `${startLabel} – ${endLabel}`,
    workoutsCount: filteredRecords.length,
    totalReps: filteredRecords.reduce(
      (total, { record }) =>
        total + (record.isDurationBased ? 0 : Math.max(0, record.totalReps)),
      0
    ),
    avgFormScore: getAverage(scores),
    estCaloriesBurned:
      calorieRecords.length > 0
        ? calorieRecords.reduce((total, calories) => total + calories, 0)
        : null,
    trendPoints,
    consistencyDaysCompleted: new Set(
      filteredRecords.map((item) => item.day)
    ).size,
    consistencyDaysTarget: Math.max(1, rangeDays),
    currentStreakDays: streaks.currentStreak,
    longestStreakDays: streaks.longest,
    exercisePerformance,
    personalRecords,
    insights,
  };
}
