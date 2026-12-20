import { authenticatedRequest } from './authService';

type Loose = Record<string, unknown>;

interface ReminderRow {
  id: string;
  taskId: string | null;
  dueAt: number | null;
}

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

function toRow(raw: Loose): ReminderRow | null {
  const id = pick(raw, ['id', 'reminderId']);
  if (typeof id !== 'string' && typeof id !== 'number') return null;
  const task = pick(raw, ['taskId']);
  const due = pick(raw, ['dueAt', 'dueAtUtc', 'dueDate']);
  const parsed = typeof due === 'string' ? Date.parse(due) : NaN;
  return {
    id: String(id),
    taskId: typeof task === 'string' ? task : null,
    dueAt: Number.isFinite(parsed) ? parsed : null,
  };
}

async function listReminders(): Promise<ReminderRow[]> {
  const result: ReminderRow[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const payload = await authenticatedRequest<unknown>(`/api/reminders?page=${page}&pageSize=100`);
    const rows = rowsOf(payload);
    for (const raw of rows) {
      const row = toRow(raw);
      if (row) result.push(row);
    }
    if (rows.length < 100) break;
  }
  return result;
}

export function dueAtOf(date: string, time: string): number | null {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
  const value = new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
  return Number.isFinite(value) ? value : null;
}

function body(taskId: string, dueAt: number): string {
  return JSON.stringify({
    taskId,
    goalId: null,
    habitId: null,
    dueAt: new Date(dueAt).toISOString(),
  });
}

async function removeById(id: string): Promise<void> {
  await authenticatedRequest<unknown>(`/api/reminders/${id}`, { method: 'DELETE' });
}

export async function removeTaskReminders(taskId: string): Promise<void> {
  try {
    const rows = await listReminders();
    await Promise.all(rows.filter((row) => row.taskId === taskId).map((row) => removeById(row.id)));
  } catch {
    return;
  }
}

export async function syncTaskReminder(
  taskId: string,
  date: string,
  time: string,
  done: boolean,
): Promise<void> {
  try {
    const dueAt = dueAtOf(date, time);
    const rows = (await listReminders()).filter((row) => row.taskId === taskId);

    if (done || dueAt === null || dueAt <= Date.now()) {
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
          body: body(taskId, dueAt),
        });
        return;
      } catch {
        await removeById(current.id);
      }
    }

    await authenticatedRequest<unknown>('/api/reminders', {
      method: 'POST',
      body: body(taskId, dueAt),
    });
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
      return !task.done && dueAt !== null && dueAt > now;
    });
    if (upcoming.length === 0) return;

    const known = new Set((await listReminders()).map((row) => row.taskId));
    for (const task of upcoming) {
      if (known.has(task.id)) continue;
      const dueAt = dueAtOf(task.date, task.time);
      if (dueAt === null) continue;
      await authenticatedRequest<unknown>('/api/reminders', {
        method: 'POST',
        body: body(task.id, dueAt),
      });
    }
  } catch {
    return;
  }
}