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
  description?: string;
  categoryId: string;
  goalId?: string | null;
  deadline: string;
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
}

export async function loadHomeData(): Promise<HomeData> {
  const [dashboard, habitPage, categories] = await Promise.all([
    authenticatedRequest<DashboardResponse>('/api/dashboard'),
    authenticatedRequest<HabitPageResponse>('/api/habits?page=1&pageSize=100'),
    authenticatedRequest<ApiCategory[]>('/api/categories'),
  ]);

  return {
    dashboard,
    habits: habitPage.items,
    categories,
  };
}

export async function createHabit(details: CreateHabitDetails): Promise<ApiHabit> {
  return authenticatedRequest<ApiHabit>('/api/habits', {
    method: 'POST',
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

export interface CalendarActivity {
  id: string;
  type: 'Task' | 'Goal' | 'HabitCompletion' | 'FocusSession' | 'MoodEntry' | 'MemoryEntry' | 'Reminder';
  title: string;
  timestamp: string;
  status?: string;
  categoryId?: string;
  relatedId?: string;
}

export interface CalendarResponse {
  userId: string;
  selectedPeriod: {
    startDate: string;
    endDate: string;
  };
  datedActivities: Record<string, CalendarActivity[]>;
}

export type GoalStatus = 'Created' | 'Active' | 'Progress Updated' | 'Completed';

export interface ApiGoal {
  id: string;
  userId: string;
  categoryId: string;
  title: string;
  description: string | null;
  deadline: string;
  status: GoalStatus;
  progress: number;
  completedAt: string | null;
}

export interface CreateGoalDetails {
  title: string;
  description?: string;
  categoryId: string;
  deadline: string;
}

export interface Constellation {
  id: string;
  categoryId: string;
  name: string;
  starCount: number;
  starCoordinates: string;
}

export interface CosmosConstellation {
  id: string;
  cosmosId: string;
  constellationId: string;
  progressValue: number;
  visualState: string;
  status: string;
}

export interface PersonalCosmos {
  id: string;
  userId: string;
  constellations: CosmosConstellation[];
  progressData: string;
  updatedAt: string;
}