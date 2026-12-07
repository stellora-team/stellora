import { authenticatedRequest } from './authService';

export interface ApiCategory {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
}

export interface ApiHabit {
  id: string;
  title: string;
  description: string | null;
  categoryId: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  scheduledDays: number[];
}

export type TaskStatus = 'Created' | 'Active' | 'Scheduled' | 'Completed';

export interface ApiTask {
  id: string;
  userId: string;
  goalId: string | null;
  categoryId: string;
  title: string;
  description: string | null;
  deadline: string;
  status: TaskStatus;
  progress: number;
  completedAt: string | null;
}

export interface CreateTaskDetails {
  title: string;
  description?: string | null;
  categoryId?: string;
  goalId: string | null;
  deadline?: string | null;
  status?: TaskStatus;
  progress?: number;
}

export interface DashboardHabit {
  id: string;
  title: string;
  categoryId: string | null;
  isCompletedToday: boolean;
}

export interface DashboardResponse {
  displayName: string;
  timeZone: string;
  today: string;
  localNow: string;
  habits: {
    totalCount: number;
    completedTodayCount: number;
    scheduledTodayCount: number;
    completedScheduledTodayCount: number;
    items: DashboardHabit[];
  };
}

interface HabitPageResponse {
  items: ApiHabit[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface CreateHabitDetails {
  title: string;
  description: string;
  categoryId?: string;
  scheduledDays: number[];
}

export interface HomeData {
  dashboard: DashboardResponse;
  habits: ApiHabit[];
  categories: ApiCategory[];
  moodScore: number | null;
}

export async function loadHomeData(): Promise<HomeData> {
  const [dashboard, habitPage, categories, moods] = await Promise.all([
    authenticatedRequest<DashboardResponse>('/api/dashboard'),
    authenticatedRequest<HabitPageResponse>('/api/habits?page=1&pageSize=100'),
    authenticatedRequest<ApiCategory[]>('/api/categories'),
    authenticatedRequest<{ recordedOn: string; score: number }[]>(
      '/api/moods?page=1&pageSize=14',
    ),
  ]);

  return {
    dashboard,
    habits: habitPage.items,
    categories,
    moodScore: moods.find((mood) => mood.recordedOn === dashboard.today)?.score ?? null,
  };
}

export async function saveTodayMood(score: number): Promise<void> {
  await authenticatedRequest<void>('/api/moods/today', {
    method: 'PUT',
    body: JSON.stringify({ score }),
  });
}

export async function createHabit(details: CreateHabitDetails): Promise<ApiHabit> {
  return authenticatedRequest<ApiHabit>('/api/habits', {
    method: 'POST',
    body: JSON.stringify(details),
  });
}

export async function updateHabit(
  id: string,
  details: CreateHabitDetails,
): Promise<ApiHabit> {
  return authenticatedRequest<ApiHabit>(`/api/habits/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(details),
  });
}

export async function deleteHabit(id: string): Promise<void> {
  await authenticatedRequest<void>(`/api/habits/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
export async function setHabitCompletedToday(
  id: string,
  completed: boolean,
): Promise<void> {
  await authenticatedRequest<void>(
    `/api/habits/${encodeURIComponent(id)}/completions/today`,
    { method: completed ? 'PUT' : 'DELETE' },
  );
}

export interface CalendarHabit {
  id: string;
  title: string;
  categoryId: number | null;
  isScheduled: boolean;
  isCompleted: boolean;
}

export interface CalendarDay {
  date: string;
  habits: CalendarHabit[];
}

export interface CalendarResponse {
  from: string;
  to: string;
  timeZone: string;
  days: CalendarDay[];
}

export function loadCalendar(from: string, to: string): Promise<CalendarResponse> {
  const params = new URLSearchParams({ from, to });
  return authenticatedRequest<CalendarResponse>(`/api/calendar?${params}`);
}

export type GoalStatus = 'Created' | 'Active' | 'ProgressUpdated' | 'Completed';

export type Task = ApiTask;

export interface TaskPageResponse {
  items: ApiTask[];
  page?: number;
  pageSize?: number;
  totalCount?: number;
}

export type UpdateTaskDetails = CreateTaskDetails;
export interface ApiGoal {
  id: string;
  categoryId: number;
  title: string;
  description: string | null;
  deadlineUtc: string;
  status: GoalStatus;
  progress: number;
  tasks?: ApiTask[];
  completedAtUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export function getGoalProgressFromTasks(tasks: ApiTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round(
    (tasks.filter((task) => task.status === 'Completed').length / tasks.length) *
      100,
  );
}

export async function fetchTasks(params: {
  goalId?: string;
} = {}): Promise<TaskPageResponse> {
  const searchParams = new URLSearchParams();
  if (params.goalId) searchParams.set('goalId', params.goalId);

  const query = searchParams.toString();
  const response = await authenticatedRequest<
    ApiTask[] | TaskPageResponse
  >(query ? `/api/tasks?${query}` : '/api/tasks');

  return Array.isArray(response)
    ? { items: response, totalCount: response.length }
    : response;
}

export async function createTask(details: CreateTaskDetails): Promise<ApiTask> {
  return authenticatedRequest<ApiTask>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({
      ...details,
      description: details.description ?? null,
      deadline: details.deadline ?? null,
      status: details.status ?? 'Created',
      progress: details.progress ?? 0,
    }),
  });
}

export async function updateTask(
  id: string,
  details: UpdateTaskDetails,
): Promise<ApiTask> {
  return authenticatedRequest<ApiTask>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: details.title,
      goalId: details.goalId,
      description: details.description ?? null,
      deadline: details.deadline ?? null,
      ...(details.categoryId !== undefined
        ? { categoryId: details.categoryId }
        : {}),
      ...(details.status !== undefined ? { status: details.status } : {}),
      ...(details.progress !== undefined ? { progress: details.progress } : {}),
    }),
  });
}

export async function deleteTask(id: string): Promise<void> {
  await authenticatedRequest<void>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface GoalPageResponse {
  items: ApiGoal[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface GetGoalsParams {
  page?: number;
  pageSize?: number;
  status?: GoalStatus;
  categoryId?: number | string;
}

export interface CreateGoalDetails {
  title: string;
  description?: string | null;
  categoryId: number | string;
  deadlineUtc: string;
}

export interface UpdateGoalDetails {
  title: string;
  description?: string | null;
  categoryId: number | string;
  deadlineUtc: string;
  status?: GoalStatus;
  progress?: number;
}

export async function fetchGoals(
  params: GetGoalsParams = {},
): Promise<GoalPageResponse> {
  const searchParams = new URLSearchParams();

  if (params.page !== undefined) {
    searchParams.set('page', String(params.page));
  }
  if (params.pageSize !== undefined) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  if (params.status !== undefined) {
    searchParams.set('status', params.status);
  }
  if (params.categoryId !== undefined) {
    searchParams.set('categoryId', String(params.categoryId));
  }

  const query = searchParams.toString();
  const path = query ? `/api/goals?${query}` : '/api/goals';

  return authenticatedRequest<GoalPageResponse>(path);
}

export async function fetchAllGoals(
  params: Omit<GetGoalsParams, 'page'> = {},
): Promise<GoalPageResponse> {
  const pageSize = Math.max(1, Math.min(Math.floor(params.pageSize ?? 100), 100));
  const firstPage = await fetchGoals({ ...params, page: 1, pageSize });
  const pageCount = Math.ceil(firstPage.totalCount / pageSize);

  if (pageCount <= 1) {
    return firstPage;
  }

  const remainingPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      fetchGoals({ ...params, page: index + 2, pageSize }),
    ),
  );

  return {
    ...firstPage,
    items: [firstPage, ...remainingPages].flatMap((page) => page.items),
  };
}

export async function fetchGoalById(id: string): Promise<ApiGoal> {
  return authenticatedRequest<ApiGoal>(`/api/goals/${encodeURIComponent(id)}`);
}

export async function createGoal(details: CreateGoalDetails): Promise<ApiGoal> {
  return authenticatedRequest<ApiGoal>('/api/goals', {
    method: 'POST',
    body: JSON.stringify({
      title: details.title,
      description: details.description ?? null,
      categoryId: Number(details.categoryId),
      deadlineUtc: details.deadlineUtc,
    }),
  });
}

export async function updateGoal(
  id: string,
  details: UpdateGoalDetails,
): Promise<ApiGoal> {
  return authenticatedRequest<ApiGoal>(`/api/goals/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: details.title,
      description: details.description ?? null,
      categoryId: Number(details.categoryId),
      deadlineUtc: details.deadlineUtc,
      ...(details.status !== undefined ? { status: details.status } : {}),
      ...(details.progress !== undefined ? { progress: details.progress } : {}),
    }),
  });
}

export async function deleteGoal(id: string): Promise<void> {
  await authenticatedRequest<void>(`/api/goals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Personal Cosmos & Constellations (US-20 / S3-T118) ---

export interface StarCoordinate {
  x: number;
  y: number;
}

export type StarLine = [number, number];

export type ConstellationStatus = 'Locked' | 'Unlocked' | 'Completed';

export interface Constellation {
  id: number;
  categoryId: number;
  code: string;
  name: string;
  sortOrder: number;
  starCount: number;
  starCoordinates: string;
  starLines: string;
}

export interface CosmosConstellation {
  id: string;
  cosmosId: string;
  constellationId: number;
  progressValue: number;
  visualState: string;
  status: ConstellationStatus;
}

export interface PersonalCosmos {
  id: string;
  userId: string;
  constellations: CosmosConstellation[];
  progressData: string;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export function parseStarCoordinates(rawJson: string): StarCoordinate[] {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    return Array.isArray(parsed) ? (parsed as StarCoordinate[]) : [];
  } catch {
    return [];
  }
}

export function parseStarLines(rawJson: string): StarLine[] {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    return Array.isArray(parsed) ? (parsed as StarLine[]) : [];
  } catch {
    return [];
  }
}

// --- Points Ledger (US-21 / S3-T125) ---

export type PointEventType =
  | 'TaskCompleted'
  | 'GoalCompleted'
  | 'HabitCompleted'
  | 'MoodRecorded';

export interface ApiPointAccrual {
  id: string;
  userId: string;
  categoryId: number | null;
  eventType: PointEventType;
  referenceId: string;
  points: number;
  description: string | null;
  createdAtUtc: string;
}
