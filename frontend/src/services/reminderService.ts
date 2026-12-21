import { authenticatedRequest } from './authService';
import { focusScope } from './focusService';

type Loose = Record<string, unknown>;

export type ReminderKind = 'task' | 'goal' | 'habit';
export type ReminderMode = 'custom' | 'off';

export interface ReminderInfo {
  id: string;
  kind: ReminderKind;
  entityId: string;
  dueAt: number;
}

export interface HabitReminderConfig {
  time: string;
  days: boolean[];
}

interface ReminderRow {
  id: string;
  taskId: string | null;
  goalId: string | null;
  habitId: string | null;
  dueAt: number | null;
}

const FIELD = { task: 'taskId', goal: 'goalId', habit: 'habitId' } as const;
const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

function isRecord(value: unknown): value is Loose {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function pick(row: Loose, keys: string[]): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key];
  }
  return undefined;
}

function rowsOf(data: unknown): Loose[] {
  const list = Array.isArray(data)
    ? data
    : isRecord(data)
      ? pick(data, ['items', 'data', 'results', 'reminders', 'value'])
      : null;
  return Array.isArray(list) ? list.filter(isRecord) : [];
}

function idOf(raw: Loose, key: string): string | null {
  const value = raw[key];
  return typeof value === 'string' && value ? value : null;
}

function toRow(raw: Loose): ReminderRow | null {
  const id = pick(raw, ['id', 'reminderId']);
  if (typeof id !== 'string' && typeof id !== 'number') return null;
  const due = pick(raw, ['dueAt', 'dueAtUtc', 'dueDate']);
  const parsed = typeof due === 'string' ? Date.parse(due) : NaN;
  return {
    id: String(id),
    taskId: idOf(raw, 'taskId'),
    goalId: idOf(raw, 'goalId'),
    habitId: idOf(raw, 'habitId'),
    dueAt: Number.isFinite(parsed) ? parsed : null,
  };
}

async function listReminders(): Promise<ReminderRow[]> {
  const result: ReminderRow[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const payload = await authenticatedRequest<unknown>(
      `/api/reminders?page=${page}&pageSize=${PAGE_SIZE}`,
    );
    const rows = rowsOf(payload);
    for (const raw of rows) {
      const row = toRow(raw);
      if (row) result.push(row);
    }
    if (rows.length < PAGE_SIZE) break;
  }
  return result;
}

function storeKey(name: string): string {
  return `stellora:${focusScope()}:${name}`;
}

function readStore<T extends Loose>(name: string): T {
  try {
    const raw = localStorage.getItem(storeKey(name));
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isRecord(parsed) ? (parsed as T) : ({} as T);
  } catch {
    return {} as T;
  }
}

function writeStore(name: string, value: Loose): void {
  try {
    localStorage.setItem(storeKey(name), JSON.stringify(value));
  } catch {
    return;
  }
}

export function reminderMode(kind: ReminderKind, entityId: string): ReminderMode | null {
  const value = readStore<Record<string, string>>('reminder-modes')[`${kind}:${entityId}`];
  return value === 'custom' || value === 'off' ? value : null;
}

function setReminderMode(kind: ReminderKind, entityId: string, mode: ReminderMode | null): void {
  const modes = readStore<Record<string, string>>('reminder-modes');
  if (mode) modes[`${kind}:${entityId}`] = mode;
  else delete modes[`${kind}:${entityId}`];
  writeStore('reminder-modes', modes);
}

function setLastDue(kind: ReminderKind, entityId: string, dueAt: number | null): void {
  const all = readStore<Record<string, number>>('reminder-last');
  if (dueAt === null) delete all[`${kind}:${entityId}`];
  else all[`${kind}:${entityId}`] = dueAt;
  writeStore('reminder-last', all);
}

export function lastReminderDue(kind: ReminderKind, entityId: string): number | null {
  const value = readStore<Record<string, unknown>>('reminder-last')[`${kind}:${entityId}`];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function readHabitConfig(habitId: string): HabitReminderConfig | null {
  const raw = readStore<Record<string, unknown>>('habit-reminders')[habitId];
  if (!isRecord(raw)) return null;
  const time = raw.time;
  const days = raw.days;
  if (typeof time !== 'string' || !Array.isArray(days) || days.length !== 7) return null;
  return { time, days: days.map(Boolean) };
}

export function writeHabitConfig(habitId: string, config: HabitReminderConfig | null): void {
  const all = readStore<Record<string, unknown>>('habit-reminders');
  if (config) all[habitId] = config;
  else delete all[habitId];
  writeStore('habit-reminders', all);
}

const pad = (value: number) => String(value).padStart(2, '0');

export function isoOf(ts: number): string {
  const date = new Date(ts);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function clockOf(ts: number): string {
  const date = new Date(ts);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function dmyOf(iso: string): string {
  const [year, month, day] = iso.split('-');
  return year && month && day ? `${day}.${month}.${year}` : '';
}

export function stampOf(ts: number): string {
  return `${dmyOf(isoOf(ts))} о ${clockOf(ts)}`;
}

export function dueAtOf(date: string, time: string): number | null {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
  const value = new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
  return Number.isFinite(value) ? value : null;
}

export function nextHabitDue(time: string, days: boolean[], from = Date.now()): number | null {
  const start = new Date(from);
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const weekday = (day.getDay() + 6) % 7;
    if (!days[weekday]) continue;
    const candidate = dueAtOf(isoOf(day.getTime()), time);
    if (candidate !== null && candidate > from) return candidate;
  }
  return null;
}

export function habitSummary(time: string, days: boolean[]): string {
  if (days.every(Boolean)) return `Щодня о ${time}`;
  const names = DAY_NAMES.filter((_, index) => days[index]);
  return `${names.join(', ')} о ${time}`;
}

function body(kind: ReminderKind, entityId: string, dueAt: number): string {
  return JSON.stringify({
    taskId: kind === 'task' ? entityId : null,
    goalId: kind === 'goal' ? entityId : null,
    habitId: kind === 'habit' ? entityId : null,
    dueAt: new Date(dueAt).toISOString(),
  });
}

async function removeById(id: string): Promise<void> {
  await authenticatedRequest<unknown>(`/api/reminders/${id}`, { method: 'DELETE' });
}

async function createReminder(kind: ReminderKind, entityId: string, dueAt: number): Promise<void> {
  await authenticatedRequest<unknown>('/api/reminders', {
    method: 'POST',
    body: body(kind, entityId, dueAt),
  });
}

export async function findReminder(
  kind: ReminderKind,
  entityId: string,
): Promise<ReminderInfo | null> {
  const now = Date.now();
  const rows = (await listReminders()).filter(
    (row) => row[FIELD[kind]] === entityId && row.dueAt !== null,
  );
  if (rows.length === 0) return null;
  const upcoming = rows
    .filter((row) => (row.dueAt as number) > now)
    .sort((a, b) => (a.dueAt as number) - (b.dueAt as number));
  const chosen =
    upcoming[0] ?? [...rows].sort((a, b) => (b.dueAt as number) - (a.dueAt as number))[0];
  return { id: chosen.id, kind, entityId, dueAt: chosen.dueAt as number };
}

export async function saveReminder(
  kind: ReminderKind,
  entityId: string,
  dueAt: number,
  existingId?: string,
): Promise<void> {
  const rows = (await listReminders()).filter((row) => row[FIELD[kind]] === entityId);
  const keep = existingId ?? rows[0]?.id;
  await Promise.all(rows.filter((row) => row.id !== keep).map((row) => removeById(row.id)));

  if (keep) {
    try {
      await authenticatedRequest<unknown>(`/api/reminders/${keep}`, {
        method: 'PUT',
        body: body(kind, entityId, dueAt),
      });
      setReminderMode(kind, entityId, 'custom');
      setLastDue(kind, entityId, dueAt);
      return;
    } catch {
      await removeById(keep);
    }
  }

  await createReminder(kind, entityId, dueAt);
  setReminderMode(kind, entityId, 'custom');
  setLastDue(kind, entityId, dueAt);
}

export async function disableReminder(kind: ReminderKind, entityId: string): Promise<void> {
  const rows = (await listReminders()).filter((row) => row[FIELD[kind]] === entityId);
  await Promise.all(rows.map((row) => removeById(row.id)));
  setReminderMode(kind, entityId, 'off');
  setLastDue(kind, entityId, null);
  if (kind === 'habit') writeHabitConfig(entityId, null);
}

export async function rollHabitReminders(): Promise<void> {
  try {
    const ids = Object.keys(readStore<Record<string, unknown>>('habit-reminders'));
    if (ids.length === 0) return;
    const rows = await listReminders();
    const now = Date.now();
    for (const habitId of ids) {
      const config = readHabitConfig(habitId);
      if (!config) continue;
      const hasFuture = rows.some(
        (row) => row.habitId === habitId && row.dueAt !== null && row.dueAt > now,
      );
      if (hasFuture) continue;
      const due = nextHabitDue(config.time, config.days);
      if (due !== null) await createReminder('habit', habitId, due);
    }
  } catch {
    return;
  }
}

export async function clearReminders(kind: ReminderKind, entityId: string): Promise<void> {
  try {
    const rows = await listReminders();
    await Promise.all(
      rows.filter((row) => row[FIELD[kind]] === entityId).map((row) => removeById(row.id)),
    );
    setReminderMode(kind, entityId, null);
    setLastDue(kind, entityId, null);
    if (kind === 'habit') writeHabitConfig(entityId, null);
  } catch {
    return;
  }
}

export function removeTaskReminders(taskId: string): Promise<void> {
  return clearReminders('task', taskId);
}

export async function syncTaskReminder(
  taskId: string,
  date: string,
  time: string,
  done: boolean,
): Promise<void> {
  try {
    const mode = reminderMode('task', taskId);
    const dueAt = dueAtOf(date, time);
    const rows = (await listReminders()).filter((row) => row.taskId === taskId);

    if (done) {
      await Promise.all(rows.map((row) => removeById(row.id)));
      return;
    }
    if (mode) return;

    if (dueAt === null || dueAt <= Date.now()) {
      await Promise.all(rows.map((row) => removeById(row.id)));
      return;
    }

    const [current, ...extra] = rows;
    await Promise.all(extra.map((row) => removeById(row.id)));

    if (current) {
      if (current.dueAt === dueAt) return;
      try {
        await authenticatedRequest<unknown>(`/api/reminders/${current.id}`, {
          method: 'PUT',
          body: body('task', taskId, dueAt),
        });
        return;
      } catch {
        await removeById(current.id);
      }
    }

    await createReminder('task', taskId, dueAt);
  } catch {
    return;
  }
}

export async function ensureTaskReminders(
  tasks: { id: string; date: string; time: string; done: boolean }[],
): Promise<void> {
  try {
    const now = Date.now();
    const upcoming = tasks.filter((task) => {
      const dueAt = dueAtOf(task.date, task.time);
      return !task.done && dueAt !== null && dueAt > now && !reminderMode('task', task.id);
    });
    if (upcoming.length === 0) return;

    const known = new Set((await listReminders()).map((row) => row.taskId));
    for (const task of upcoming) {
      if (known.has(task.id)) continue;
      const dueAt = dueAtOf(task.date, task.time);
      if (dueAt === null) continue;
      await createReminder('task', task.id, dueAt);
    }
  } catch {
    return;
  }
}