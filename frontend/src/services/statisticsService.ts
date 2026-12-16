import { authenticatedRequest, ApiError } from './authService';
import {
  fetchAllGoals,
  fetchAllTasks,
  type ApiGoal,
  type ApiTask,
} from './homeService';
import { loadFocusHistory, type FocusHistoryRecord } from './focusService';
import { uk } from '../locales/uk';

export type StatisticsPeriod = '7d' | '30d' | 'all';
export type StatisticsCategoryId = number | null;
const VALID_STATISTICS_CATEGORY_IDS = new Set([1, 2, 3, 4, 5, 6, 8, 9, 10]);

export const STATISTICS_PERIODS: { key: StatisticsPeriod; label: string }[] = [
  { key: '7d', label: uk.statistics.periods[0] },
  { key: '30d', label: uk.statistics.periods[1] },
  { key: 'all', label: uk.statistics.periods[2] },
];

export type ChartPoint = { label: string; value: number };

export type StatisticsData = {
  summary: {
    tasks: { value: number; completion: number };
    habits: number;
    goals: number;
    focusHours: number;
    focusSessions: number;
  };
  taskBreakdown: { completed: number; inProgress: number; notStarted: number };
  habits: ChartPoint[];
  goals: { title: string; progress: number }[];
  focus: ChartPoint[];
};

type ApiHabit = {
  createdAtUtc: string;
  scheduledDays: number[];
  categoryId: number | string | null;
};

type HabitStatisticsResponse = {
  days: { date: string; completedCount: number }[];
};

const WEEK_LABELS = [...uk.calendar.weekdaysShort];

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function getPeriodStart(period: StatisticsPeriod, now: Date): Date | null {
  if (period === 'all') return null;
  return startOfDay(addDays(now, period === '7d' ? -6 : -29));
}

function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function normalizeStatisticsPeriod(value: string): StatisticsPeriod {
  return value === '30d' || value === 'all' ? value : '7d';
}

export function normalizeStatisticsCategoryId(value: number | null): StatisticsCategoryId {
  return value === null ||
    (Number.isInteger(value) && VALID_STATISTICS_CATEGORY_IDS.has(value))
    ? value
    : null;
}

function matchesCategory(
  categoryId: number | string | null | undefined,
  categoryLabel: string | undefined,
  selectedCategoryId: StatisticsCategoryId,
): boolean {
  if (selectedCategoryId === null) return true;
  if (String(categoryId) === String(selectedCategoryId)) return true;

  const labelsById: Record<number, string[]> = {
    1: [uk.categories.health, "Здоров'я"],
    2: [uk.categories.study],
    3: [uk.categories.work],
    4: [uk.categories.finance],
    5: [uk.categories.relations],
    6: [uk.categories.growth],
  };
  return Boolean(categoryLabel && labelsById[selectedCategoryId]?.includes(categoryLabel));
}

function isInPeriod(date: string, periodStart: Date | null, now: Date): boolean {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return false;
  const day = startOfDay(parsed);
  return (!periodStart || day >= periodStart) && day <= startOfDay(now);
}

function getMondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

function getWeekLabels(period: StatisticsPeriod): string[] {
  if (period === '7d') return WEEK_LABELS;
  if (period === '30d') return Array.from({ length: 5 }, (_, i) => `${i + 1} ${uk.statistics.week}`);
  return Array.from({ length: 6 }, (_, i) => `${i + 1} ${uk.statistics.month}`);
}

function getBucketIndex(date: Date, period: StatisticsPeriod, now: Date): number {
  if (period === '7d') return getMondayIndex(date);

  const ageInDays = Math.max(
    0,
    Math.floor(
      (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000,
    ),
  );
  if (period === '30d') return Math.min(4, Math.floor((29 - ageInDays) / 7));

  const monthAge =
    (now.getFullYear() - date.getFullYear()) * 12 +
    now.getMonth() -
    date.getMonth();
  return Math.min(5, Math.max(0, 5 - monthAge));
}

function buildChart(
  dates: { date: string; value: number }[],
  period: StatisticsPeriod,
  now: Date,
): ChartPoint[] {
  const labels = getWeekLabels(period);
  const values = labels.map(() => 0);

  for (const item of dates) {
    const date = new Date(item.date);
    if (Number.isNaN(date.getTime()) || !isInPeriod(item.date, getPeriodStart(period, now), now)) {
      continue;
    }
    const index = getBucketIndex(date, period, now);
    if (index >= 0 && index < values.length) values[index] += item.value;
  }

  return labels.map((label, index) => ({ label, value: values[index] }));
}

async function loadHabits(): Promise<ApiHabit[]> {
  try {
    const response = await authenticatedRequest<{ items: ApiHabit[] }>(
      '/api/habits?page=1&pageSize=100',
    );
    return response.items;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

async function loadHabitStatistics(
  period: StatisticsPeriod,
  categoryId: StatisticsCategoryId,
  now: Date,
): Promise<HabitStatisticsResponse | null> {
  const from = getPeriodStart(period, now) ?? startOfDay(addDays(now, -365));
  const query = new URLSearchParams({
    from: toLocalDateString(from),
    to: toLocalDateString(now),
  });
  if (categoryId !== null) query.set('categoryId', String(categoryId));

  try {
    return await authenticatedRequest<HabitStatisticsResponse>(
      `/api/statistics/habits?${query.toString()}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

function calculateTaskStats(
  tasks: ApiTask[],
  period: StatisticsPeriod,
  now: Date,
  categoryId: StatisticsCategoryId,
) {
  const periodStart = getPeriodStart(period, now);
  const filtered = tasks.filter(
    (task) => {
      const date = task.deadlineUtc ?? task.createdAtUtc;
      return (
        isInPeriod(date, periodStart, now) &&
        matchesCategory(task.categoryId, undefined, categoryId)
      );
    },
  );
  const completed = filtered.filter(
    (task) => task.status === 'Completed' || Boolean(task.completedAtUtc),
  ).length;
  const notStarted = filtered.filter(
    (task) =>
      task.status !== 'Completed' &&
      !task.completedAtUtc &&
      ['Created', 'Scheduled'].includes(task.status) &&
      new Date(task.deadlineUtc ?? task.createdAtUtc).getTime() > now.getTime(),
  ).length;
  const inProgress = filtered.length - completed - notStarted;

  return {
    total: filtered.length,
    completion: filtered.length ? Math.round((completed / filtered.length) * 100) : 0,
    breakdown: { completed, inProgress, notStarted },
  };
}

function getFocusCategoryId(
  session: FocusHistoryRecord,
  taskCategories: Map<string, number>,
  goalCategories: Map<string, number>,
): number | string | null {
  if (session.categoryId) return session.categoryId;
  if (session.kind === 'task') return taskCategories.get(session.targetId) ?? null;
  if (session.kind === 'goal') return goalCategories.get(session.targetId) ?? null;
  return null;
}

function isActiveGoal(goal: ApiGoal): boolean {
  return goal.status !== 'Completed' && !goal.completedAtUtc;
}

function calculateHabitStats(
  habits: ApiHabit[],
  period: StatisticsPeriod,
  now: Date,
  categoryId: StatisticsCategoryId,
): ChartPoint[] {
  const values = getWeekLabels(period).map(() => 0);
  const periodStart = getPeriodStart(period, now) ?? startOfDay(addDays(now, -179));
  const cursor = new Date(periodStart);

  while (cursor <= now) {
    const weekday = cursor.getDay() === 0 ? 7 : cursor.getDay();
    for (const habit of habits) {
      if (!matchesCategory(habit.categoryId, undefined, categoryId)) continue;
      const createdAt = new Date(habit.createdAtUtc);
      if (!Number.isNaN(createdAt.getTime()) && startOfDay(createdAt) > cursor) {
        continue;
      }
      if (habit.scheduledDays.includes(weekday)) {
        const index = getBucketIndex(cursor, period, now);
        if (index >= 0 && index < values.length) values[index] += 1;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return getWeekLabels(period).map((label, index) => ({ label, value: values[index] }));
}

export function createEmptyStatistics(period: StatisticsPeriod): StatisticsData {
  const labels = getWeekLabels(period);
  const zeros = labels.map((label) => ({ label, value: 0 }));
  return {
    summary: {
      tasks: { value: 0, completion: 0 },
      habits: 0,
      goals: 0,
      focusHours: 0,
      focusSessions: 0,
    },
    taskBreakdown: { completed: 0, inProgress: 0, notStarted: 0 },
    habits: zeros,
    goals: [],
    focus: zeros.map((point) => ({ ...point })),
  };
}

export function isStatisticsEmpty(data: StatisticsData): boolean {
  return (
    data.summary.tasks.value === 0 &&
    data.summary.habits === 0 &&
    data.summary.goals === 0 &&
    data.summary.focusSessions === 0
  );
}

export async function getStatistics(
  _userId: string,
  period: StatisticsPeriod,
  categoryId: StatisticsCategoryId = null,
): Promise<StatisticsData> {
  const validPeriod = normalizeStatisticsPeriod(period);
  const validCategoryId = normalizeStatisticsCategoryId(categoryId);
  const now = new Date();
  const [tasks, goalResponse, focusSessions, habits, habitStatistics] = await Promise.all([
    fetchAllTasks(),
    fetchAllGoals({ pageSize: 100 }),
    loadFocusHistory(),
    loadHabits(),
    loadHabitStatistics(validPeriod, validCategoryId, now),
  ]);
  const goals = goalResponse.items;
  const filteredHabits = habits.filter(
    (habit) =>
      validCategoryId === null ||
      matchesCategory(habit.categoryId, undefined, validCategoryId),
  );
  const taskStats = calculateTaskStats(tasks, validPeriod, now, validCategoryId);
  const periodStart = getPeriodStart(validPeriod, now);
  const activeGoals = goals.filter(
    (goal) =>
      isActiveGoal(goal) &&
      isInPeriod(goal.createdAtUtc, periodStart, now) &&
      matchesCategory(goal.categoryId, undefined, validCategoryId),
  );
  const taskCategories = new Map(
    tasks.map((task) => [String(task.id), task.categoryId]),
  );
  const goalCategories = new Map(
    goals.map((goal) => [String(goal.id), goal.categoryId]),
  );
  const filteredFocus = focusSessions
    .filter(
      (session) =>
        isInPeriod(session.startedAt, periodStart, now) &&
        matchesCategory(
          getFocusCategoryId(session, taskCategories, goalCategories),
          undefined,
          validCategoryId,
        ),
    )
    .map((session) => ({ date: session.startedAt, minutes: session.elapsedMin }));
  const focusMinutes = filteredFocus.reduce(
    (total, session) => total + session.minutes,
    0,
  );

  return {
    summary: {
      tasks: { value: taskStats.total, completion: taskStats.completion },
      habits: filteredHabits.length,
      goals: activeGoals.length,
      focusHours: Math.round((focusMinutes / 60) * 10) / 10,
      focusSessions: filteredFocus.length,
    },
    taskBreakdown: taskStats.breakdown,
    habits: habitStatistics
      ? buildChart(
          habitStatistics.days.map((day) => ({
            date: day.date,
            value: day.completedCount,
          })),
          validPeriod,
          now,
        )
      : calculateHabitStats(filteredHabits, validPeriod, now, validCategoryId),
    goals: activeGoals.map((goal) => ({
        title: goal.title,
        progress: Math.max(0, Math.min(100, goal.progress)),
    })),
    focus: buildChart(
        filteredFocus.map((session) => ({
          date: session.date,
          value: session.minutes,
        })),
      validPeriod,
      now,
    ),
  };
}