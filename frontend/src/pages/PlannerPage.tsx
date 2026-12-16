import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useNotifications } from '../components/useNotifications';
import {
  createScheduledTask,
  deleteTask as deleteApiTask,
  loadCalendar,
  loadScheduledTasks,
  setHabitCompletedToday,
  setTaskCompleted,
  updateScheduledTask,
  type ApiCategory,
  type CalendarDay,
  type CalendarHabit,
  type ScheduledTask,
} from '../services/homeService';
import './PlannerPage.css';
import logoIcon from '../assets/icons/logo.svg';
import bannerImage from '../assets/images/planner-banner.png';
import emptyImage from '../assets/images/planner-empty.png';
import { uk } from '../locales/uk';

export type NavId =
  | 'home'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'daily'
  | 'profile';

interface PlannerProps {
  onNavigate?: (id: NavId) => void;
  userId?: string;
}

const TASK_CATEGORIES = [
  uk.categories.health,
  uk.categories.study,
  uk.categories.work,
  uk.categories.growth,
  uk.categories.relations,
  uk.categories.finance,
  uk.categories.home,
  uk.categories.hobby,
  uk.categories.harmony,
  uk.categories.teamWork,
  uk.categories.other,
] as const;
type TaskCategory = (typeof TASK_CATEGORIES)[number];

interface Task {
  id: string;
  title: string;
  date: string;
  time: string;
  done: boolean;
  category: TaskCategory;
  categoryId?: number;
  goalId?: string | null;
  description?: string | null;
}

type TaskInput = Omit<Task, 'id'>;
type Filter = 'all' | 'active' | 'done';
type EditorState = { mode: 'create' } | { mode: 'edit'; task: Task };


function getTaskScope(userId?: string): string {
  let scope = userId || 'guest';
  try {
    const raw = localStorage.getItem('stellora_user');
    if (raw) {
      const user = JSON.parse(raw) as Record<string, string>;
      const storedScope = user.id || user.email || user.name;
      if (storedScope) scope = storedScope;
    }
  } catch {
    scope = userId || 'guest';
  }
  return scope;
}

function toPlannerTask(task: ScheduledTask): Task {
  return {
    id: task.id,
    title: task.title,
    date: task.date,
    time: task.time,
    done: task.done,
    category: TASK_CATEGORIES.includes(task.category as TaskCategory)
      ? (task.category as TaskCategory)
      : uk.categories.other,
    categoryId: task.categoryId,
    goalId: task.goalId,
    description: task.description,
  };
}

function toScheduledTask(task: Task): ScheduledTask {
  return {
    id: task.id,
    title: task.title,
    date: task.date,
    time: task.time,
    done: task.done,
    category: task.category,
    categoryId: task.categoryId ?? 0,
    goalId: task.goalId ?? null,
    description: task.description ?? null,
  };
}

const taskApi = {
  async list(scope: string): Promise<{ tasks: Task[]; categories: ApiCategory[] }> {
    const result = await loadScheduledTasks(scope);
    return { tasks: result.tasks.map(toPlannerTask), categories: result.categories };
  },

  async create(input: TaskInput, categories: ApiCategory[]): Promise<Task> {
    const created = await createScheduledTask(input, categories);
    return toPlannerTask(created);
  },

  async update(task: Task, input: TaskInput, categories: ApiCategory[]): Promise<Task> {
    const updated = await updateScheduledTask(toScheduledTask(task), input, categories);
    return toPlannerTask({ ...updated, done: task.done });
  },

  async setDone(id: string, done: boolean): Promise<void> {
    await setTaskCompleted(id, done);
  },

  async remove(id: string): Promise<void> {
    await deleteApiTask(id);
  },
};


const MONTHS = uk.calendar.months;
const MONTHS_GENITIVE = uk.calendar.monthsGenitive;
const WEEKDAYS_SHORT = uk.calendar.weekdaysShort;
const WEEKDAYS_FULL = uk.calendar.weekdaysFull;

function pluralize(count: number, forms: readonly [string, string, string]): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromISO(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function buildMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from(
    { length: 42 },
    (_, index) => new Date(year, month, 1 - offset + index),
  );
}

function formatChipDate(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatLongDate(date: Date): string {
  return `${WEEKDAYS_FULL[date.getDay()]}, ${date.getDate()} ${
    MONTHS_GENITIVE[date.getMonth()]
  } ${date.getFullYear()}`;
}

function formatWhen(task: Task, todayISO: string): string {
  const tomorrowISO = toISO(addDays(fromISO(todayISO), 1));
  let when: string;

  if (task.date === todayISO) {
    when = uk.states.today;
  } else if (task.date === tomorrowISO) {
    when = uk.states.tomorrow;
  } else {
    const date = fromISO(task.date);
    when = `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
  }

  return `${when}, ${task.time}`;
}

function byDateTime(a: Task, b: Task): number {
  return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
}


type IconName =
  | 'home'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'daily'
  | 'user'
  | 'clock'
  | 'checkSquare'
  | 'calendar'
  | 'calendarDays'
  | 'x'
  | 'check'
  | 'more';

const CUT = { stroke: 'var(--planner-cut, #1a1040)' } as const;

const ICONS: Record<IconName, ReactNode> = {
  home: (
    <path
      d="M12 2.5 2.5 10.5V21a1 1 0 0 0 1 1H9v-6h6v6h5.5a1 1 0 0 0 1-1V10.5z"
      fill="currentColor"
      stroke="none"
    />
  ),
  goals: (
    <>
      <path
        d="M2 4h7a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H2z"
        fill="currentColor"
        stroke="none"
      />
      <path
        d="M22 4h-7a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H22z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  planner: (
    <>
      <path
        d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1z"
        fill="currentColor"
        stroke="none"
      />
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
  space: (
    <path
      d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"
      fill="currentColor"
      stroke="none"
    />
  ),
  statistics: (
    <>
      <rect x="3" y="12" width="4" height="9" rx="1" fill="currentColor" stroke="none" />
      <rect x="10" y="3" width="4" height="18" rx="1" fill="currentColor" stroke="none" />
      <rect x="17" y="8" width="4" height="13" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  daily: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18" />
      <path d="m9 16 2 2 4-4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
      <path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill="currentColor" stroke="none" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  checkSquare: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3.5" fill="currentColor" stroke="none" />
      <path d="m8 12 3 3 5-6" style={CUT} strokeWidth="2.4" />
    </>
  ),
  calendar: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  calendarDays: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
    </>
  ),
  x: <path d="M18 6 6 18M6 6l12 12" />,
  check: <path d="M20 6 9 17l-5-5" strokeWidth="3" />,
  more: (
    <>
      <circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 0c.8 7.2 4.8 11.2 12 12-7.2.8-11.2 4.8-12 12-.8-7.2-4.8-11.2-12-12 7.2-.8 11.2-4.8 12-12z"
        fill="currentColor"
      />
    </svg>
  );
}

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

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: uk.common.all },
  { id: 'active', label: uk.common.active },
  { id: 'done', label: uk.common.completed },
];

const SAVE_ERROR = uk.planner.saveError;

export default function Planner({ onNavigate, userId }: PlannerProps) {
  const { notifyError } = useNotifications();
  const todayISO = toISO(new Date());
  const scope = useMemo(() => getTaskScope(userId), [userId]);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [taskLoadFailed, setTaskLoadFailed] = useState(false);
  const [taskReload, setTaskReload] = useState(0);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [calendarError, setCalendarError] = useState('');
  const [calendarReload, setCalendarReload] = useState(0);
  const [busyHabitId, setBusyHabitId] = useState('');
  const [view, setView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState(todayISO);
  const [filter, setFilter] = useState<Filter>('all');
  const [editor, setEditor] = useState<EditorState | null>(null);

  useEffect(() => {
    let cancelled = false;

    taskApi
      .list(scope)
      .then((result) => {
        if (cancelled) return;
        setTasks(result.tasks);
        setCategories(result.categories);
        setReady(true);
        setError('');
        setTaskLoadFailed(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(uk.planner.loadTasksError);
        setTaskLoadFailed(true);
        setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, taskReload]);

  const grid = useMemo(
    () => buildMonthGrid(view.year, view.month),
    [view.year, view.month],
  );
  const calendarFrom = toISO(new Date(view.year, view.month, 1));
  const calendarTo = toISO(new Date(view.year, view.month + 1, 0));

  useEffect(() => {
    let cancelled = false;

    loadCalendar(calendarFrom, calendarTo)
      .then((response) => {
        if (cancelled) return;
        setCalendarDays(response.days);
        setCalendarError('');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setCalendarError(
          cause instanceof Error
            ? `${uk.planner.loadHabitsError} ${cause.message}`
            : uk.planner.loadHabitsError,
        );
      });

    return () => {
      cancelled = true;
    };
  }, [calendarFrom, calendarTo, calendarReload]);

  const taskDays = useMemo(() => new Set(tasks.map((task) => task.date)), [tasks]);
  const calendarDaysByDate = useMemo(
    () => new Map(calendarDays.map((day) => [day.date, day])),
    [calendarDays],
  );
  const selectedHabits = (calendarDaysByDate.get(selected)?.habits ?? []).filter(
    (habit) => habit.isScheduled,
  );

  const dayTasks = useMemo(
    () => tasks.filter((task) => task.date === selected).sort(byDateTime),
    [tasks, selected],
  );

  const visibleTasks = dayTasks.filter((task) => {
    if (filter === 'active') return !task.done;
    if (filter === 'done') return task.done;
    return true;
  });

  const upcoming = useMemo(
    () =>
      tasks
        .filter((task) => !task.done && task.date >= todayISO)
        .sort(byDateTime)
        .slice(0, 2),
    [tasks, todayISO],
  );
  const upcomingHabits = useMemo(
    () =>
      calendarDays
        .flatMap((day) =>
          day.date >= todayISO
            ? day.habits
                .filter((habit) => habit.isScheduled)
                .map((habit) => ({ date: day.date, habit }))
            : [],
        )
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [calendarDays, todayISO],
  );

  function shiftMonth(delta: number) {
    setView((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function handleSelectDay(day: Date) {
    setSelected(toISO(day));
    if (day.getMonth() !== view.month || day.getFullYear() !== view.year) {
      setView({ year: day.getFullYear(), month: day.getMonth() });
    }
  }

  function handleGoToday() {
    const now = new Date();
    setSelected(toISO(now));
    setView({ year: now.getFullYear(), month: now.getMonth() });
  }

  async function handleToggle(task: Task) {
    const updated: Task = { ...task, done: !task.done };
    setTasks((current) => current.map((item) => (item.id === task.id ? updated : item)));

    try {
      await taskApi.setDone(task.id, updated.done);
      setError('');
    } catch (cause) {
      setTasks((current) => current.map((item) => (item.id === task.id ? task : item)));
      setError(SAVE_ERROR);
      notifyError(cause instanceof Error ? cause.message : SAVE_ERROR);
    }
  }

  async function handleToggleHabit(habit: CalendarHabit) {
    if (busyHabitId || selected !== todayISO) return;

    const date = selected;
    setBusyHabitId(habit.id);
    setCalendarError('');
    try {
      await setHabitCompletedToday(habit.id, !habit.isCompleted);
      setCalendarDays((current) =>
        current.map((day) =>
          day.date === date
            ? {
                ...day,
                habits: day.habits.map((item) =>
                  item.id === habit.id
                    ? { ...item, isCompleted: !habit.isCompleted }
                    : item,
                ),
              }
            : day,
        ),
      );
    } catch (cause) {
      setCalendarError(
        cause instanceof Error
          ? `${uk.planner.updateHabitError} ${cause.message}`
          : uk.planner.updateHabitError,
      );
      notifyError(
        cause instanceof Error
          ? cause.message
          : uk.planner.updateHabitError,
      );
    } finally {
      setBusyHabitId('');
    }
  }

  async function handleSave(input: TaskInput, existing?: Task): Promise<boolean> {
    try {
      if (existing) {
        const updated = await taskApi.update(existing, input, categories);
        setTasks((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await taskApi.create(input, categories);
        setTasks((current) => [...current, created]);
      }

      const savedDate = fromISO(input.date);
      setSelected(input.date);
      setView({ year: savedDate.getFullYear(), month: savedDate.getMonth() });
      setError('');
      setEditor(null);
      return true;
    } catch (cause) {
      notifyError(
        cause instanceof Error ? cause.message : uk.planner.saveError,
      );
      return false;
    }
  }

  async function handleDelete(task: Task): Promise<boolean> {
    try {
      await taskApi.remove(task.id);
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setError('');
      setEditor(null);
      return true;
    } catch (cause) {
      notifyError(
        cause instanceof Error ? cause.message : uk.planner.deleteTaskError,
      );
      return false;
    }
  }

  const selectedDate = fromISO(selected);

  return (
    <main className="planner-page">
      <header className="planner-header">
        <a className="planner-brand" href="#home" aria-label="Stellora">
          <img className="planner-brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>
      </header>

      <div className="planner-shell">
        <aside className="planner-sidebar" aria-label={uk.navigation.mainMenu}>
          <nav className="planner-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`planner-nav-item${item.id === 'planner' ? ' is-active' : ''}`}
                aria-current={item.id === 'planner' ? 'page' : undefined}
                onClick={() => {
                  if (item.id !== 'planner') onNavigate?.(item.id);
                }}
              >
                <Icon name={item.icon} className="planner-nav-icon" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="planner-nav-item planner-profile"
            onClick={() => onNavigate?.('profile')}
          >
            <Icon name="user" className="planner-nav-icon" />
            <span>{uk.navigation.profile}</span>
          </button>
        </aside>

        <div className="planner-main">
          <section
            className="planner-banner"
            style={{ backgroundImage: `url(${bannerImage})` }}
          >
            <Icon name="planner" className="planner-banner-icon" />
            <h1>{uk.planner.title}</h1>
          </section>

          {error && (
            <p className="planner-error" role="alert">
              {error}
              {taskLoadFailed && (
                <button
                  type="button"
                  className="planner-error-retry"
                  onClick={() => setTaskReload((current) => current + 1)}
                >
                  {uk.actions.retry}
                </button>
              )}
            </p>
          )}
          {calendarError && (
            <p className="planner-error" role="alert">
              {calendarError}{' '}
              <button
                type="button"
                className="planner-error-retry"
                onClick={() => setCalendarReload((current) => current + 1)}
              >
                {uk.actions.retry}
              </button>
            </p>
          )}

          <div className="planner-content">
            {}
            <section className="planner-calendar" aria-label={uk.planner.calendar}>
              <div className="planner-toolbar">
                <div className="planner-month-switch">
                  <button
                    type="button"
                    className="planner-month-arrow"
                    aria-label={uk.calendar.previousMonth}
                    onClick={() => shiftMonth(-1)}
                  >
                    ❮
                  </button>
                  <strong>
                    {MONTHS[view.month]} {view.year}
                  </strong>
                  <button
                    type="button"
                    className="planner-month-arrow"
                    aria-label={uk.calendar.nextMonth}
                    onClick={() => shiftMonth(1)}
                  >
                    ❯
                  </button>
                </div>

                <button
                  type="button"
                  className="planner-today-chip"
                  title={uk.planner.dueToday}
                  onClick={handleGoToday}
                >
                  {formatChipDate(new Date())}
                </button>
              </div>

              <div className="planner-weekdays" aria-hidden="true">
                {WEEKDAYS_SHORT.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>

              <div className="planner-days">
                {grid.map((day) => {
                  const iso = toISO(day);
                  const scheduledHabits = (
                    calendarDaysByDate.get(iso)?.habits ?? []
                  ).filter((habit) => habit.isScheduled);
                  const className = [
                    'planner-day',
                    day.getMonth() !== view.month && 'is-outside',
                    iso === todayISO && 'is-today',
                    iso === selected && 'is-selected',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <button
                      key={iso}
                      type="button"
                      className={className}
                      aria-pressed={iso === selected}
                      aria-label={`${formatLongDate(day)}${
                        scheduledHabits.length
                          ? `, ${uk.navigation.habits.toLocaleLowerCase('uk-UA')}: ${scheduledHabits.length}`
                          : ''
                      }`}
                      onClick={() => handleSelectDay(day)}
                    >
                      <span>{day.getDate()}</span>
                      {(taskDays.has(iso) || scheduledHabits.length > 0) && (
                        <SparkIcon className="planner-day-spark" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {}
            <div className="planner-side">
              {ready && upcoming.length === 0 && upcomingHabits.length === 0 && (
                <section className="planner-card planner-upcoming is-empty">
                  <Icon name="calendar" className="planner-empty-calendar" />
                  <p>{uk.planner.noUpcoming}</p>
                </section>
              )}

              {ready && (upcoming.length > 0 || upcomingHabits.length > 0) && (
                <section className="planner-card planner-upcoming">
                  <div className="planner-card-head">
                    <span className="planner-card-icon">
                      <Icon name="clock" />
                    </span>
                    <div>
                      <h2>{uk.planner.upcomingTitle}</h2>
                      <p>
                        {upcoming.length > 0
                          ? `${upcoming.length} ${pluralize(upcoming.length, uk.planner.tasksCount)}`
                          : uk.habits.title}
                      </p>
                    </div>
                  </div>

                  {upcoming.length > 0 && (
                    <ul className="planner-upcoming-list">
                      {upcoming.map((task) => (
                        <li key={task.id} className="planner-upcoming-item">
                          <span className="planner-task-bar" />
                          <span className="planner-task-title">{task.title}</span>
                          <span className="planner-task-category">{task.category}</span>
                          <span className="planner-task-time">
                            {formatWhen(task, todayISO)}
                          </span>
                          <button
                            type="button"
                            className="planner-task-menu"
                            aria-label={`${uk.actions.edit} «${task.title}»`}
                            onClick={() => setEditor({ mode: 'edit', task })}
                          >
                            <Icon name="more" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {upcomingHabits.length > 0 && (
                    <>
                      <h3 className="planner-upcoming-subtitle">{uk.planner.scheduledHabits}</h3>
                      <ul className="planner-upcoming-list">
                        {upcomingHabits.map(({ date, habit }) => (
                          <li
                            key={`${date}-${habit.id}`}
                            className="planner-upcoming-item"
                          >
                            <span className="planner-task-bar" />
                            <span className="planner-task-title">{habit.title}</span>
                            <span className="planner-task-time">
                              {formatLongDate(fromISO(date))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </section>
              )}

              {ready && dayTasks.length === 0 && selectedHabits.length === 0 && (
                <section className="planner-card planner-day-card is-empty">
                  <img className="planner-empty-image" src={emptyImage} alt="" />
                  <h2>{uk.planner.noTasks}</h2>
                  <p>{uk.planner.emptyDescription}</p>
                  <button
                    type="button"
                    className="planner-primary planner-primary--small"
                    onClick={() => setEditor({ mode: 'create' })}
                  >
                    + {uk.planner.addTask}
                  </button>
                </section>
              )}

              {ready && (dayTasks.length > 0 || selectedHabits.length > 0) && (
                <section className="planner-card planner-day-card">
                  <div className="planner-card-head">
                    <span className="planner-card-icon planner-card-icon--filled">
                      <Icon name="checkSquare" />
                    </span>
                    <div>
                      <h2>{uk.planner.forSelectedDay}</h2>
                      <p>{formatLongDate(selectedDate)}</p>
                    </div>
                  </div>

                  <div className="planner-tabs" role="tablist" aria-label={uk.planner.filterTasks}>
                    {FILTERS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={filter === item.id}
                        className={`planner-tab${filter === item.id ? ' is-active' : ''}`}
                        onClick={() => setFilter(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <ul className="planner-task-list">
                    {visibleTasks.length === 0 && (
                      <li className="planner-task-empty">
                        {filter === 'done'
                          ? uk.planner.noCompletedTasks
                          : uk.planner.noActiveTasks}
                      </li>
                    )}

                    {visibleTasks.map((task) => (
                      <li
                        key={task.id}
                        className={`planner-task${task.done ? ' is-done' : ''}`}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.done}
                          aria-label={`${uk.planner.markDone}: «${task.title}»`}
                          className="planner-check"
                          onClick={() => handleToggle(task)}
                        >
                          {task.done && <Icon name="check" />}
                        </button>
                        <span className="planner-task-bar" />
                        <span className="planner-task-title">{task.title}</span>
                        <span className="planner-task-category">{task.category}</span>
                        <span className="planner-task-time">{task.time}</span>
                        <button
                          type="button"
                          className="planner-task-menu"
                          aria-label={`${uk.actions.edit}: «${task.title}»`}
                          onClick={() => setEditor({ mode: 'edit', task })}
                        >
                          <Icon name="more" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  {selectedHabits.length > 0 && (
                    <section className="planner-habits" aria-label={uk.planner.habitsForDate}>
                      <h3>{uk.planner.scheduledHabits}</h3>
                      <ul>
                        {selectedHabits.map((habit) => (
                          <li
                            key={habit.id}
                            className={`planner-habit${habit.isCompleted ? ' is-done' : ''}`}
                          >
                            {selected === todayISO ? (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={habit.isCompleted}
                                aria-label={`${habit.isCompleted ? uk.planner.markUndone : uk.planner.markDone}: «${habit.title}»`}
                                className="planner-check"
                                disabled={Boolean(busyHabitId)}
                                onClick={() => void handleToggleHabit(habit)}
                              >
                                {habit.isCompleted && <Icon name="check" />}
                              </button>
                            ) : (
                              <span
                                className={`planner-check${habit.isCompleted ? ' is-checked' : ''}`}
                                role="img"
                                aria-label={habit.isCompleted ? uk.habits.completed : uk.planner.notDone}
                              >
                                {habit.isCompleted && <Icon name="check" />}
                              </span>
                            )}
                            <span>{habit.title}</span>
                            {habit.isCompleted && <strong>{uk.habits.completed}</strong>}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <button
                    type="button"
                    className="planner-primary"
                    onClick={() => setEditor({ mode: 'create' })}
                  >
                    {uk.planner.addTask}
                  </button>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>

      {editor && (
        <TaskModal
          key={editor.mode === 'edit' ? editor.task.id : 'new'}
          task={editor.mode === 'edit' ? editor.task : undefined}
          defaultDate={selected}
          onClose={() => setEditor(null)}
          onSave={(input) =>
            handleSave(input, editor.mode === 'edit' ? editor.task : undefined)
          }
          onDelete={
            editor.mode === 'edit' ? () => handleDelete(editor.task) : undefined
          }
        />
      )}
    </main>
  );
}


interface TaskModalProps {
  task?: Task;
  defaultDate: string;
  onClose: () => void;
  onSave: (input: TaskInput) => Promise<boolean>;
  onDelete?: () => Promise<boolean>;
}

function TaskModal({ task, defaultDate, onClose, onSave, onDelete }: TaskModalProps) {
  const isEdit = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? '');
  const [date, setDate] = useState(task?.date ?? defaultDate);
  const [time, setTime] = useState(task?.time ?? '09:00');
  const [category, setCategory] = useState<TaskCategory>(task?.category ?? uk.categories.other);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (!title.trim()) {
      setMessage(uk.planner.taskRequired);
      return;
    }
    if (!date) {
      setMessage(uk.planner.dateRequired);
      return;
    }
    if (!time) {
      setMessage(uk.planner.timeRequired);
      return;
    }

    setBusy(true);
    setMessage('');
    const ok = await onSave({
      title: title.trim(),
      date,
      time,
      done: task?.done ?? false,
      category,
    });
    if (!ok) {
      setMessage(SAVE_ERROR);
      setBusy(false);
    }
  }

  async function handleDeleteClick() {
    if (!onDelete || busy) return;

    setBusy(true);
    const ok = await onDelete();
    if (!ok) {
      setMessage(uk.planner.deleteTaskError);
      setBusy(false);
    }
  }

  return (
    <div
      className="planner-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="planner-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="planner-modal-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="planner-modal-head">
          <h2 id="planner-modal-title">
            {isEdit ? uk.planner.editTask : uk.planner.newTask}
          </h2>
          <button
            type="button"
            className="planner-modal-close"
            aria-label={uk.actions.close}
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>

        <label className="planner-field">
          <span>{uk.planner.taskName}</span>
          <input
            className="planner-input"
            type="text"
            value={title}
            maxLength={120}
            autoFocus
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <div className="planner-field-row">
          <label className="planner-field planner-field--date">
            <span>{uk.fields.date}</span>
            <span className="planner-input-wrap">
              <input
                className="planner-input"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
              <Icon name="calendarDays" className="planner-input-icon" />
            </span>
          </label>

          <label className="planner-field planner-field--time">
            <span>{uk.fields.time}</span>
            <span className="planner-input-wrap">
              <input
                className="planner-input"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
              <Icon name="clock" className="planner-input-icon" />
            </span>
          </label>
        </div>

        <label className="planner-field">
          <span>{uk.fields.category}</span>
          <select
            className="planner-input planner-category-input"
            value={category}
            onChange={(event) => setCategory(event.target.value as TaskCategory)}
          >
            {TASK_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        {message && (
          <p className="planner-modal-error" role="alert">
            {message}
          </p>
        )}

        <div className="planner-modal-divider" />

        <div className="planner-modal-actions">
          <button
            type="button"
            className="planner-btn planner-btn--secondary"
            onClick={onClose}
          >
            {uk.actions.cancel}
          </button>

          {isEdit && (
            <button
              type="button"
              className="planner-btn planner-btn--danger"
              disabled={busy}
              onClick={handleDeleteClick}
            >
              {uk.planner.deleteTaskAction}
            </button>
          )}

          <button
            type="submit"
            className="planner-btn planner-btn--primary"
            disabled={busy}
          >
            {isEdit ? uk.actions.saveChanges : uk.planner.add}
          </button>
        </div>
      </form>
    </div>
  );
}