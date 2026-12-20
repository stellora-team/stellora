import { authenticatedRequest } from './authService';
import { fetchAllGoals, fetchAllTasks } from './homeService';
import { focusScope } from './focusService';

export type NotificationKind = 'task' | 'goal' | 'habit';
export type NotificationPage = 'planner' | 'goals' | 'habits';
export type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  refId: string | null;
  title: string;
  at: number;
  createdAt: number;
  read: boolean;
}

export interface NotificationLookup {
  task: Map<string, string>;
  goal: Map<string, string>;
  habit: Map<string, string>;
}

type Loose = Record<string, unknown>;

export const KIND_LABEL: Record<NotificationKind, string> = {
  task: 'Нагадування про завдання',
  goal: 'Нагадування про ціль',
  habit: 'Нагадування про звичку',
};

export const KIND_PAGE: Record<NotificationKind, NotificationPage> = {
  task: 'planner',
  goal: 'goals',
  habit: 'habits',
};

const FRESH_WINDOW_MS = 5 * 60 * 1000;
const SEEN_LIMIT = 300;

function isRecord(value: unknown): value is Loose {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function pick(row: Loose, keys: string[]): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key];
  }
  return undefined;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function time(value: unknown): number | null {
  if (typeof value !== 'string' || !value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function kindOf(row: Loose): NotificationKind {
  if (text(row.habitId)) return 'habit';
  if (text(row.goalId)) return 'goal';
  if (text(row.taskId)) return 'task';
  const label = text(pick(row, ['type', 'kind', 'notificationType', 'category']));
  if (/habit|звич/i.test(label)) return 'habit';
  if (/goal|ціл/i.test(label)) return 'goal';
  return 'task';
}

function refIdOf(row: Loose, kind: NotificationKind): string | null {
  const key = kind === 'habit' ? 'habitId' : kind === 'goal' ? 'goalId' : 'taskId';
  return text(row[key]) || text(pick(row, ['entityId', 'targetId', 'referenceId'])) || null;
}

function isRead(row: Loose): boolean {
  const flag = pick(row, ['isRead', 'read', 'wasRead']);
  if (typeof flag === 'boolean') return flag;
  return pick(row, ['readAtUtc', 'readAt']) !== undefined;
}

function mapRow(row: Loose, lookup: NotificationLookup): AppNotification | null {
  const rawId = row.id ?? row.notificationId;
  const id = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : '';
  if (!id) return null;

  const kind = kindOf(row);
  const refId = refIdOf(row, kind);
  const named = refId ? lookup[kind].get(refId) : undefined;
  const title =
    named || text(pick(row, ['title', 'message', 'body', 'text', 'name'])) || KIND_LABEL[kind];
  const created =
    time(pick(row, ['createdAtUtc', 'createdAt', 'sentAtUtc', 'sentAt'])) ??
    time(pick(row, ['dueAt', 'dueAtUtc', 'scheduledAtUtc', 'scheduledAt'])) ??
    Date.now();
  const due = time(pick(row, ['dueAt', 'dueAtUtc', 'scheduledAtUtc', 'scheduledAt'])) ?? created;

  return { id, kind, refId, title, at: due, createdAt: created, read: isRead(row) };
}

function unwrap(payload: unknown): Loose[] {
  const items = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.items)
      ? payload.items
      : [];
  return items.filter(isRecord);
}

export async function loadNotificationLookup(): Promise<NotificationLookup> {
  const lookup: NotificationLookup = { task: new Map(), goal: new Map(), habit: new Map() };
  const [tasks, goals, habits] = await Promise.all([
    fetchAllTasks().catch(() => []),
    fetchAllGoals({ pageSize: 100 })
      .then((page) => page.items)
      .catch(() => []),
    authenticatedRequest<unknown>('/api/habits?page=1&pageSize=100')
      .then(unwrap)
      .catch(() => [] as Loose[]),
  ]);
  tasks.forEach((item) => lookup.task.set(String(item.id), String(item.title ?? '')));
  goals.forEach((item) => lookup.goal.set(String(item.id), String(item.title ?? '')));
  habits.forEach((item) => lookup.habit.set(String(item.id), text(item.title)));
  return lookup;
}

export async function fetchNotifications(lookup: NotificationLookup): Promise<AppNotification[]> {
  const payload = await authenticatedRequest<unknown>('/api/notifications?page=1&pageSize=30');
  return unwrap(payload)
    .map((row) => mapRow(row, lookup))
    .filter((item): item is AppNotification => item !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function markNotificationRead(id: string): Promise<void> {
  await authenticatedRequest<unknown>(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PUT',
  });
}

export function isFresh(item: AppNotification, now = Date.now()): boolean {
  return !item.read && now - item.createdAt < FRESH_WINDOW_MS;
}

const seenKey = () => `stellora:${focusScope()}:notifications-seen`;
const laterKey = () => `stellora:${focusScope()}:notifications-later`;

export function readSeen(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(seenKey()) ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

export function writeSeen(seen: Set<string>): void {
  try {
    localStorage.setItem(seenKey(), JSON.stringify([...seen].slice(-SEEN_LIMIT)));
  } catch {
    return;
  }
}

export function readLater(): boolean {
  try {
    return sessionStorage.getItem(laterKey()) === '1';
  } catch {
    return false;
  }
}

export function writeLater(value: boolean): void {
  try {
    if (value) sessionStorage.setItem(laterKey(), '1');
    else sessionStorage.removeItem(laterKey());
  } catch {
    return;
  }
}

export function permissionState(): PermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestPermission(): Promise<PermissionState> {
  if (permissionState() === 'unsupported') return 'unsupported';
  try {
    await new Promise<NotificationPermission>((resolve) => {
      const pending = Notification.requestPermission(resolve);
      if (pending) void pending.then(resolve);
    });
  } catch {
    return permissionState();
  }
  return permissionState();
}

export function watchPermission(callback: () => void): () => void {
  let status: PermissionStatus | null = null;
  let active = true;
  const permissions = typeof navigator !== 'undefined' ? navigator.permissions : undefined;
  if (permissions) {
    permissions
      .query({ name: 'notifications' })
      .then((result) => {
        if (!active) return;
        status = result;
        result.addEventListener('change', callback);
      })
      .catch(() => undefined);
  }
  window.addEventListener('focus', callback);
  return () => {
    active = false;
    status?.removeEventListener('change', callback);
    window.removeEventListener('focus', callback);
  };
}

export function showSystemNotification(
  item: AppNotification,
  body: string,
  onClick: () => void,
): void {
  if (permissionState() !== 'granted') return;
  try {
    const popup = new Notification(KIND_LABEL[item.kind], { body, tag: `stellora-${item.id}` });
    popup.onclick = () => {
      window.focus();
      popup.close();
      onClick();
    };
  } catch {
    return;
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const clockOf = (ts: number) => {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

function startOfDay(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function dayLabel(ts: number, now = Date.now()): string {
  const diff = Math.round((startOfDay(ts) - startOfDay(now)) / 86400000);
  if (diff === 0) return 'Сьогодні';
  if (diff === -1) return 'Вчора';
  if (diff === 1) return 'Завтра';
  const d = new Date(ts);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function whenLabel(item: AppNotification, now = Date.now()): string {
  const base = `${dayLabel(item.at, now)}, ${clockOf(item.at)}`;
  return item.read ? `${base} · Прочитано` : base;
}

export function agoLabel(ts: number, now = Date.now()): string {
  const minutes = Math.floor((now - ts) / 60000);
  if (minutes < 1) return 'зараз';
  if (minutes < 60) return `${minutes} хв тому`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} год тому`;
  return `${dayLabel(ts, now)}`;
}