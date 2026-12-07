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

export type FocusSessionStatus =
  | 'Created'
  | 'Active'
  | 'Paused'
  | 'Completed'
  | 'Cancelled';

export interface ApiFocusSession {
  id: string;
  userId: string;
  taskId: string | null;
  goalId: string | null;
  startedAtUtc: string;
  endedAtUtc: string | null;
  status: FocusSessionStatus;
  actualDurationSeconds: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export type ReminderActivityType = 'Task' | 'Goal' | 'Habit';

export interface ApiReminder {
  id: string;
  userId: string;
  activityType: ReminderActivityType;
  activityId: string;
  remindAtUtc: string;
  isEnabled: boolean;
  message: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}
export interface ApiMemoryEntry {
  id: string;
  userId: string;
  description: string;
  eventDate: string;
  location: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}
export type NotificationSource =
  | 'Reminder'
  | 'GoalDeadline'
  | 'TaskDeadline'
  | 'HabitSchedule'
  | 'System';

export type NotificationDeliveryStatus =
  | 'Pending'
  | 'Sent'
  | 'Delivered'
  | 'Failed'
  | 'Read';

export interface ApiNotification {
  id: string;
  userId: string;
  reminderId: string | null;
  source: NotificationSource;
  sourceEntityId: string | null;
  title: string;
  message: string | null;
  scheduledAtUtc: string;
  deliveredAtUtc: string | null;
  readAtUtc: string | null;
  deliveryStatus: NotificationDeliveryStatus;
  errorMessage: string | null;
  createdAtUtc: string;
}