import { ApiError, authenticatedRequest } from './authService';

export type FocusTargetKind = 'task' | 'goal' | 'none';

export interface FocusTarget {
  kind: FocusTargetKind;
  id: string;
  title: string;
  sphere: string | null;
  categoryId?: number | null;
}

export interface ActiveFocusSession {
  serverId?: string | null;
  startedAt: number;
  pausedAt: number | null;
  pausedTotal: number;
  durationMin: number;
  target: FocusTarget;
}

export interface FocusHistoryRecord {
  id: string;
  serverId?: string | null;
  kind: FocusTargetKind;
  targetId: string;
  title: string;
  sphere: string | null;
  categoryId?: number | null;
  startedAt: string;
  durationMin: number;
  elapsedMin: number;
  status: 'completed' | 'early';
  xp: number;
}

export interface FocusFinishResult {
  record: FocusHistoryRecord;
  synced: boolean;
}

export interface FocusLookup {
  tasks: FocusTarget[];
  goals: FocusTarget[];
}

interface CosmosEvent {
  key: string;
  type: 'goal' | 'focus';
  sourceId: string;
  categoryId: string;
  points: number;
  at: string;
}

type Loose = Record<string, unknown>;

export const NO_FOCUS_TARGET: FocusTarget = {
  kind: 'none',
  id: 'none',
  title: 'Без прив’язки',
  sphere: null,
};

const FOCUS_CHANGED = 'stellora:focus-changed';
const COSMOS_CHANGED = 'stellora:cosmos-changed';
const COSMOS_EVENTS_KEY = 'stellora.cosmos.events.v1';
const SPHERES = [
  'health',
  'study',
  'work',
  'growth',
  'relations',
  'finance',
  'home',
  'hobby',
  'harmony',
];
const CATEGORY_TO_SPHERE: Record<string, string> = {
  Навчання: 'study',
  Робота: 'work',
  'Командна робота': 'work',
  Саморозвиток: 'growth',
  'Здоров’я': 'health',
  "Здоров'я": 'health',
  Особисте: 'harmony',
  Відпочинок: 'hobby',
  Фінанси: 'finance',
  Побут: 'home',
  Стосунки: 'relations',
  Хобі: 'hobby',
  Гармонія: 'harmony',
};
const RESTORE_DURATIONS = [25, 45, 60, 90, 120];
const MAX_RESTORE_AGE_MS = 3 * 60 * 60 * 1000;

export function sphereFromCategoryName(name: string | null | undefined): string | null {
  if (!name) return null;
  return CATEGORY_TO_SPHERE[name] ?? null;
}

export function focusPoints(minutes: number): number {
  return Math.floor(minutes / 25);
}

export function focusScope(): string {
  try {
    const raw = localStorage.getItem('stellora_user');
    if (raw) {
      const user = JSON.parse(raw) as Record<string, string>;
      return user.id || user.email || user.name || 'guest';
    }
  } catch {
    return 'guest';
  }
  return 'guest';
}

const activeKey = () => `stellora:${focusScope()}:focus-active`;
const historyKey = () => `stellora:${focusScope()}:focus-sessions`;
const pendingKey = () => `stellora:${focusScope()}:focus-pending-finish`;

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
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

export function readActiveFocus(): ActiveFocusSession | null {
  const session = readJson<ActiveFocusSession>(activeKey());
  if (
    !session ||
    !Number.isFinite(session.startedAt) ||
    !(session.durationMin > 0) ||
    !session.target
  ) {
    return null;
  }
  return session;
}

function writeActive(session: ActiveFocusSession | null): void {
  writeJson(activeKey(), session);
  window.dispatchEvent(new Event(FOCUS_CHANGED));
}

export function subscribeFocus(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === activeKey()) callback();
  };
  window.addEventListener(FOCUS_CHANGED, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(FOCUS_CHANGED, callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function focusElapsedMs(session: ActiveFocusSession, now: number): number {
  return Math.max(0, (session.pausedAt ?? now) - session.startedAt - session.pausedTotal);
}

function readLocalHistory(): FocusHistoryRecord[] {
  const list = readJson<FocusHistoryRecord[]>(historyKey());
  return Array.isArray(list) ? list : [];
}

function writeLocalHistory(list: FocusHistoryRecord[]): void {
  writeJson(historyKey(), list);
}

function readPending(): string[] {
  const list = readJson<string[]>(pendingKey());
  return Array.isArray(list) ? list : [];
}

function writePending(list: string[]): void {
  writeJson(pendingKey(), list.length > 0 ? list : null);
}

function readCosmosEvents(): CosmosEvent[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COSMOS_EVENTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as CosmosEvent[]) : [];
  } catch {
    return [];
  }
}

export function getLocalFocusPoints(sphere: string): number {
  return readCosmosEvents()
    .filter((event) => event.categoryId === sphere)
    .reduce((sum, event) => sum + event.points, 0);
}

function addCosmosEvent(record: FocusHistoryRecord): void {
  if (!record.sphere || record.xp <= 0 || !SPHERES.includes(record.sphere)) return;
  const events = readCosmosEvents();
  const key = `focus:${record.id}`;
  if (events.some((event) => event.key === key)) return;
  events.push({
    key,
    type: 'focus',
    sourceId: record.id,
    categoryId: record.sphere,
    points: record.xp,
    at: new Date().toISOString(),
  });
  try {
    localStorage.setItem(COSMOS_EVENTS_KEY, JSON.stringify(events));
  } catch {
    return;
  }
}

function readId(payload: unknown): string | null {
  if (typeof payload === 'string' && payload) return payload;
  if (!isRecord(payload)) return null;
  const id = payload.id ?? payload.sessionId;
  return typeof id === 'string' && id ? id : null;
}

function rowId(row: Loose): string | null {
  const id = row.id ?? row.sessionId;
  return typeof id === 'string' && id ? id : null;
}

function rowStartedAt(row: Loose): number {
  const value = pick(row, ['startedAtUtc', 'startedAt', 'createdAtUtc']);
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : 0;
}

function rowEndedAt(row: Loose): number | null {
  const value = pick(row, [
    'finishedAtUtc',
    'endedAtUtc',
    'completedAtUtc',
    'finishedAt',
    'endedAt',
  ]);
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

function isActiveRow(row: Loose): boolean {
  if (rowEndedAt(row) !== null) return false;
  const status = String(row.status ?? '').toLowerCase();
  return !/complet|finish|cancel|stopp|ended|abandon|early/.test(status);
}

function isPausedRow(row: Loose): boolean {
  if (/paus/i.test(String(row.status ?? ''))) return true;
  return pick(row, ['pausedAtUtc', 'pausedAt']) !== undefined;
}

async function listRows(): Promise<Loose[]> {
  const rows: Loose[] = [];
  for (let page = 1; page <= 5; page += 1) {
    const payload = await authenticatedRequest<unknown>(
      `/api/focus-sessions?page=${page}&pageSize=100`,
    );
    const items = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.items)
        ? payload.items
        : [];
    rows.push(...items.filter(isRecord));
    const total = isRecord(payload) ? Number(payload.totalCount) : NaN;
    if (items.length < 100 || !Number.isFinite(total) || rows.length >= total) break;
  }
  return rows;
}

async function fetchRow(id: string): Promise<Loose | null> {
  try {
    const payload = await authenticatedRequest<unknown>(
      `/api/focus-sessions/${encodeURIComponent(id)}`,
    );
    return isRecord(payload) ? payload : null;
  } catch {
    return null;
  }
}

function post(path: string): Promise<unknown> {
  return authenticatedRequest<unknown>(path, { method: 'POST' });
}

let pendingStart: Promise<void> | null = null;
let finishing = false;

async function locateStartedSession(
  target: FocusTarget,
  since: number,
): Promise<string | null> {
  const rows = await listRows();
  const match = rows
    .filter((row) => {
      if (!isActiveRow(row) || rowStartedAt(row) < since - 60_000) return false;
      if (target.kind === 'task') return String(row.taskId ?? '') === target.id;
      if (target.kind === 'goal') return String(row.goalId ?? '') === target.id;
      return !row.taskId && !row.goalId;
    })
    .sort((a, b) => rowStartedAt(b) - rowStartedAt(a))[0];
  return match ? rowId(match) : null;
}

export function startFocus(target: FocusTarget, durationMin: number): ActiveFocusSession {
  const session: ActiveFocusSession = {
    serverId: null,
    startedAt: Date.now(),
    pausedAt: null,
    pausedTotal: 0,
    durationMin,
    target,
  };
  writeActive(session);

  pendingStart = (async () => {
    try {
      const response =
        target.kind === 'none'
          ? await authenticatedRequest<unknown>('/api/focus-sessions/start-standalone', {
              method: 'POST',
            })
          : await authenticatedRequest<unknown>('/api/focus-sessions/start', {
              method: 'POST',
              body: JSON.stringify({
                taskId: target.kind === 'task' ? target.id : null,
                goalId: target.kind === 'goal' ? target.id : null,
              }),
            });
      const serverId =
        readId(response) ?? (await locateStartedSession(target, session.startedAt));
      const current = readActiveFocus();
      if (serverId && current && current.startedAt === session.startedAt) {
        writeActive({ ...current, serverId });
      }
    } catch {
      return;
    }
  })();

  return session;
}

async function mirror(startedAt: number, path: (id: string) => string): Promise<void> {
  if (pendingStart) await pendingStart;
  const current = readActiveFocus();
  const id = current && current.startedAt === startedAt ? current.serverId : null;
  if (!id) return;
  try {
    await post(path(id));
  } catch {
    return;
  }
}

export function pauseFocus(): ActiveFocusSession | null {
  const session = readActiveFocus();
  if (!session || session.pausedAt) return session;
  const next = { ...session, pausedAt: Date.now() };
  writeActive(next);
  void mirror(next.startedAt, (id) => `/api/focus-sessions/${encodeURIComponent(id)}/pause`);
  return next;
}

export function resumeFocus(): ActiveFocusSession | null {
  const session = readActiveFocus();
  if (!session || !session.pausedAt) return session;
  const next = {
    ...session,
    pausedTotal: session.pausedTotal + (Date.now() - session.pausedAt),
    pausedAt: null,
  };
  writeActive(next);
  void mirror(next.startedAt, (id) => `/api/focus-sessions/${encodeURIComponent(id)}/resume`);
  return next;
}

async function sendFinish(id: string): Promise<boolean> {
  try {
    await post(`/api/focus-sessions/${encodeURIComponent(id)}/finish`);
    return true;
  } catch (error) {
    return error instanceof ApiError && error.status >= 400 && error.status < 500;
  }
}

async function flushPending(): Promise<void> {
  const pending = readPending();
  if (pending.length === 0) return;
  const rest: string[] = [];
  for (const id of pending) {
    if (!(await sendFinish(id))) rest.push(id);
  }
  writePending(rest);
}

export async function finishFocus(early: boolean): Promise<FocusFinishResult | null> {
  if (finishing || !readActiveFocus()) return null;
  finishing = true;
  try {
    if (pendingStart) await pendingStart;
    const session = readActiveFocus();
    if (!session) return null;

    const serverId = session.serverId ?? null;
    const elapsedMs = focusElapsedMs(session, Date.now());
    const elapsedMin = early ? Math.floor(elapsedMs / 60000) : session.durationMin;
    const shownMin = early
      ? Math.max(1, Math.round(elapsedMs / 60000))
      : session.durationMin;
    const sphere = session.target.sphere;
    const record: FocusHistoryRecord = {
      id: `${session.startedAt}`,
      serverId,
      kind: session.target.kind,
      targetId: session.target.id,
      title: session.target.title,
      sphere,
      categoryId: session.target.categoryId ?? null,
      startedAt: new Date(session.startedAt).toISOString(),
      durationMin: session.durationMin,
      elapsedMin: shownMin,
      status: early ? 'early' : 'completed',
      xp: sphere ? focusPoints(elapsedMin) : 0,
    };

    writeLocalHistory([record, ...readLocalHistory().filter((item) => item.id !== record.id)]);
    addCosmosEvent(record);
    writeActive(null);

    let synced = false;
    if (serverId) {
      synced = await sendFinish(serverId);
      if (!synced) {
        writePending([...readPending(), serverId]);
      } else {
        await post('/api/cosmos/sync').catch(() => undefined);
      }
    }
    window.dispatchEvent(new Event(COSMOS_CHANGED));
    return { record, synced };
  } finally {
    finishing = false;
  }
}

export async function finishFocusIfExpired(): Promise<FocusFinishResult | null> {
  const session = readActiveFocus();
  if (!session || session.pausedAt) return null;
  if (focusElapsedMs(session, Date.now()) < session.durationMin * 60000) return null;
  return finishFocus(false);
}

function resolveTarget(row: Loose, lookup?: FocusLookup): FocusTarget {
  const taskId = pick(row, ['taskId']);
  const goalId = pick(row, ['goalId']);
  const kind: FocusTargetKind = taskId ? 'task' : goalId ? 'goal' : 'none';
  if (kind === 'none') return NO_FOCUS_TARGET;
  const id = String(kind === 'task' ? taskId : goalId);
  const found = (kind === 'task' ? lookup?.tasks : lookup?.goals)?.find((item) => item.id === id);
  if (found) return found;
  const title = pick(row, ['title', 'taskTitle', 'goalTitle']);
  const categoryId = Number(pick(row, ['categoryId']));
  return {
    kind,
    id,
    title: typeof title === 'string' && title ? title : 'Фокус-сесія',
    sphere: null,
    categoryId: Number.isFinite(categoryId) ? categoryId : null,
  };
}

function mapFinishedRow(row: Loose, lookup?: FocusLookup): FocusHistoryRecord | null {
  const id = rowId(row);
  const startedAt = rowStartedAt(row);
  const endedAt = rowEndedAt(row);
  if (!id || !startedAt || endedAt === null) return null;

  const target = resolveTarget(row, lookup);
  const secondsValue = pick(row, [
    'elapsedSeconds',
    'focusedSeconds',
    'durationSeconds',
    'actualSeconds',
  ]);
  const minutesValue = pick(row, [
    'elapsedMinutes',
    'focusedMinutes',
    'durationMinutes',
    'actualMinutes',
  ]);
  const pausedSeconds = Number(pick(row, ['pausedDurationSeconds', 'pausedSeconds']) ?? 0);
  const elapsedSec =
    secondsValue !== undefined
      ? Number(secondsValue)
      : minutesValue !== undefined
        ? Number(minutesValue) * 60
        : Math.max(
            0,
            (endedAt - startedAt) / 1000 - (Number.isFinite(pausedSeconds) ? pausedSeconds : 0),
          );
  const safeSec = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const elapsedMin = Math.max(1, Math.round(safeSec / 60));
  const planned = Number(pick(row, ['plannedMinutes', 'plannedDurationMinutes']) ?? 0);
  const durationMin =
    planned > 0
      ? planned
      : (RESTORE_DURATIONS.find((d) => d * 60 >= safeSec - 5 && d * 60 <= safeSec + 90) ??
        elapsedMin);
  const early = safeSec < durationMin * 60 - 90;
  const xpValue = pick(row, ['points', 'pointsAwarded', 'xp', 'earnedPoints']);

  return {
    id,
    serverId: id,
    kind: target.kind,
    targetId: target.id,
    title: target.title,
    sphere: target.sphere,
    categoryId: target.categoryId ?? null,
    startedAt: new Date(startedAt).toISOString(),
    durationMin,
    elapsedMin,
    status: early ? 'early' : 'completed',
    xp:
      xpValue !== undefined
        ? Number(xpValue)
        : target.sphere
          ? focusPoints(Math.floor(safeSec / 60))
          : 0,
  };
}

export async function loadFocusHistory(lookup?: FocusLookup): Promise<FocusHistoryRecord[]> {
  const local = readLocalHistory();
  let server: FocusHistoryRecord[] = [];
  try {
    server = (await listRows())
      .map((row) => mapFinishedRow(row, lookup))
      .filter((record): record is FocusHistoryRecord => record !== null);
  } catch {
    server = [];
  }
  const known = new Set(local.flatMap((item) => [item.id, item.serverId ?? '']));
  const merged = [...local, ...server.filter((item) => !known.has(item.id))];
  return merged.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}

export async function reconcileFocus(lookup?: FocusLookup): Promise<ActiveFocusSession | null> {
  await flushPending();
  const local = readActiveFocus();

  if (local?.serverId) {
    const row = await fetchRow(local.serverId);
    if (row && !isActiveRow(row) && !finishing) {
      writeActive(null);
      return null;
    }
    return local;
  }

  if (local) {
    try {
      const serverId = await locateStartedSession(local.target, local.startedAt);
      const current = readActiveFocus();
      if (serverId && current && current.startedAt === local.startedAt && !current.serverId) {
        writeActive({ ...current, serverId });
      }
    } catch {
      return local;
    }
    return readActiveFocus();
  }

  let rows: Loose[];
  try {
    rows = await listRows();
  } catch {
    return null;
  }

  const excluded = new Set([
    ...readPending(),
    ...readLocalHistory().map((item) => item.serverId ?? ''),
  ]);
  const now = Date.now();
  const row = rows
    .filter((item) => {
      const id = rowId(item);
      return (
        id !== null &&
        !excluded.has(id) &&
        isActiveRow(item) &&
        now - rowStartedAt(item) < MAX_RESTORE_AGE_MS
      );
    })
    .sort((a, b) => rowStartedAt(b) - rowStartedAt(a))[0];
  if (!row) return null;

  const startedAt = rowStartedAt(row);
  const elapsedMs = now - startedAt;
  const durationMin =
    RESTORE_DURATIONS.find((d) => d * 60000 > elapsedMs) ??
    RESTORE_DURATIONS[RESTORE_DURATIONS.length - 1];
  const pausedValue = pick(row, ['pausedAtUtc', 'pausedAt']);
  const pausedTime = typeof pausedValue === 'string' ? Date.parse(pausedValue) : NaN;
  const restored: ActiveFocusSession = {
    serverId: rowId(row),
    startedAt,
    pausedAt: isPausedRow(row) ? (Number.isFinite(pausedTime) ? pausedTime : now) : null,
    pausedTotal: 0,
    durationMin,
    target: resolveTarget(row, lookup),
  };
  writeActive(restored);
  return restored;
}