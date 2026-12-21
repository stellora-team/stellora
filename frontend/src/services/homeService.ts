import { ApiError, authenticatedRequest } from './authService';
import { uk } from '../locales/uk';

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
  title: string | null;
  description: string | null;
  categoryId: number;
  goalId: string | null;
  deadlineUtc: string | null;
  status: TaskStatus;
  progress: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  completedAtUtc: string | null;
}

export interface CreateTaskDetails {
  title: string;
  description?: string | null;
  categoryId?: number;
  goalId?: string | null;
  deadlineUtc?: string | null;
}

export interface ScheduledTaskInput {
  title: string;
  date: string;
  time: string;
  category: string;
}

export interface ScheduledTask extends ScheduledTaskInput {
  id: string;
  done: boolean;
  categoryId: number;
  goalId: string | null;
  description: string | null;
}

export interface TaskPageResponse {
  items: ApiTask[];
  page?: number;
  pageSize?: number;
  totalCount?: number;
}

const TASK_MIGRATION_KEY_PREFIX = 'stellora:task-migration:v1:';
const taskMigrations = new Map<string, Promise<boolean>>();

function scheduledTaskSignature(task: ScheduledTaskInput, done: boolean): string {
  return JSON.stringify([
    task.title.trim(),
    task.date,
    task.time,
    task.category,
    done,
  ]);
}

function normalizeCategoryKey(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/['’`]/g, '');
}

const UI_CATEGORY_ALIASES: Record<string, string[]> = {
  навчання: ['навчання', 'study', 'learning'],
  робота: ['робота', 'work'],
  'командна робота': ['робота', 'work'],
  саморозвиток: ['саморозвиток', 'growth', 'self-development'],
  стосунки: ['стосунки', 'relations', 'relationships'],
  здоровя: ['здоровя', 'health'],
  особисте: ['гармонія', 'harmony', 'особисте'],
  гармонія: ['гармонія', 'harmony', 'особисте'],
  відпочинок: ['хобі', 'hobby', 'відпочинок'],
  хобі: ['хобі', 'hobby', 'відпочинок'],
  фінанси: ['фінанси', 'finance'],
  побут: ['побут', 'home'],
};

const SERVER_TO_UI_CATEGORY: Record<string, string> = {
  навчання: uk.categories.study,
  study: uk.categories.study,
  learning: uk.categories.study,
  робота: uk.categories.work,
  work: uk.categories.work,
  саморозвиток: uk.categories.growth,
  growth: uk.categories.growth,
  'self-development': uk.categories.growth,
  стосунки: uk.categories.relations,
  relations: uk.categories.relations,
  relationships: uk.categories.relations,
  здоровя: uk.categories.health,
  health: uk.categories.health,
  гармонія: uk.categories.harmony,
  harmony: uk.categories.harmony,
  особисте: uk.categories.harmony,
  хобі: uk.categories.hobby,
  hobby: uk.categories.hobby,
  відпочинок: uk.categories.hobby,
  фінанси: uk.categories.finance,
  finance: uk.categories.finance,
  побут: uk.categories.home,
  home: uk.categories.home,
};

function uiCategoryName(category: ApiCategory | undefined): string {
  if (!category) return uk.categories.other;
  return (
    SERVER_TO_UI_CATEGORY[normalizeCategoryKey(category.name)] ??
    SERVER_TO_UI_CATEGORY[normalizeCategoryKey(category.code)] ??
    uk.categories.other
  );
}

function categoryIdForName(name: string, categories: ApiCategory[]): number | undefined {
  const key = normalizeCategoryKey(name);
  const aliases = UI_CATEGORY_ALIASES[key] ?? [key];
  const category = categories.find((item) =>
    [item.name, item.code].some((value) =>
      aliases.includes(normalizeCategoryKey(value)),
    ),
  );
  if (!category) return undefined;
  const id = Number(category.id);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function fallbackCategoryId(categories: ApiCategory[]): number | undefined {
  const preferred =
    categories.find((item) => normalizeCategoryKey(item.code) === 'harmony') ??
    [...categories].sort((a, b) => b.sortOrder - a.sortOrder)[0];
  const id = preferred ? Number(preferred.id) : NaN;
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

export function mapApiTask(
  task: ApiTask,
  categories: ApiCategory[],
): ScheduledTask {
  const deadline = task.deadlineUtc ?? task.createdAtUtc;
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${uk.home.errors.invalidTaskDeadline} ${task.id}.`);
  }
  const category = categories.find((item) => Number(item.id) === task.categoryId);

  return {
    id: task.id,
    title: task.title ?? '',
    date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    time: task.deadlineUtc
      ? `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      : '',
    done: task.status === 'Completed' || Boolean(task.completedAtUtc),
    category: uiCategoryName(category),
    categoryId: task.categoryId,
    goalId: task.goalId,
    description: task.description,
  };
}

export function toTaskDetails(
  input: ScheduledTaskInput,
  categories: ApiCategory[],
): CreateTaskDetails {
  const dateTime = input.time
    ? new Date(`${input.date}T${input.time}:00`)
    : new Date(`${input.date}T23:59:00`);
  if (Number.isNaN(dateTime.getTime())) {
    throw new Error(uk.home.errors.invalidTaskDateTime);
  }

  const categoryId = categoryIdForName(input.category, categories);
  return {
    title: input.title.trim(),
    description: null,
    ...(categoryId !== undefined ? { categoryId } : {}),
    deadlineUtc: dateTime.toISOString(),
  };
}

function readLegacyTasks(
  key: string,
): Array<ScheduledTaskInput & { id?: string; done?: boolean }> {
  const serialized = localStorage.getItem(key);
  if (!serialized) return [];
  const parsed: unknown = JSON.parse(serialized);
  if (!Array.isArray(parsed)) {
    throw new Error(`${uk.home.errors.invalidLocalTasks} «${key}» мають некоректний формат.`);
  }
  return parsed.filter(
    (item): item is ScheduledTaskInput & { id?: string; done?: boolean } =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof item.title === 'string' &&
          typeof item.date === 'string' &&
          typeof item.time === 'string' &&
          typeof item.category === 'string',
      ),
  );
}

async function migrateLegacyTasks(
  userId: string,
  categories: ApiCategory[],
  existingTasks: ApiTask[],
): Promise<boolean> {
  const marker = `${TASK_MIGRATION_KEY_PREFIX}${userId}`;
  if (localStorage.getItem(marker)) return false;

  const inFlight = taskMigrations.get(userId);
  if (inFlight) return inFlight;

  const migration = (async () => {
    const storedTasks = [
      ...readLegacyTasks(`stellora:${userId}:tasks`),
      ...readLegacyTasks('stellora_planner_tasks'),
    ];
    const seenLegacyIds = new Set<string>();
    const legacyTasks = storedTasks.filter((task) => {
      if (!task.id) return true;
      if (seenLegacyIds.has(task.id)) return false;
      seenLegacyIds.add(task.id);
      return true;
    });

    const unmatchedServerTasks = [...existingTasks];
    let createdAny = false;
    for (const legacyTask of legacyTasks) {
      const signature = scheduledTaskSignature(legacyTask, Boolean(legacyTask.done));
      const matchingIndex = unmatchedServerTasks.findIndex(
        (serverTask) =>
          scheduledTaskSignature(
            mapApiTask(serverTask, categories),
            serverTask.status === 'Completed' || Boolean(serverTask.completedAtUtc),
          ) === signature,
      );
      if (matchingIndex >= 0) {
        unmatchedServerTasks.splice(matchingIndex, 1);
        continue;
      }

      try {
        const created = await createTask(toTaskDetails(legacyTask, categories));
        if (legacyTask.done) await setTaskCompleted(created.id, true);
        createdAny = true;
      } catch (error) {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) continue;
        throw error;
      }
    }

    localStorage.setItem(marker, 'complete');
    return createdAny;
  })();

  taskMigrations.set(userId, migration);
  try {
    return await migration;
  } finally {
    taskMigrations.delete(userId);
  }
}

export async function fetchAllTasks(): Promise<ApiTask[]> {
  const pageSize = 100;
  const firstPage = await authenticatedRequest<TaskPageResponse>(
    `/api/tasks?page=1&pageSize=${pageSize}`,
  );
  const pageCount = Math.ceil(
    (firstPage.totalCount ?? firstPage.items.length) / pageSize,
  );
  if (pageCount <= 1) return firstPage.items ?? [];

  const remainingPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      authenticatedRequest<TaskPageResponse>(
        `/api/tasks?page=${index + 2}&pageSize=${pageSize}`,
      ),
    ),
  );
  return [firstPage, ...remainingPages].flatMap((page) => page.items ?? []);
}

export async function loadTasks(
  userId: string | undefined,
  categories: ApiCategory[],
): Promise<ApiTask[]> {
  let tasks = await fetchAllTasks();
  if (userId && (await migrateLegacyTasks(userId, categories, tasks))) {
    tasks = await fetchAllTasks();
  }
  return tasks;
}

export async function createTask(details: CreateTaskDetails): Promise<ApiTask> {
  return authenticatedRequest<ApiTask>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(details),
  });
}

export async function updateTask(
  id: string,
  details: CreateTaskDetails,
): Promise<ApiTask> {
  return authenticatedRequest<ApiTask>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(details),
  });
}

export async function setTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<void> {
  await authenticatedRequest<void>(
    `/api/tasks/${encodeURIComponent(id)}/status`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
  );
}

export async function setTaskCompleted(
  id: string,
  completed: boolean,
): Promise<void> {
  await setTaskStatus(id, completed ? 'Completed' : 'Active');
}

export async function deleteTask(id: string): Promise<void> {
  await authenticatedRequest<void>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function loadScheduledTasks(
  userId?: string,
): Promise<{ categories: ApiCategory[]; tasks: ScheduledTask[] }> {
  const categories = await authenticatedRequest<ApiCategory[]>('/api/categories');
  const tasks = await loadTasks(userId, categories);
  return { categories, tasks: tasks.map((task) => mapApiTask(task, categories)) };
}

function friendlyTaskError(error: unknown): unknown {
  if (error instanceof Error && /deadline must be in the future/i.test(error.message)) {
    return new Error(uk.home.errors.pastTaskTime);
  }
  return error;
}

export async function createScheduledTask(
  input: ScheduledTaskInput,
  categories: ApiCategory[],
): Promise<ScheduledTask> {
  const details = toTaskDetails(input, categories);
  let created: ApiTask;
  try {
    created = await createTask(details);
  } catch (error) {
    if (error instanceof Error && /deadline must be in the future/i.test(error.message)) {
      throw friendlyTaskError(error);
    }
    const fallback =
      details.categoryId === undefined ? fallbackCategoryId(categories) : undefined;
    if (
      !(error instanceof ApiError) ||
      (error.status !== 400 && error.status !== 422) ||
      fallback === undefined
    ) {
      throw error;
    }
    created = await createTask({ ...details, categoryId: fallback });
  }
  return mapApiTask(created, categories);
}

export async function updateScheduledTask(
  task: ScheduledTask,
  input: ScheduledTaskInput,
  categories: ApiCategory[],
): Promise<ScheduledTask> {
  const details = toTaskDetails(input, categories);
  const categoryId =
    input.category === task.category && task.categoryId > 0
      ? task.categoryId
      : details.categoryId;
  let updated: ApiTask;
  try {
    updated = await updateTask(task.id, {
      ...details,
      description: task.description,
      goalId: task.goalId,
      ...(categoryId !== undefined ? { categoryId } : {}),
    });
  } catch (error) {
    throw friendlyTaskError(error);
  }
  return mapApiTask(updated, categories);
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
  tasks: ScheduledTask[];
  moodScore: number | null;
}

export async function loadHomeData(
  userId?: string,
  includeTasks = false,
): Promise<HomeData> {
  const [dashboard, habitPage, categories, moods] = await Promise.all([
    authenticatedRequest<DashboardResponse>('/api/dashboard'),
    authenticatedRequest<HabitPageResponse>('/api/habits?page=1&pageSize=100'),
    authenticatedRequest<ApiCategory[]>('/api/categories'),
    authenticatedRequest<{ recordedOn: string; score: number }[]>(
      '/api/moods?page=1&pageSize=14',
    ),
  ]);
  const tasks = includeTasks ? await loadTasks(userId, categories) : [];

  return {
    dashboard,
    habits: habitPage.items,
    categories,
    tasks: tasks.map((task) => mapApiTask(task, categories)),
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

export async function fetchTasks(params: {
  goalId?: string;
} = {}): Promise<TaskPageResponse> {
  const pageSize = 100;
  const fetchPage = (page: number) => {
    const searchParams = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (params.goalId) searchParams.set('goalId', params.goalId);
    return authenticatedRequest<TaskPageResponse | ApiTask[]>(
      `/api/tasks?${searchParams}`,
    );
  };

  const firstPage = await fetchPage(1);
  if (Array.isArray(firstPage)) {
    return { items: firstPage, totalCount: firstPage.length };
  }

  const pageCount = Math.ceil(
    (firstPage.totalCount ?? firstPage.items.length) / pageSize,
  );
  if (pageCount <= 1) return firstPage;

  const remainingPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      fetchPage(index + 2),
    ),
  );
  return {
    items: [
      ...firstPage.items,
      ...remainingPages.flatMap((page) =>
        Array.isArray(page) ? page : page.items,
      ),
    ],
    page: 1,
    pageSize,
    totalCount: firstPage.totalCount,
  };
}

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
