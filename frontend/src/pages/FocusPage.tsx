import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNotifications } from '../components/useNotifications';
import './FocusPage.css';
import logoIcon from '../assets/icons/logo.svg';
import { authenticatedRequest } from '../services/authService';
import { fetchAllGoals, fetchAllTasks } from '../services/homeService';
import {
  finishFocus,
  getLocalFocusPoints,
  loadFocusHistory,
  pauseFocus,
  readActiveFocus,
  reconcileFocus,
  resumeFocus,
  startFocus,
  subscribeFocus,
  type ActiveFocusSession as ActiveSession,
  type FocusHistoryRecord as SessionRecord,
  type FocusTarget as Target,
} from '../services/focusService';
import { uk } from '../locales/uk';

type NavId =
  | 'home'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'daily'
  | 'profile';

const CATEGORIES: { id: string; name: string }[] = [
  { id: 'health', name: uk.categories.health },
  { id: 'study', name: uk.categories.study },
  { id: 'work', name: uk.categories.work },
  { id: 'growth', name: uk.categories.growth },
  { id: 'relations', name: uk.categories.relations },
  { id: 'finance', name: uk.categories.finance },
  { id: 'home', name: uk.categories.home },
  { id: 'hobby', name: uk.categories.hobby },
  { id: 'harmony', name: uk.categories.harmony },
];

const STARS_PER_CONSTELLATION = 30;
const POINTS_PER_STAR = 5;
const MAX_XP = STARS_PER_CONSTELLATION * POINTS_PER_STAR;

interface ConstellationProgress {
  categoryId: string;
  progress: number;
  litStars: number;
  starCount: number;
  pointsToNext: number;
  status: 'active' | 'completed';
}

const pointsFor = (_type: 'focus', minutes: number) => Math.floor(minutes / 25);

type IconName = 'home' | 'goals' | 'planner' | 'habits' | 'focus' | 'space' | 'statistics' | 'daily' | 'user';
type Tab = 'timer' | 'history';
type Phase = 'idle' | 'running' | 'paused' | 'completed';
type TargetKind = Target['kind'];

interface CompletedInfo {
  record: SessionRecord;
  progress: ConstellationProgress | null;
}

interface FocusProps {
  onNavigate?: (id: NavId) => void;
}

const DURATIONS = [25, 45, 60] as const;

const SPHERE_DOT: Record<string, string> = {
  health: '#9FD67A',
  study: '#B06CF5',
  work: '#E0675A',
  growth: '#D27DD5',
  relations: '#E58AD8',
  finance: '#E38A78',
  home: '#B9DC8C',
  hobby: '#8A90E7',
  harmony: '#6CC8F2',
};

const CATEGORY_TO_SPHERE: Record<string, string> = {
  [uk.categories.study]: 'study',
  [uk.categories.work]: 'work',
  [uk.categories.teamWork]: 'work',
  [uk.categories.growth]: 'growth',
  [uk.categories.health]: 'health',
  'Здоров\'я': 'health',
  [uk.categories.harmony]: 'harmony',
  'Особисте': 'harmony',
  'Відпочинок': 'hobby',
  [uk.categories.finance]: 'finance',
  [uk.categories.home]: 'home',
  [uk.categories.relations]: 'relations',
  [uk.categories.hobby]: 'hobby',
};

const NONE_TARGET: Target = { kind: 'none', id: 'none', title: uk.focus.noTarget, sphere: null };

const NAV_ITEMS: { id: NavId; label: string; icon: IconName }[] = [
  { id: 'home', label: uk.navigation.home, icon: 'home' },
  { id: 'goals', label: uk.navigation.goals, icon: 'goals' },
  { id: 'planner', label: uk.navigation.planner, icon: 'planner' },
  { id: 'habits', label: uk.navigation.habits, icon: 'habits' },
  { id: 'focus', label: uk.navigation.focus, icon: 'focus' },
  { id: 'space', label: uk.navigation.space, icon: 'space' },
  { id: 'statistics', label: uk.navigation.statistics, icon: 'statistics' },
  { id: 'daily', label: uk.navigation.diary, icon: 'daily' },
];

const CUT = { stroke: '#0b0b29' } as const;

const NAV_ICONS: Record<IconName, ReactNode> = {
  home: <path d="M12 2.5 2.5 10.5V21a1 1 0 0 0 1 1H9v-6h6v6h5.5a1 1 0 0 0 1-1V10.5z" fill="currentColor" stroke="none" />,
  goals: (
    <>
      <path d="M2 4h7a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H2z" fill="currentColor" stroke="none" />
      <path d="M22 4h-7a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H22z" fill="currentColor" stroke="none" />
    </>
  ),
  planner: (
    <>
      <path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" />
      <path d="M8 11h8M8 15.5h8" style={CUT} />
    </>
  ),
  habits: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="m8 12.5 2.8 2.8L16 9.5" style={CUT} strokeWidth="2.2" />
    </>
  ),
  focus: (
    <>
      <path d="M21.2 15.9A10 10 0 1 1 8 2.8" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" fill="currentColor" />
    </>
  ),
  space: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="currentColor" stroke="none" />,
  statistics: (
    <>
      <rect x="3" y="12" width="4" height="9" rx="1" fill="currentColor" stroke="none" />
      <rect x="10" y="3" width="4" height="18" rx="1" fill="currentColor" stroke="none" />
      <rect x="17" y="8" width="4" height="13" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  daily: (
    <>
      <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
      <path d="M8 2.5v4M16 2.5v4" />
      <path d="m8.8 13.2 2.4 2.4 4.2-4.4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
      <path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill="currentColor" stroke="none" />
    </>
  ),
};

function NavIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {NAV_ICONS[name]}
    </svg>
  );
}

const SPARKLE_PATH = 'M12 0C12.7 7.4 16.6 11.3 24 12C16.6 12.7 12.7 16.6 12 24C11.3 16.6 7.4 12.7 0 12C7.4 11.3 11.3 7.4 12 0Z';

function Sparkle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={SPARKLE_PATH} fill="currentColor" />
    </svg>
  );
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 13 14" aria-hidden="true" focusable="false">
      <path d="M1.9 1.6v10.8a.6.6 0 0 0 .9.5l8.6-5.4a.6.6 0 0 0 0-1L2.8 1.1a.6.6 0 0 0-.9.5z" fill="#fff" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 14" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="4" height="14" rx="1" fill="#fff" />
      <rect x="8" y="0" width="4" height="14" rx="1" fill="#fff" />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="12" height="12" rx="2.5" fill="#FF7A92" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 1.5v13M1.5 8h13" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon({ className, open }: { className?: string; open?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 14 8" aria-hidden="true" focusable="false">
      <path d={open ? 'M1 7l6-5.5L13 7' : 'M1 1l6 5.5L13 1'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon({ className, color = '#C98CF8', width = 2.2 }: { className?: string; color?: string; width?: number }) {
  return (
    <svg className={className} viewBox="0 0 14 10" aria-hidden="true" focusable="false">
      <path d="M1.2 5.2 5 8.8 12.8 1.2" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 13 16" aria-hidden="true" focusable="false">
      <rect x="1" y="6" width="11" height="9" rx="2" fill="rgba(143,134,176,0.25)" stroke="#8F86B0" strokeWidth="1.87" />
      <path d="M3.6 6V4.4a2.9 2.9 0 0 1 5.8 0V6" fill="none" stroke="#8F86B0" strokeWidth="1.87" strokeLinecap="round" />
    </svg>
  );
}

function TimerTabIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 9.5v4.2l2.4 1.6M9.5 2.8h5M12 2.8v3.2M18.6 6.4l1.6-1.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HistoryTabIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 14 12" aria-hidden="true" focusable="false">
      <path d="M1 1h12M1 6h12M1 11h7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 34 30" aria-hidden="true" focusable="false">
      <path d="M17 3.2 31 27.2H3z" fill="none" stroke="#F5A31A" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M17 12v8" fill="none" stroke="#F5A31A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="17" cy="23.6" r="1.6" fill="#F5A31A" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" fill="none" stroke="#B7AEDB" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 52 52" aria-hidden="true" focusable="false">
      <circle cx="26" cy="26" r="24.5" fill="none" stroke="#C7A6FF" strokeWidth="3" />
      <path d="M26 13v13.5l8.5 5" fill="none" stroke="#C7A6FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARFIELD = (() => {
  const rnd = mulberry(1254);
  return Array.from({ length: 150 }, () => {
    const x = rnd() * 700;
    const y = rnd() * 680;
    const r = 0.35 + rnd() * rnd() * 1.3;
    const o = 0.18 + rnd() * 0.62;
    const tint = rnd() > 0.78 ? '#CDB8FF' : '#FFFFFF';
    return { x, y, r, o, tint };
  });
})();

function Starfield() {
  return (
    <svg className="focus-stars" viewBox="0 0 700 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {STARFIELD.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.tint} opacity={s.o} />
      ))}
    </svg>
  );
}

interface RingProps {
  variant: 'timer' | 'done';
  fraction: number;
}

function polar(cx: number, cy: number, r: number, frac: number) {
  const a = frac * Math.PI * 2;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

function arcPath(cx: number, cy: number, r: number, frac: number): string {
  const f = Math.min(Math.max(frac, 0), 0.99999);
  const s = polar(cx, cy, r, 0);
  const e = polar(cx, cy, r, f);
  return `M${s.x.toFixed(2)} ${s.y.toFixed(2)}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

function Ring({ variant, fraction }: RingProps) {
  const done = variant === 'done';
  const cx = 350;
  const cy = done ? 226 : 300;
  const glow = done ? 197 : 244;
  const disk = done ? 134 : 187;
  const track = done ? 151 : 201;
  const trackW = done ? 16 : 18;
  const arcR = done ? 151 : 209.5;
  const arcW = done ? 16 : 18;
  const tickR = done ? 187 : 236;
  const showArc = done || fraction > 0.002;
  const frac = done ? 0.99999 : fraction;
  const knob = !done && fraction > 0.002 ? polar(cx, cy, arcR, fraction) : null;
  const sparkle = done ? null : { x: cx, y: 88 };

  return (
    <svg className="focus-ring" viewBox="0 0 700 680" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="focus-arc-run" gradientUnits="userSpaceOnUse" x1="470" y1="110" x2="230" y2="490">
          <stop offset="0" stopColor="#BB46EB" />
          <stop offset="0.85" stopColor="#6B33E7" />
        </linearGradient>
        <linearGradient id="focus-arc-done" gradientUnits="userSpaceOnUse" x1="350" y1="380" x2="350" y2="72">
          <stop offset="0" stopColor="#22D38A" />
          <stop offset="0.4" stopColor="#2FBFA0" />
          <stop offset="0.75" stopColor="#4F86E6" />
          <stop offset="1" stopColor="#7B5CF5" />
        </linearGradient>
        <filter id="focus-blur-22" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="focus-blur-59" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="59" />
        </filter>
        <filter id="focus-blur-2" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <circle cx={cx} cy={cy} r={glow} fill="#7D4DFF" opacity="0.08" filter="url(#focus-blur-22)" />
      {!done && <circle cx={cx} cy={cy} r={glow} fill="#C4B1F8" opacity="0.08" filter="url(#focus-blur-59)" />}
      <circle cx={cx} cy={cy} r={disk} fill="rgba(15,10,36,0.75)" stroke="#2E2552" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={track} fill="none" stroke="#2A2250" strokeWidth={trackW} />
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        const a = (i / 60) * Math.PI * 2;
        const len = major ? 9 : 5;
        const x1 = cx + tickR * Math.sin(a);
        const y1 = cy - tickR * Math.cos(a);
        const x2 = cx + (tickR - len) * Math.sin(a);
        const y2 = cy - (tickR - len) * Math.cos(a);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="rgb(183,156,255)"
            strokeOpacity={major ? 0.5 : 0.22}
            strokeWidth={major ? 1.6 : 1}
            strokeLinecap="round"
          />
        );
      })}
      {showArc && done && (
        <circle cx={cx} cy={cy} r={arcR} fill="none" stroke="url(#focus-arc-done)" strokeWidth={arcW} opacity="0.25" filter="url(#focus-blur-2)" />
      )}
      {showArc && done && <circle cx={cx} cy={cy} r={arcR} fill="none" stroke="url(#focus-arc-done)" strokeWidth={arcW} />}
      {showArc && !done && (
        <path d={arcPath(cx, cy, arcR, frac)} fill="none" stroke="url(#focus-arc-run)" strokeWidth={arcW} strokeLinecap="round" />
      )}
      {sparkle && (
        <path
          d={SPARKLE_PATH}
          fill="#E7D6FF"
          transform={`translate(${sparkle.x - 12.5} ${sparkle.y - 12.5}) scale(1.0417)`}
        />
      )}
      {knob && (
        <>
          <circle cx={knob.x} cy={knob.y} r="13.5" fill="#fff" />
          <circle cx={knob.x} cy={knob.y} r="6.5" fill="#C84CF2" />
        </>
      )}
    </svg>
  );
}

function sphereOf(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  if (CATEGORY_TO_SPHERE[value]) return CATEGORY_TO_SPHERE[value];
  if (CATEGORIES.some((c) => c.id === value)) return value;
  const byName = CATEGORIES.find((c) => c.name === value || c.name.replace(/'/g, '’') === value);
  return byName ? byName.id : null;
}

interface ApiCategory {
  id: number;
  code: string;
  name: string;
}

interface ApiItem {
  id: string;
  title?: string | null;
  categoryId?: number;
  status?: string | number | null;
  completedAtUtc?: string | null;
}

interface ApiCosmosConstellation {
  status?: string;
  starCount?: number;
  unlockedStars?: number;
  requiredPoints?: number;
  progressValue?: number;
}

interface ApiCosmos {
  categories?: { categoryId: number; code: string; name: string; constellations?: ApiCosmosConstellation[] }[];
}

function sphereFromCategory(id: number | undefined, cats: ApiCategory[]): string | null {
  const c = cats.find((x) => Number(x.id) === id);
  if (!c) return null;
  return sphereOf(String(c.code).toLowerCase()) ?? sphereOf(c.name);
}

const isOpen = (i: ApiItem) => !i.completedAtUtc && !/complet|cancel|done/i.test(String(i.status ?? ''));

function toTarget(i: ApiItem, kind: TargetKind, cats: ApiCategory[]): Target {
  return {
    kind,
    id: String(i.id),
    title: String(i.title ?? ''),
    sphere: sphereFromCategory(i.categoryId, cats),
    categoryId: i.categoryId ?? null,
  };
}

function toTargets(items: ApiItem[], kind: TargetKind, cats: ApiCategory[]): Target[] {
  return items.filter((i) => i.title && isOpen(i)).map((i) => toTarget(i, kind, cats));
}

function apiProgress(cosmos: ApiCosmos, sphere: string, extra: number): ConstellationProgress | null {
  const cat = cosmos.categories?.find((c) => sphereOf(String(c.code).toLowerCase()) === sphere || sphereOf(c.name) === sphere);
  const list = cat?.constellations ?? [];
  const cur = list.find((c) => !/complet/i.test(String(c.status ?? ''))) ?? list[list.length - 1];
  if (!cur) return null;
  const starCount = cur.starCount || STARS_PER_CONSTELLATION;
  const per = cur.requiredPoints && starCount ? cur.requiredPoints / starCount : POINTS_PER_STAR;
  const max = cur.requiredPoints || starCount * per;
  const value = Math.min((cur.progressValue ?? 0) + extra, max);
  const lit = extra > 0 || cur.unlockedStars === undefined ? Math.floor(value / per) : cur.unlockedStars;
  return {
    categoryId: sphere,
    progress: value,
    litStars: Math.min(lit, starCount),
    starCount,
    pointsToNext: Math.max(1, Math.round(per - (value % per))),
    status: value >= max || /complet/i.test(String(cur.status ?? '')) ? 'completed' : 'active',
  };
}

function localProgress(sphere: string): ConstellationProgress {
  const progress = Math.min(getLocalFocusPoints(sphere), MAX_XP);
  return {
    categoryId: sphere,
    progress,
    litStars: Math.floor(progress / POINTS_PER_STAR),
    starCount: STARS_PER_CONSTELLATION,
    pointsToNext: POINTS_PER_STAR - (progress % POINTS_PER_STAR),
    status: progress >= MAX_XP ? 'completed' : 'active',
  };
}

async function loadProgress(sphere: string): Promise<ConstellationProgress> {
  try {
    const cosmos = await authenticatedRequest<ApiCosmos>('/api/cosmos');
    return apiProgress(cosmos, sphere, getLocalFocusPoints(sphere)) ?? localProgress(sphere);
  } catch {
    return localProgress(sphere);
  }
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const fmtClock = (sec: number) => `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;

const fmtHm = (ms: number) => {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
};

const sameDay = (iso: string) => {
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
};

function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const sphereName = (id: string | null) => (id ? CATEGORIES.find((c) => c.id === id)?.name ?? '' : '');

const kindLabel = (k: TargetKind) => (k === 'goal' ? uk.navigation.goals : uk.common.tasks);

const subtitleOf = (kind: TargetKind, sphere: string | null) =>
  kind === 'none' ? uk.focus.independentSession : `${kindLabel(kind)} · ${sphereName(sphere)}`;

function Dot({ sphere, kind, size = 12 }: { sphere: string | null; kind: TargetKind; size?: number }) {
  if (kind === 'none' || !sphere) {
    return <span className="focus-dot is-none" style={{ width: size, height: size }} />;
  }
  return <span className="focus-dot" style={{ width: size, height: size, background: SPHERE_DOT[sphere] ?? '#B06CF5' }} />;
}

function tint(sphere: string | null): string {
  const c = sphere ? SPHERE_DOT[sphere] ?? '#B06CF5' : '#6F679A';
  const n = parseInt(c.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0.18)`;
}

export default function FocusPage({ onNavigate }: FocusProps) {
  const { notifyError } = useNotifications();
  const initial = useMemo(() => readActiveFocus(), []);
  const [tab, setTab] = useState<Tab>('timer');
  const [phase, setPhase] = useState<Phase>(initial ? (initial.pausedAt ? 'paused' : 'running') : 'idle');
  const [duration, setDuration] = useState<number>(initial?.durationMin ?? 25);
  const [{ tasks, goals }, setTargets] = useState<{ tasks: Target[]; goals: Target[] }>({ tasks: [], goals: [] });
  const [target, setTarget] = useState<Target>(initial?.target ?? NONE_TARGET);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [session, setSession] = useState<ActiveSession | null>(initial);
  const [now, setNow] = useState(() => Date.now());
  const [history, setHistory] = useState<SessionRecord[]>([]);
  const [targetsError, setTargetsError] = useState('');
  const [done, setDone] = useState<CompletedInfo | null>(null);

  const finishing = useRef(false);
  const lookupRef = useRef<{ tasks: Target[]; goals: Target[] }>({ tasks: [], goals: [] });
  const selectRef = useRef<HTMLDivElement | null>(null);

  const applySession = useCallback((next: ActiveSession | null) => {
    if (!next && finishing.current) return;
    setSession(next);
    if (next) {
      setDuration(next.durationMin);
      setTarget(next.target);
      setNow(Date.now());
      setPhase(next.pausedAt ? 'paused' : 'running');
    } else {
      setPhase((current) => (current === 'running' || current === 'paused' ? 'idle' : current));
      setDuration((current) => (DURATIONS.some((d) => d === current) ? current : 25));
    }
  }, []);

  useEffect(() => subscribeFocus(() => applySession(readActiveFocus())), [applySession]);

  const refreshTargets = useCallback(async () => {
    try {
      const [cats, rawTasks, rawGoals] = await Promise.all([
        authenticatedRequest<ApiCategory[]>('/api/categories'),
        fetchAllTasks(),
        fetchAllGoals({ pageSize: 100 }).then((page) => page.items),
      ]);
      const next = { tasks: toTargets(rawTasks, 'task', cats), goals: toTargets(rawGoals, 'goal', cats) };
      lookupRef.current = {
        tasks: rawTasks.map((i) => toTarget(i, 'task', cats)),
        goals: rawGoals.map((i) => toTarget(i, 'goal', cats)),
      };
      setTargets(next);
      setTargetsError('');
      if (!readActiveFocus()) {
        setTarget((cur) => {
          const all = [...next.tasks, ...next.goals];
          if (cur.kind !== 'none' && all.some((t) => t.id === cur.id && t.kind === cur.kind)) return cur;
          return next.tasks[0] ?? next.goals[0] ?? NONE_TARGET;
        });
      }
    } catch (error) {
      setTargetsError(
        error instanceof Error ? error.message : 'Не вдалося завантажити завдання та цілі.',
      );
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    setHistory(await loadFocusHistory(lookupRef.current));
  }, []);

  useEffect(() => {
    void refreshTargets()
      .then(() => reconcileFocus(lookupRef.current))
      .then(() => {
        applySession(readActiveFocus());
        return refreshHistory();
      });
    const refresh = () => void refreshTargets();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refreshTargets, refreshHistory, applySession]);

  useEffect(() => {
    if (phase !== 'running') return undefined;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const elapsedMs = session ? Math.max(0, (session.pausedAt ?? now) - session.startedAt - session.pausedTotal) : 0;
  const totalSec = (session?.durationMin ?? duration) * 60;
  const remainingSec = Math.max(0, Math.ceil(totalSec - elapsedMs / 1000));
  const fraction = session ? Math.min(elapsedMs / (totalSec * 1000), 1) : 0;

  const finish = useCallback(
    async (early: boolean) => {
      if (finishing.current || !readActiveFocus()) return;
      finishing.current = true;
      setConfirmOpen(false);
      try {
        const result = await finishFocus(early);
        if (!result) return;
        const { record } = result;
        setSession(null);
        setDuration((current) => (DURATIONS.some((d) => d === current) ? current : 25));
        setHistory((prev) => [record, ...prev.filter((h) => h.id !== record.id)]);
        if (early) {
          setPhase('idle');
        } else {
          const progress = record.sphere ? await loadProgress(record.sphere) : null;
          setDone({ record, progress });
          setPhase('completed');
        }
      } catch (error) {
        notifyError(error instanceof Error ? error.message : 'Не вдалося завершити фокус-сесію.');
      } finally {
        finishing.current = false;
      }
      void refreshHistory();
    },
    [notifyError, refreshHistory],
  );

  useEffect(() => {
    if (phase === 'running' && session && elapsedMs >= session.durationMin * 60000) {
      void finish(false);
    }
  }, [phase, session, elapsedMs, finish]);

  const start = () => {
    setMenuOpen(false);
    startFocus(target, duration);
  };

  const pause = () => {
    pauseFocus();
  };

  const resume = () => {
    resumeFocus();
  };

  const newSession = () => {
    setDone(null);
    setPhase('idle');
    void refreshTargets();
  };

  useEffect(() => {
    if (!confirmOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirmOpen]);

  const active = phase === 'running' || phase === 'paused';
  const todayList = history.filter((h) => sameDay(h.startedAt));
  const todayMinutes = todayList.reduce((a, h) => a + h.elapsedMin, 0);
  const todayXp = todayList.reduce((a, h) => a + h.xp, 0);

  const sessionTarget = session?.target ?? target;
  const sessionXp = sessionTarget.sphere ? pointsFor('focus', session?.durationMin ?? duration) : 0;
  const confirmSec = Math.floor(elapsedMs / 1000);
  const confirmXp = sessionTarget.sphere ? pointsFor('focus', Math.floor(confirmSec / 60)) : 0;

  const badge =
    phase === 'paused'
      ? { cls: 'is-paused', text: uk.states.paused }
      : phase === 'running'
        ? { cls: 'is-running', text: uk.states.running }
        : { cls: 'is-idle', text: uk.states.ready };

  const sorted = useMemo(
    () => [...history].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
    [history],
  );

  const doneProgress = done?.progress ?? null;
  const doneSphere = done?.record.sphere ?? null;
  const doneLit = doneProgress ? doneProgress.litStars : 0;
  const doneTotal = doneProgress ? doneProgress.starCount : STARS_PER_CONSTELLATION;
  const donePts = doneProgress ? doneProgress.pointsToNext : 0;
  const doneFull = doneProgress ? doneProgress.status === 'completed' : false;

  return (
    <main className="focus-page">
      <header className="focus-header">
        <a className="focus-brand" href="#home" aria-label="Stellora">
          <img className="focus-brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>
      </header>

      <div className="focus-shell">
        <aside className="focus-sidebar" aria-label={uk.navigation.mainMenu}>
          <nav className="focus-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`focus-nav-item${item.id === 'focus' ? ' is-active' : ''}`}
                aria-current={item.id === 'focus' ? 'page' : undefined}
                onClick={() => {
                  if (item.id !== 'focus') onNavigate?.(item.id);
                }}
              >
                <NavIcon name={item.icon} className="focus-nav-icon" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="focus-nav-item focus-profile" onClick={() => onNavigate?.('profile')}>
            <NavIcon name="user" className="focus-nav-icon" />
            <span>{uk.navigation.profile}</span>
          </button>
        </aside>

        <section className="focus-main">
          <div className="focus-head">
            <h1 className="focus-title">
              <span>{uk.focus.title}</span>
              <Sparkle className="focus-title-star is-big" />
              <Sparkle className="focus-title-star is-small" />
            </h1>
            <p className="focus-subtitle">{uk.focus.subtitle}</p>
            <div className="focus-tabs" role="tablist" aria-label={uk.focus.sections}>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'timer'}
                className={`focus-tab${tab === 'timer' ? ' is-active' : ''}`}
                onClick={() => setTab('timer')}
              >
                <TimerTabIcon className="focus-tab-icon" />
                <span>{uk.focus.timer}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'history'}
                className={`focus-tab${tab === 'history' ? ' is-active' : ''}`}
                onClick={() => {
                  setTab('history');
                  setMenuOpen(false);
                }}
              >
                <HistoryTabIcon className="focus-tab-icon is-history" />
                <span>{uk.focus.history}</span>
              </button>
            </div>
          </div>

          {targetsError && (
            <div className="focus-load-error" role="alert">
              <span>{targetsError}</span>
              <button type="button" onClick={() => void refreshTargets()}>
                Спробувати ще раз
              </button>
            </div>
          )}

          {tab === 'timer' ? (
            <div className="focus-grid">
              <section className={`focus-panel${phase === 'completed' ? ' is-done' : ''}`} aria-label={uk.focus.timer}>
                <Starfield />
                {phase === 'completed' && done ? (
                  <>
                    <Ring variant="done" fraction={1} />
                    <div className="focus-done-check">
                      <CheckIcon color="#4ADE80" width={2} className="focus-done-check-icon" />
                    </div>
                    <div className="focus-done-time">{fmtClock(done.record.durationMin * 60)}</div>
                    <h2 className="focus-done-title">{uk.focus.sessionComplete}</h2>
                    <p className="focus-done-text">{uk.focus.completedDescription}</p>
                    <div className="focus-done-stats">
                      <div className="focus-done-stat">
                        <strong className="is-accent">{done.record.durationMin} {uk.focus.minuteUnit}</strong>
                        <span>{uk.focus.duration}</span>
                      </div>
                      <div className="focus-done-stat">
                        <strong className="is-gain">+{done.record.xp} XP</strong>
                        <span>{uk.focus.constellation}</span>
                      </div>
                    </div>
                    <div className="focus-done-task">
                      <Dot sphere={done.record.sphere} kind={done.record.kind} size={10} />
                      {done.record.kind === 'none' ? (
                        <b>{uk.focus.selfSession}</b>
                      ) : (
                        <>
                          <span>{kindLabel(done.record.kind)}:</span>
                          <b>{done.record.title}</b>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <Ring variant="timer" fraction={fraction} />
                    <div className="focus-time-label">{active ? uk.focus.remaining : `${uk.focus.duration} ${duration} ${uk.focus.minuteUnit}`}</div>
                    <div className={`focus-time${phase === 'paused' ? ' is-paused' : ''}`} aria-live="off">
                      {active ? fmtClock(remainingSec) : fmtClock(duration * 60)}
                    </div>
                    <div className={`focus-badge ${badge.cls}`}>
                      {phase === 'paused' ? (
                        <span className="focus-badge-pause">
                          <i />
                          <i />
                        </span>
                      ) : (
                        <span className="focus-badge-dot" />
                      )}
                      <span>{badge.text}</span>
                    </div>
                    <div className="focus-actions">
                      {phase === 'idle' && (
                        <button type="button" className="focus-btn is-primary is-wide" onClick={start}>
                          <PlayIcon className="focus-btn-play" />
                          <span>{uk.focus.start}</span>
                        </button>
                      )}
                      {phase === 'running' && (
                        <>
                          <button type="button" className="focus-btn is-outline" onClick={pause}>
                            <PauseIcon className="focus-btn-pause" />
                            <span>{uk.focus.pause}</span>
                          </button>
                          <button type="button" className="focus-btn is-danger" onClick={() => setConfirmOpen(true)}>
                            <StopIcon className="focus-btn-stop" />
                            <span>{uk.focus.finish}</span>
                          </button>
                        </>
                      )}
                      {phase === 'paused' && (
                        <>
                          <button type="button" className="focus-btn is-primary" onClick={resume}>
                            <PlayIcon className="focus-btn-play" />
                            <span>{uk.focus.resume}</span>
                          </button>
                          <button type="button" className="focus-btn is-danger" onClick={() => setConfirmOpen(true)}>
                            <StopIcon className="focus-btn-stop" />
                            <span>{uk.focus.finish}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </section>

              <aside className="focus-side">
                {phase === 'completed' && done ? (
                  <>
                    <section className="focus-card is-session">
                      <h3 className="focus-card-title">{uk.focus.activity}</h3>
                      <div className="focus-activity">
                        <Dot sphere={done.record.sphere} kind={done.record.kind} size={12} />
                        <div>
                          <strong>{done.record.title}</strong>
                          <span>{subtitleOf(done.record.kind, done.record.sphere)}</span>
                        </div>
                      </div>
                    </section>
                    {doneSphere && (
                      <section className="focus-card is-sphere">
                        <h3 className="focus-card-title">{uk.focus.constellationTitle} {sphereName(doneSphere)}</h3>
                        <span className="focus-xp-pill">+{done.record.xp} XP</span>
                        <div className="focus-bar">
                          <i
                            style={{
                              width: `${(doneLit / doneTotal) * 100}%`,
                              background: SPHERE_DOT[doneSphere] ?? '#E0675A',
                            }}
                          />
                        </div>
                        <p className="focus-sphere-lit">
                          {doneLit} / {doneTotal} {uk.focus.litStars}
                        </p>
                        <p className="focus-sphere-next">
                          {doneFull
                            ? uk.focus.constellationComplete
                            : `${uk.focus.pointsToNext} — ${donePts} ${plural(donePts, ...uk.focus.pointCount)}`}
                        </p>
                      </section>
                    )}
                    <button type="button" className="focus-new" onClick={newSession}>
                      <PlusIcon className="focus-new-icon" />
                      <span>{uk.focus.newSession}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <section className="focus-card is-target">
                      <h3 className="focus-card-title">{uk.focus.focusOn}</h3>
                      <div className="focus-select" ref={selectRef}>
                        <button
                          type="button"
                          className={`focus-select-btn${menuOpen ? ' is-open' : ''}${active ? ' is-locked' : ''}`}
                          disabled={active}
                          aria-haspopup="listbox"
                          aria-expanded={menuOpen}
                          onClick={() => setMenuOpen((v) => !v)}
                        >
                          <span className="focus-select-icon" style={{ background: tint(sessionTarget.sphere) }}>
                            <Dot sphere={sessionTarget.sphere} kind={sessionTarget.kind} size={12} />
                          </span>
                          <span className="focus-select-text">
                            <strong>{sessionTarget.title}</strong>
                            <em>{subtitleOf(sessionTarget.kind, sessionTarget.sphere)}</em>
                          </span>
                          {active ? <LockIcon className="focus-select-lock" /> : <ChevronIcon className="focus-select-chevron" open={menuOpen} />}
                        </button>
                        {menuOpen && !active && (
                          <div className="focus-menu" role="listbox">
                            {tasks.length > 0 && <div className="focus-menu-label">{uk.common.tasks.toLocaleUpperCase('uk-UA')}</div>}
                            {tasks.map((t) => (
                              <button
                                key={`t-${t.id}`}
                                type="button"
                                role="option"
                                aria-selected={target.id === t.id && target.kind === t.kind}
                                className={`focus-menu-item${target.id === t.id && target.kind === t.kind ? ' is-selected' : ''}`}
                                onClick={() => {
                                  setTarget(t);
                                  setMenuOpen(false);
                                }}
                              >
                                <Dot sphere={t.sphere} kind={t.kind} />
                                <span>{t.title}</span>
                                {target.id === t.id && target.kind === t.kind && <CheckIcon className="focus-menu-check" />}
                              </button>
                            ))}
                            {goals.length > 0 && <div className="focus-menu-label">{uk.navigation.goals.toLocaleUpperCase('uk-UA')}</div>}
                            {goals.map((g) => (
                              <button
                                key={`g-${g.id}`}
                                type="button"
                                role="option"
                                aria-selected={target.id === g.id && target.kind === g.kind}
                                className={`focus-menu-item${target.id === g.id && target.kind === g.kind ? ' is-selected' : ''}`}
                                onClick={() => {
                                  setTarget(g);
                                  setMenuOpen(false);
                                }}
                              >
                                <Dot sphere={g.sphere} kind={g.kind} />
                                <span>{g.title}</span>
                                {target.id === g.id && target.kind === g.kind && <CheckIcon className="focus-menu-check" />}
                              </button>
                            ))}
                            <div className="focus-menu-sep" />
                            <button
                              type="button"
                              role="option"
                              aria-selected={target.kind === 'none'}
                              className={`focus-menu-item is-none${target.kind === 'none' ? ' is-selected' : ''}`}
                              onClick={() => {
                                setTarget(NONE_TARGET);
                                setMenuOpen(false);
                              }}
                            >
                              <Dot sphere={null} kind="none" />
                              <span>
                                {uk.focus.noTarget}
                                <small>{uk.focus.noLinkPoints}</small>
                              </span>
                              {target.kind === 'none' && <CheckIcon className="focus-menu-check" />}
                            </button>
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="focus-card is-duration">
                      <h3 className="focus-card-title">{uk.focus.sessionDuration}</h3>
                      {active && <span className="focus-card-note">{uk.focus.unavailableDuringSession}</span>}
                      <div className="focus-durations">
                        {DURATIONS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            className={`focus-duration${(active ? session?.durationMin : duration) === d ? ' is-selected' : ''}`}
                            disabled={active}
                            aria-pressed={(active ? session?.durationMin : duration) === d}
                            onClick={() => setDuration(d)}
                          >
                            {d} {uk.focus.minuteUnit}
                          </button>
                        ))}
                      </div>
                    </section>

                    {active && session && (
                      <section className="focus-card is-current">
                        <h3 className="focus-card-title">{uk.focus.currentSession}</h3>
                        <dl className="focus-rows">
                          <div>
                            <dt>{uk.focus.startTime}</dt>
                            <dd>{fmtHm(session.startedAt)}</dd>
                          </div>
                          <div>
                            <dt>{uk.focus.endTime}</dt>
                            <dd>
                              {phase === 'paused'
                                ? '—'
                                : fmtHm(session.startedAt + session.pausedTotal + session.durationMin * 60000)}
                            </dd>
                          </div>
                          <div>
                            <dt>{uk.focus.earned}</dt>
                            <dd>{sessionXp > 0 ? `+${sessionXp} XP · ${sphereName(sessionTarget.sphere)}` : uk.focus.noXp}</dd>
                          </div>
                        </dl>
                      </section>
                    )}

                    {phase === 'idle' && todayList.length > 0 && (
                      <section className="focus-card is-today">
                        <h3 className="focus-card-title">{uk.focus.todayFocus}</h3>
                        <div className="focus-today">
                          <div>
                            <strong>{todayList.length}</strong>
                            <span>{plural(todayList.length, ...uk.focus.sessionCount)}</span>
                          </div>
                          <div>
                            <strong>{todayMinutes}</strong>
                            <span>{plural(todayMinutes, ...uk.focus.minuteCount)}</span>
                          </div>
                          <div>
                            <strong>+{todayXp}</strong>
                            <span>XP</span>
                          </div>
                        </div>
                      </section>
                    )}

                    <section className="focus-tip">
                      <span className="focus-tip-icon">
                        <Sparkle className="focus-tip-star" />
                      </span>
                      <div>
                        <strong>{uk.focus.smallStep}</strong>
                        <p>
                          {uk.focus.avoidDistractions}
                          <br />
                        </p>
                      </div>
                    </section>
                  </>
                )}
              </aside>
            </div>
          ) : (
            <section className="focus-history" aria-label={uk.focus.historyTitle}>
              <h2 className="focus-history-title">{uk.focus.historyTitle}</h2>
              {sorted.length === 0 ? (
                <div className="focus-empty">
                  <div className="focus-empty-icon">
                    <ClockIcon className="focus-empty-clock" />
                  </div>
                  <h3>{uk.focus.noHistory}</h3>
                  <p>{uk.focus.emptyHistoryDescription}</p>
                  <button type="button" className="focus-btn is-primary focus-empty-btn" onClick={() => setTab('timer')}>
                    <PlayIcon className="focus-btn-play" />
                    <span>{uk.focus.goToTimer}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="focus-history-cols" aria-hidden="true">
                    <span>{uk.focus.activityHeading}</span>
                    <span>{uk.focus.dateTime}</span>
                    <span>{uk.focus.statusHeading}</span>
                    <span>{uk.focus.durationHeading}</span>
                    <span>XP</span>
                  </div>
                  <ul className="focus-history-list">
                    {sorted.map((h) => (
                      <li key={h.id} className="focus-history-row">
                        <span className="focus-history-icon" style={{ background: tint(h.sphere) }}>
                          {h.kind === 'none' || !h.sphere ? (
                            <span className="focus-history-dashed" />
                          ) : (
                            <Dot sphere={h.sphere} kind={h.kind} size={14} />
                          )}
                        </span>
                        <span className="focus-history-name">
                          <strong>{h.title}</strong>
                          <em>{subtitleOf(h.kind, h.sphere)}</em>
                        </span>
                        <span className="focus-history-date">
                          <strong>{fmtDate(h.startedAt)}</strong>
                          <em>{fmtHm(new Date(h.startedAt).getTime())}</em>
                        </span>
                        <span className={`focus-status ${h.status === 'completed' ? 'is-ok' : 'is-early'}`}>
                          {h.status === 'completed' ? (
                            <CheckIcon color="#4ADE80" width={2.8} className="focus-status-check" />
                          ) : (
                            <i className="focus-status-dot" />
                          )}
                          <span>{h.status === 'completed' ? uk.goals.completedStatus : uk.focus.earlyFinish}</span>
                        </span>
                        <span className="focus-history-dur">{h.elapsedMin} {uk.focus.minuteUnit}</span>
                        <span className={`focus-history-xp${h.xp > 0 ? ' is-plus' : ''}`}>
                          {h.xp > 0 ? `+${h.xp}` : h.xp} XP
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </section>
      </div>

      {confirmOpen && (
        <div
          className="focus-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false);
          }}
        >
          <div className="focus-modal" role="dialog" aria-modal="true" aria-labelledby="focus-modal-title">
            <button type="button" className="focus-modal-close" aria-label={uk.focus.closeConfirmation} onClick={() => setConfirmOpen(false)}>
              <CloseIcon className="focus-modal-close-icon" />
            </button>
            <span className="focus-modal-icon">
              <WarningIcon className="focus-modal-warning" />
            </span>
            <h2 id="focus-modal-title" className="focus-modal-title">
              {uk.focus.finishConfirmation}
            </h2>
            <p className="focus-modal-text">
              {uk.focus.earlyFinishWarning}
            </p>
            <div className="focus-modal-info">
              <div>
                <span>{uk.focus.elapsed}</span>
                <strong>
                  {Math.floor(confirmSec / 60)} {uk.focus.minuteUnit} {confirmSec % 60} {uk.focus.secondUnit}
                </strong>
              </div>
              <div>
                <span>{uk.focus.xpEarned}</span>
                <strong className={confirmXp > 0 ? 'is-gain' : 'is-amber'}>{confirmXp} XP</strong>
              </div>
            </div>
            <div className="focus-modal-actions">
              <button type="button" className="focus-modal-btn is-keep" autoFocus onClick={() => setConfirmOpen(false)}>
                {uk.focus.resume}
              </button>
              <button type="button" className="focus-modal-btn is-stop" onClick={() => void finish(true)}>
                {uk.focus.finish}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}