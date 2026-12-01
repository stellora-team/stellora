import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { useNotifications } from '../components/useNotifications';
import logoIcon from '../assets/icons/logo.svg';
import { ApiError, authenticatedRequest } from '../services/authService';
import {
  createTask,
  createGoal,
  deleteTask,
  deleteGoal,
  fetchAllGoals,
  fetchTasks,
  getGoalProgressFromTasks,
  setTaskCompleted,
  updateTask,
  updateGoal,
  type ApiCategory,
  type ApiGoal,
  type ApiTask,
  type CreateTaskDetails,
  type CreateGoalDetails,
  type GoalStatus,
  type TaskStatus,
} from '../services/homeService';
import './GoalsPage.css';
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

type GoalsPageProps = {
  onNavigate?: (id: NavId) => void;
};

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
  | 'target'
  | 'created'
  | 'active'
  | 'completed'
  | 'calendar'
  | 'book'
  | 'health'
  | 'work'
  | 'sprout'
  | 'people'
  | 'wallet'
  | 'house'
  | 'palette'
  | 'harmony'
  | 'star'
  | 'plus'
  | 'arrow'
  | 'chevron'
  | 'chevronLeft'
  | 'chevronRight'
  | 'trash'
  | 'warning'
  | 'edit'
  | 'constellation'
  | 'close'
  | 'check';

type GoalEditorState = { mode: 'create' } | { mode: 'edit'; goal: ApiGoal };
type TaskEditorState =
  | { mode: 'create'; goalId: string }
  | { mode: 'edit'; task: ApiTask };

type GoalsErrorToast = {
  title: string;
  message: string;
  detail?: string;
};

type CategoryKey =
  | 'health'
  | 'learning'
  | 'work'
  | 'growth'
  | 'relationships'
  | 'finance'
  | 'household'
  | 'hobby'
  | 'harmony';

type CategoryStyle = {
  icon: IconName;
  color: string;
  background: string;
  label: string;
};

type CategoryBadgeStyle = CSSProperties & {
  '--category-color': string;
  '--category-background': string;
};

type CategoryLoadState = 'loading' | 'ready' | 'error';

const CATEGORY_STYLES: Record<CategoryKey, CategoryStyle> = {
  health: {
    label: uk.categories.health,
    icon: 'health',
    color: '#9ed978',
    background: '#252a37',
  },
  learning: {
    label: uk.categories.study,
    icon: 'book',
    color: '#bd68f2',
    background: '#2c1a47',
  },
  work: {
    label: uk.categories.work,
    icon: 'work',
    color: '#e56b59',
    background: '#34202a',
  },
  growth: {
    label: uk.categories.growth,
    icon: 'sprout',
    color: '#e6d651',
    background: '#33302c',
  },
  relationships: {
    label: uk.categories.relations,
    icon: 'people',
    color: '#d766cf',
    background: '#341c36',
  },
  finance: {
    label: uk.categories.finance,
    icon: 'wallet',
    color: '#e58a76',
    background: '#34252e',
  },
  household: {
    label: uk.categories.home,
    icon: 'house',
    color: '#a8d875',
    background: '#292f2b',
  },
  hobby: {
    label: uk.categories.hobby,
    icon: 'palette',
    color: '#a08bf3',
    background: '#2c2244',
  },
  harmony: {
    label: uk.categories.harmony,
    icon: 'harmony',
    color: '#62c7ed',
    background: '#1e2d40',
  },
};

const CATEGORY_MATCHES: Record<CategoryKey, string[]> = {
  health: ['здоров', 'health', 'wellbeing'],
  learning: ['навч', 'education', 'study', 'learning'],
  work: ['робот', 'work', 'career'],
  growth: ['самороз', 'розвит', 'growth', 'development'],
  relationships: ['стосунк', 'relationship', 'relation'],
  finance: ['фінанс', 'finance', 'money'],
  household: ['побут', 'household', 'home'],
  hobby: ['хоб', 'hobby', 'leisure'],
  harmony: ['гармон', 'harmony', 'balance'],
};

const STATUS_LABELS: Record<GoalStatus, string> = {
  Created: uk.goals.statusCreated,
  Active: uk.goals.statusInProgress,
  ProgressUpdated: uk.goals.statusInProgress,
  Completed: uk.goals.completedStatus,
};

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
      <path d="M8 11h8M8 15.5h8" stroke="#1a1040" />
    </>
  ),
  habits: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="m8 12.5 2.8 2.8L16 9.5" stroke="#1a1040" strokeWidth="2.2" />
    </>
  ),
  focus: (
    <path
      d="M21.2 15.9A10 10 0 1 1 8 2.8M22 12A10 10 0 0 0 12 2v10z"
      fill="currentColor"
    />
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
      <rect
        x="3"
        y="12"
        width="4"
        height="9"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="10"
        y="3"
        width="4"
        height="18"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="17"
        y="8"
        width="4"
        height="13"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  daily: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18m-12 6 2 2 4-4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
      <path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill="currentColor" stroke="none" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </>
  ),
  created: <circle cx="12" cy="12" r="8" />,
  active: <path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none" />,
  completed: <path d="m5 12 4 4L19 6" />,
  calendar: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  book: (
    <>
      <path
        d="M3 5h6a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5H3zM21 5h-6a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5H21z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M12 8v12" stroke="#2c1a47" strokeWidth="1.5" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-9" />
      <path
        d="M12 12C8 12 5 9.5 5 5c4.5 0 7 2.5 7 7ZM12 10c0-4 2.5-7 7-7 0 4.5-2.5 7-7 7Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  palette: (
    <>
      <path
        d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.6-3.2 1.8 1.8 0 0 1 1.4-2.9H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z"
        fill="currentColor"
        stroke="none"
      />
      <circle cx="7.5" cy="11" r="1" fill="#2c2244" stroke="none" />
      <circle cx="10" cy="7.5" r="1" fill="#2c2244" stroke="none" />
      <circle cx="15" cy="7.5" r="1" fill="#2c2244" stroke="none" />
    </>
  ),
  health: (
    <>
      <path
        d="M12 21s-8.5-4.9-8.5-11.2A4.8 4.8 0 0 1 12 6.7a4.8 4.8 0 0 1 8.5 3.1C20.5 16.1 12 21 12 21Z"
        fill="currentColor"
        stroke="none"
      />
      <path
        d="M5.5 12h3l1.5-2.6 2.2 5.1 1.5-2.5h4.8"
        stroke="#252a37"
        strokeWidth="1.8"
      />
    </>
  ),
  work: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" fill="currentColor" stroke="none" />
      <path
        d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"
        stroke="#34202a"
        strokeWidth="1.8"
      />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" fill="currentColor" stroke="none" />
      <circle cx="17" cy="9" r="2.5" fill="currentColor" stroke="none" />
      <path
        d="M3 20v-1.2A5.2 5.2 0 0 1 8.2 14h1.6a5.2 5.2 0 0 1 5.2 4.8V20zm13-6h1a4 4 0 0 1 4 4v2h-4"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  wallet: (
    <>
      <path
        d="M4 5h15a2 2 0 0 1 2 2v2h-5a3 3 0 0 0 0 6h5v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M3 5.5 17 3M16 9h6v6h-6a3 3 0 0 1 0-6Zm1 3h.01" />
    </>
  ),
  house: (
    <>
      <path
        d="m2 11 10-8 10 8v9a1 1 0 0 1-1 1h-6v-7H9v7H3a1 1 0 0 1-1-1z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  harmony: (
    <>
      <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" />
      <path
        d="M12 3a4.5 4.5 0 0 0 0 9 4.5 4.5 0 0 1 0 9 9 9 0 0 0 0-18Z"
        fill="#1e2d40"
        stroke="none"
      />
      <circle cx="12" cy="7.5" r="1" fill="#1e2d40" stroke="none" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  star: (
    <path d="m12 2 3 6.2 7 .9-5 4.9 1.2 7L12 17.7 5.8 21l1.2-7-5-4.9 7-.9z" />
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
  trash: <path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />,
  warning: (
    <>
      <path d="M12 3 22 20H2z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
  edit: (
    <>
      <path d="m15 5 4 4M4 20l4-.8L19.2 8a2.1 2.1 0 0 0-3-3L5 16.2z" />
      <path d="M13.5 6.5 17.5 10.5" />
    </>
  ),
  constellation: (
    <>
      <path d="m27 137 61-9 58-19 48-31 45-18" stroke="#a94bf2" strokeWidth="2" />
      <path d="m42 135 0 8m-4-4h8m48-13 0 8m-4-4h8m56-20 0 8m-4-4h8m48-31 0 8m-4-4h8" stroke="#e1b5ff" strokeWidth="2" />
      <path d="M233 31a31 31 0 1 0 33 49 34 34 0 0 1-33-49Z" fill="#d79aff" stroke="none" />
      <path d="M264 28v30m0-30 28 7-28 9" fill="#b84bff" stroke="#c779ff" strokeWidth="2" />
      <path d="m218 19 0 8m-4-4h8m67 46 0 7m-3.5-3.5h7m-65 26 0 6m-3-3h6" stroke="#edc9ff" strokeWidth="2" />
      <circle cx="233" cy="31" r="3" fill="#fff" stroke="none" />
    </>
  ),
  close: <path d="m18 6-12 12M6 6l12 12" />,
  check: <path d="m5 12 4 4L19 6" />,
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox={name === 'constellation' ? '0 0 320 180' : '0 0 24 24'}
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

function getCategory(
  categoryId: number,
  categories: ApiCategory[],
): ApiCategory | undefined {
  return categories.find((category) => Number(category.id) === categoryId);
}

function getCategoryKey(category?: ApiCategory): CategoryKey | null {
  const searchText =
    `${category?.name ?? ''} ${category?.code ?? ''}`.toLocaleLowerCase(
      'uk-UA',
    );
  const match = (
    Object.entries(CATEGORY_MATCHES) as [CategoryKey, string[]][]
  ).find(([, tokens]) => tokens.some((token) => searchText.includes(token)));
  return match?.[0] ?? null;
}

function getCategoryStyle(category?: ApiCategory): CategoryStyle {
  const key = getCategoryKey(category);
  return key
    ? CATEGORY_STYLES[key]
    : {
        label: category?.name ?? uk.fields.category,
        icon: 'star',
        color: '#b35cff',
        background: '#2c1a47',
      };
}

function formatDeadline(deadlineUtc: string): string {
  const date = new Date(deadlineUtc);
  if (Number.isNaN(date.getTime())) return uk.goals.deadlineMissing;

  return `${uk.goals.deadlinePrefix} ${date.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

function toISODate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateFromISO(isoDate: string): Date | null {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function isoDateFromUtc(dateTime: string): string {
  const date = new Date(dateTime);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function displayDate(isoDate: string): string {
  const date = dateFromISO(isoDate);
  return date
    ? date.toLocaleDateString('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '';
}

function calendarMonthLabel(month: Date): string {
  return month.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' });
}

function calendarDays(month: Date): Date[] {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  return Array.from(
    { length: 42 },
    (_, index) =>
      new Date(month.getFullYear(), month.getMonth(), 1 - mondayOffset + index),
  );
}

function statusLabel(status: GoalStatus): string {
  return STATUS_LABELS[status];
}

function getGoalPresentation(goal: ApiGoal): {
  progress: number;
  status: GoalStatus;
} {
  const apiProgress =
    typeof goal.progress === 'number' && Number.isFinite(goal.progress)
      ? goal.progress
      : undefined;
  const hasApiProgress = apiProgress !== undefined;
  const hasRelatedTasks = Array.isArray(goal.tasks);
  const progress = Math.max(
    0,
    Math.min(
      100,
      apiProgress ?? getGoalProgressFromTasks(goal.tasks ?? []),
    ),
  );
  const status =
    hasApiProgress || hasRelatedTasks
      ? progress === 0
        ? 'Created'
        : progress === 100
          ? 'Completed'
          : 'ProgressUpdated'
      : isGoalStatus(goal.status)
        ? goal.status
        : progress === 100
          ? 'Completed'
          : progress === 0
            ? 'Created'
            : 'ProgressUpdated';

  return { progress, status };
}

function statusModifier(status: GoalStatus): string {
  if (status === 'Created') return 'is-created';
  if (status === 'Completed') return 'is-completed';
  return 'is-in-progress';
}

function isGoalStatus(value: unknown): value is GoalStatus {
  return (
    value === 'Created' ||
    value === 'Active' ||
    value === 'ProgressUpdated' ||
    value === 'Completed'
  );
}

function getTaskDateTime(deadline: string | null): {
  date: string;
  time: string;
} {
  if (!deadline) return { date: '', time: '' };
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return { date: '', time: '' };
  return {
    date: toISODate(parsed),
    time: `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`,
  };
}

function getTaskDeadline(date: string, time: string): string | null {
  if (!date && !time) return null;
  const localDate = date || toISODate(new Date());
  const parsed = new Date(`${localDate}T${time || '00:00'}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function goalWithTasks(goal: ApiGoal, tasks: ApiTask[]): ApiGoal {
  return {
    ...goal,
    tasks,
    progress: getGoalProgressFromTasks(tasks),
  };
}

function GoalEditorModal({
  mode,
  goal,
  categories,
  categoryLoadState,
  busy,
  onClose,
  onSave,
  onRequestDelete,
  onRetryCategories,
  onValidationError,
}: {
  mode: 'create' | 'edit';
  goal: ApiGoal | null;
  categories: ApiCategory[];
  categoryLoadState: CategoryLoadState;
  busy: boolean;
  onClose: () => void;
  onSave: (details: CreateGoalDetails) => Promise<void>;
  onRequestDelete: () => void;
  onRetryCategories: () => void;
  onValidationError: () => void;
}) {
  const [title, setTitle] = useState(goal?.title ?? '');
  const [description, setDescription] = useState(goal?.description ?? '');
  const [categoryId, setCategoryId] = useState(
    goal ? String(goal.categoryId) : '',
  );
  const [deadline, setDeadline] = useState(
    goal ? isoDateFromUtc(goal.deadlineUtc) : '',
  );
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const initialDate = dateFromISO(deadline) ?? new Date();
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );

  const selectedCategory = categories.find(
    (category) => String(category.id) === categoryId,
  );
  const selectedCategoryStyle = getCategoryStyle(selectedCategory);
  const days = useMemo(() => calendarDays(visibleMonth), [visibleMonth]);
  const today = toISODate(new Date());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const selectedDate = dateFromISO(deadline);
    const numericCategoryId = Number(categoryId);
    if (
      !trimmedTitle ||
      !selectedDate ||
      deadline < today ||
      !categoryId ||
      !Number.isFinite(numericCategoryId)
    ) {
      onValidationError();
      return;
    }

    void onSave({
      title: trimmedTitle,
      description: description.trim() || null,
      categoryId: numericCategoryId,
      deadlineUtc: new Date(`${deadline}T23:59:59.000Z`).toISOString(),
    });
  }

  function shiftMonth(amount: number) {
    setVisibleMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  }

  return (
    <div className="goal-modal-backdrop" onMouseDown={onClose}>
      <section
        className="goal-editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-editor-title"
        onMouseDown={(event) => {
          event.stopPropagation();
          if (!(event.target instanceof Element)) return;
          if (!event.target.closest('.goal-category-field'))
            setCategoryOpen(false);
          if (!event.target.closest('.goal-date-field')) setCalendarOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          if (categoryOpen || calendarOpen) {
            setCategoryOpen(false);
            setCalendarOpen(false);
          } else {
            onClose();
          }
        }}
      >
        <div className="goal-modal-heading">
          <h2 id="goal-editor-title">
            {mode === 'create' ? uk.goals.newGoal : uk.goals.editTitle}
          </h2>
          <button
            type="button"
            className="goal-modal-close"
            aria-label={uk.actions.close}
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" />
          </button>
        </div>

        <form className="goal-editor-form" onSubmit={submit} noValidate>
          <label className="goal-form-field">
            <span>
              {uk.goals.name} <b>*</b>
            </span>
            <input
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={uk.goals.enterName}
              maxLength={120}
              required
              disabled={busy}
            />
          </label>

          <label className="goal-form-field">
            <span>{uk.fields.description}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={uk.goals.addDescription}
              rows={3}
              maxLength={1000}
              disabled={busy}
            />
          </label>

          <div
            className={`goal-form-field goal-category-field${categoryOpen ? ' is-open' : ''}`}
          >
            <span id="goal-category-label">
              {uk.fields.category} <b>*</b>
            </span>
            <button
              type="button"
              className={`goal-category-trigger${categoryOpen ? ' is-open' : ''}`}
              aria-labelledby="goal-category-label"
              aria-haspopup="listbox"
              aria-expanded={categoryOpen}
              aria-required="true"
              onClick={() => {
                setCalendarOpen(false);
                setCategoryOpen((open) => !open);
              }}
              disabled={busy}
            >
              {selectedCategory ? (
                <i
                  className="goal-category-dot"
                  style={{ backgroundColor: selectedCategoryStyle.color }}
                />
              ) : (
                <Icon name="book" className="goal-category-placeholder-icon" />
              )}
              <span>{selectedCategory?.name ?? uk.fields.chooseCategory}</span>
              <Icon name="chevron" className="goal-dropdown-chevron" />
            </button>
            {categoryOpen && (
              <div
                className="goal-category-options"
                role={categories.length > 0 ? 'listbox' : undefined}
                aria-labelledby="goal-category-label"
              >
                {categories.length === 0 ? (
                  <div className="goal-category-empty" role="status">
                    {categoryLoadState === 'loading' ? (
                      uk.goals.loadingCategories
                    ) : categoryLoadState === 'error' ? (
                      <>
                        <span>{uk.goals.categoriesLoadError}</span>
                        <button type="button" onClick={onRetryCategories}>
                          {uk.actions.retry}
                        </button>
                      </>
                    ) : (
                      uk.goals.categoriesUnavailableHint
                    )}
                  </div>
                ) : (
                  categories.map((category) => {
                    const style = getCategoryStyle(category);
                    return (
                      <button
                        type="button"
                        role="option"
                        aria-selected={String(category.id) === categoryId}
                        className={
                          String(category.id) === categoryId ? 'is-selected' : ''
                        }
                        key={category.id}
                        onClick={() => {
                          setCategoryId(String(category.id));
                          setCategoryOpen(false);
                        }}
                      >
                        <i
                          className="goal-category-dot"
                          style={{ backgroundColor: style.color }}
                        />
                        <span>{category.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div
            className={`goal-form-field goal-date-field${calendarOpen ? ' is-open' : ''}`}
          >
            <span id="goal-deadline-label">
              {uk.goals.deadline} <b>*</b>
            </span>
            <button
              type="button"
              className={`goal-date-trigger${calendarOpen ? ' is-open' : ''}`}
              aria-labelledby="goal-deadline-label"
              aria-haspopup="dialog"
              aria-expanded={calendarOpen}
              aria-required="true"
              onClick={() => {
                setCategoryOpen(false);
                setCalendarOpen((open) => !open);
              }}
              disabled={busy}
            >
              <Icon name="calendar" />
              <span className={deadline ? '' : 'is-placeholder'}>
                {deadline ? displayDate(deadline) : uk.goals.chooseDeadline}
              </span>
              <Icon name="calendar" className="goal-date-trigger-end" />
            </button>
            {calendarOpen && (
              <section
                className="goal-calendar-popup"
                role="dialog"
                aria-label={uk.goals.chooseDeadline}
              >
                <div className="goal-calendar-heading">
                  <button
                    type="button"
                    aria-label={uk.calendar.previousMonth}
                    onClick={() => shiftMonth(-1)}
                  >
                    <Icon name="chevronLeft" />
                  </button>
                  <strong>{calendarMonthLabel(visibleMonth)}</strong>
                  <button
                    type="button"
                    aria-label={uk.calendar.nextMonth}
                    onClick={() => shiftMonth(1)}
                  >
                    <Icon name="chevronRight" />
                  </button>
                </div>
                <div className="goal-calendar-grid">
                  {uk.calendar.weekdaysShort.map((weekday) => (
                    <span className="goal-calendar-weekday" key={weekday}>
                      {weekday}
                    </span>
                  ))}
                  {days.map((day) => {
                    const isoDay = toISODate(day);
                    const outsideMonth =
                      day.getMonth() !== visibleMonth.getMonth();
                    return (
                      <button
                        type="button"
                        key={isoDay}
                        className={[
                          'goal-calendar-day',
                          outsideMonth ? 'is-outside' : '',
                          isoDay < today ? 'is-past' : '',
                          isoDay === deadline ? 'is-selected' : '',
                          isoDay === today ? 'is-today' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-pressed={isoDay === deadline}
                        disabled={isoDay < today}
                        onClick={() => {
                          setDeadline(isoDay);
                          setCalendarOpen(false);
                        }}
                      >
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
                <div className="goal-calendar-actions">
                  <button
                    type="button"
                    className="goal-calendar-clear"
                    onClick={() => setDeadline('')}
                  >
                    {uk.fields.clear}
                  </button>
                  <button
                    type="button"
                    className="goal-calendar-today"
                    onClick={() => {
                      setDeadline(today);
                      setVisibleMonth(
                        new Date(
                          new Date().getFullYear(),
                          new Date().getMonth(),
                          1,
                        ),
                      );
                      setCalendarOpen(false);
                    }}
                  >
                    {uk.states.today}
                  </button>
                </div>
              </section>
            )}
          </div>

          <div
            className={`goal-editor-actions${mode === 'edit' ? ' is-editing' : ''}`}
          >
            {mode === 'edit' && (
              <button
                type="button"
                className="goal-delete-button"
                onClick={onRequestDelete}
                disabled={busy}
              >
                {uk.actions.delete}
              </button>
            )}
            <button
              type="button"
              className="goal-cancel-button"
              onClick={onClose}
              disabled={busy}
            >
              {uk.actions.cancel}
            </button>
            <button type="submit" className="goal-save-button" disabled={busy}>
              {busy
                ? uk.actions.saving
                : mode === 'create'
                  ? uk.goals.newGoal
                  : uk.actions.saveChanges}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DeleteGoalModal({
  goal,
  busy,
  onCancel,
  onConfirm,
}: {
  goal: ApiGoal;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="goal-modal-backdrop goal-delete-backdrop"
      onMouseDown={onCancel}
    >
      <section
        className="goal-delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="goal-delete-title"
        aria-describedby="goal-delete-description"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onCancel();
        }}
      >
        <span className="goal-delete-icon">
          <Icon name="trash" />
        </span>
        <h2 id="goal-delete-title">{uk.goals.deleteGoal}</h2>
        <p id="goal-delete-description">
          {uk.goals.deletePrompt} «{goal.title}»?
          <br />
          <strong>{uk.goals.deleteConfirmation}</strong>
        </p>
        <div className="goal-delete-actions">
          <button
            type="button"
            className="goal-cancel-button"
            onClick={onCancel}
            disabled={busy}
          >
            {uk.actions.cancel}
          </button>
          <button
            type="button"
            className="goal-confirm-delete-button"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? uk.actions.deleting : uk.actions.delete}
          </button>
        </div>
      </section>
    </div>
  );
}

function TaskEditorModal({
  mode,
  task,
  currentGoal,
  goals,
  busy,
  onClose,
  onSave,
  onRequestDelete,
}: {
  mode: 'create' | 'edit';
  task: ApiTask | null;
  currentGoal: ApiGoal;
  goals: ApiGoal[];
  busy: boolean;
  onClose: () => void;
  onSave: (details: CreateTaskDetails) => Promise<void>;
  onRequestDelete: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [titleError, setTitleError] = useState(false);
  const [description, setDescription] = useState(task?.description ?? '');
  const [goalId, setGoalId] = useState(task?.goalId ?? currentGoal.id);
  const [goalListOpen, setGoalListOpen] = useState(false);
  const initialDateTime = getTaskDateTime(task?.deadlineUtc ?? null);
  const [date, setDate] = useState(initialDateTime.date);
  const [time, setTime] = useState(initialDateTime.time);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const selectedGoal = goals.find((goal) => goal.id === goalId);
    if (!trimmedTitle) {
      setTitleError(true);
      return;
    }
    if (!selectedGoal) return;

    void onSave({
      title: trimmedTitle,
      description: description.trim() || null,
      goalId: selectedGoal.id,
      categoryId: selectedGoal.categoryId,
      deadlineUtc: getTaskDeadline(date, time),
    });
  }

  return (
    <div className="goal-modal-backdrop task-modal-backdrop" onMouseDown={onClose}>
      <section
        className="goal-editor-modal task-editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onClose();
        }}
      >
        <div className="goal-modal-heading">
          <h2 id="task-editor-title">
            {mode === 'create'
              ? uk.goals.tasks.addTitle
              : uk.goals.tasks.editTitle}
          </h2>
          <button
            type="button"
            className="goal-modal-close"
            aria-label={uk.actions.close}
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" />
          </button>
        </div>
        <form
          className="goal-editor-form task-editor-form"
          onSubmit={submit}
          onClick={(event) => {
            if (
              !(event.target instanceof Element) ||
              !event.target.closest('.task-goal-field')
            ) {
              setGoalListOpen(false);
            }
          }}
        >
          <div
            className="task-goal-field"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && goalListOpen) {
                event.preventDefault();
                event.stopPropagation();
                setGoalListOpen(false);
              }
            }}
          >
            <button
              type="button"
              className="task-goal-select"
              aria-label={`${uk.goals.tasks.goalLabel}: ${goals.find((goal) => goal.id === goalId)?.title ?? currentGoal.title}`}
              aria-haspopup="listbox"
              aria-expanded={goalListOpen}
              onClick={() => setGoalListOpen((open) => !open)}
              disabled={busy}
            >
              <span>
                {uk.goals.tasks.goalLabel}:{' '}
                {goals.find((goal) => goal.id === goalId)?.title ?? currentGoal.title}
              </span>
              <Icon name="chevron" />
            </button>
            {goalListOpen && (
              <div
                className="task-goal-options"
                role="listbox"
                aria-label={uk.goals.title}
              >
                {goals.map((goal) => (
                  <button
                    type="button"
                    className={`task-goal-option${goal.id === goalId ? ' is-selected' : ''}`}
                    role="option"
                    aria-selected={goal.id === goalId}
                    key={goal.id}
                    onClick={() => {
                      setGoalId(goal.id);
                      setGoalListOpen(false);
                    }}
                    disabled={busy}
                  >
                    {goal.title}
                  </button>
                ))}
              </div>
            )}
          </div>
          <label className="goal-form-field task-form-field">
            <span>{uk.goals.tasks.taskName}</span>
            <input
              autoFocus
              value={title}
              aria-invalid={titleError}
              onChange={(event) => {
                setTitle(event.target.value);
                if (event.target.value.trim()) setTitleError(false);
              }}
              maxLength={120}
              required
              disabled={busy}
            />
            {titleError && (
              <span className="task-form-error">
                {uk.goals.tasks.nameRequired}
              </span>
            )}
          </label>
          <label className="goal-form-field task-form-field">
            <span>{uk.fields.description}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={1000}
              disabled={busy}
            />
          </label>
          <div className="task-date-time-fields">
            <label className="goal-form-field task-form-field">
              <span>{uk.fields.date}</span>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                disabled={busy}
              />
            </label>
            <label className="goal-form-field task-form-field">
              <span>{uk.fields.time}</span>
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                disabled={busy}
              />
            </label>
          </div>
          <div className={`goal-editor-actions task-editor-actions${mode === 'edit' ? ' is-editing' : ''}`}>
            {mode === 'edit' && (
              <button
                type="button"
                className="goal-delete-button"
                onClick={onRequestDelete}
                disabled={busy}
              >
                {uk.actions.delete}
              </button>
            )}
            <button
              type="button"
              className="goal-cancel-button"
              onClick={onClose}
              disabled={busy}
            >
              {uk.actions.cancel}
            </button>
            <button type="submit" className="goal-save-button" disabled={busy}>
              {busy ? uk.actions.saving : uk.actions.save}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DeleteTaskModal({
  task,
  busy,
  onCancel,
  onConfirm,
}: {
  task: ApiTask;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="goal-modal-backdrop goal-delete-backdrop task-delete-backdrop"
      onMouseDown={onCancel}
    >
      <section
        className="goal-delete-modal task-delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="task-delete-title"
        aria-describedby="task-delete-description"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onCancel();
        }}
      >
        <span className="goal-delete-icon">
          <Icon name="trash" />
        </span>
        <h2 id="task-delete-title">{uk.goals.tasks.deleteTitle}</h2>
        <p id="task-delete-description">
          {uk.goals.tasks.deletePrompt} «{task.title}»?
          <br />
          <strong>{uk.goals.deleteConfirmation}</strong>
        </p>
        <div className="goal-delete-actions">
          <button
            type="button"
            className="goal-cancel-button"
            onClick={onCancel}
            disabled={busy}
          >
            {uk.actions.cancel}
          </button>
          <button
            type="button"
            className="goal-confirm-delete-button"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? uk.actions.deleting : uk.actions.delete}
          </button>
        </div>
      </section>
    </div>
  );
}

function GoalDetails({
  goal,
  category,
  onBack,
  onEdit,
  onDelete,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  busyTaskId,
  taskMenuId,
  onToggleTaskMenu,
}: {
  goal: ApiGoal;
  category?: ApiCategory;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddTask: () => void;
  onEditTask: (task: ApiTask) => void;
  onDeleteTask: (task: ApiTask) => void;
  onToggleTask: (task: ApiTask) => void;
  busyTaskId: string;
  taskMenuId: string;
  onToggleTaskMenu: (taskId: string) => void;
}) {
  const categoryStyle = getCategoryStyle(category);
  const { progress, status } = getGoalPresentation(goal);
  const progressStyle: CSSProperties = {
    background:
      progress === 100
        ? '#20d190'
        : progress === 0
          ? '#302748'
          : `conic-gradient(from -90deg, #a23cf2 0%, #d843dc ${progress}%, #302748 ${progress}% 100%)`,
  };
  const longDeadline = new Date(goal.deadlineUtc).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <section className="goal-details-view" aria-label={uk.goals.details}>
      <button type="button" className="goal-details-back" onClick={onBack}>
        <Icon name="chevronLeft" />
        <span>{uk.goals.title}</span>
        <span aria-hidden="true">/</span>
        <span>{uk.goals.details}</span>
      </button>

      <section
        className="goal-details-hero"
      >
        <span
          className="goal-details-category-icon"
          style={{
            color: categoryStyle.color,
            backgroundColor: categoryStyle.background,
          }}
        >
          <Icon name={categoryStyle.icon} />
        </span>
        <div className="goal-details-heading">
          <h1>{goal.title}</h1>
          <span className={`goal-status-badge ${statusModifier(status)}`}>
            <Icon
              name={
                status === 'Created'
                  ? 'created'
                  : status === 'Completed'
                    ? 'completed'
                    : 'active'
              }
            />
            {statusLabel(status)}
          </span>
        </div>
        <div className="goal-details-actions">
          <button type="button" className="goal-details-edit" onClick={onEdit}>
            <Icon name="edit" />
            <span>{uk.actions.edit}</span>
          </button>
          <button type="button" className="goal-details-delete" onClick={onDelete}>
            <Icon name="trash" />
            <span>{uk.actions.delete}</span>
          </button>
        </div>
        <div className="goal-details-meta">
          <span
            className="goal-category-badge"
            style={{
              '--category-color': categoryStyle.color,
              '--category-background': categoryStyle.background,
            } as CategoryBadgeStyle}
          >
            <i />
            {category?.name ?? categoryStyle.label}
          </span>
          <span className="goal-details-deadline">
            <Icon name="calendar" />
            <span>{uk.goals.deadlineLabel}: {longDeadline}</span>
          </span>
        </div>
      </section>

      <div className="goal-details-panels">
        <section className="goal-details-panel">
          <h2>{uk.goals.description}</h2>
          <p>{goal.description?.trim() || uk.goals.descriptionMissing}</p>
        </section>
        <section className="goal-details-panel goal-details-progress-panel">
          <h2>{uk.goals.progress}</h2>
          <div className="goal-details-progress-content">
            <div
              className={`goal-details-progress-ring${progress === 100 ? ' is-completed' : ''}`}
              style={progressStyle}
              role="progressbar"
              aria-label={`${uk.goals.progressLabel} «${goal.title}»`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span>{progress}%</span>
            </div>
            <p>
              {uk.goals.linkedProgress}
            </p>
          </div>
        </section>
        <section className="goal-details-panel goal-details-related-panel">
          <div className="goal-details-related-heading">
            <h2>{uk.goals.linkedTasks}</h2>
            <button
              type="button"
              className="goal-related-add-button"
              onClick={onAddTask}
            >
              <Icon name="plus" />
              <span>{uk.goals.addTask}</span>
            </button>
          </div>
          {goal.tasks && goal.tasks.length > 0 ? (
            <ul className="goal-related-task-list">
              {goal.tasks.map((task) => {
                const completed = task.status === 'Completed';
                return (
                  <li className="goal-related-task" key={task.id}>
                    <button
                      type="button"
                      className={`goal-task-checkbox${completed ? ' is-completed' : ''}`}
                      role="checkbox"
                      aria-checked={completed}
                      aria-label={`${completed ? uk.goals.tasks.markNotCompleted : uk.goals.tasks.markCompleted}: ${task.title}`}
                      disabled={busyTaskId === task.id}
                      onClick={() => onToggleTask(task)}
                    >
                      {completed && <Icon name="check" />}
                    </button>
                    <button
                      type="button"
                      className={`goal-task-title${completed ? ' is-completed' : ''}`}
                      onClick={() => onEditTask(task)}
                    >
                      {task.title}
                    </button>
                    <span
                      className={`goal-task-status${completed ? ' is-completed' : ''}`}
                    >
                      {completed
                        ? uk.goals.tasks.completed
                        : uk.goals.tasks.notCompleted}
                    </span>
                    <div className="goal-menu-wrap goal-task-menu-wrap">
                      <button
                        type="button"
                        className="goal-menu-trigger goal-task-menu-trigger"
                        aria-label={`${uk.goals.tasks.taskActions}: ${task.title}`}
                        aria-expanded={taskMenuId === task.id}
                        onClick={() => onToggleTaskMenu(task.id)}
                      >
                        <span />
                        <span />
                        <span />
                      </button>
                      {taskMenuId === task.id && (
                        <div className="goal-action-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => onEditTask(task)}
                          >
                            {uk.actions.edit}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => onDeleteTask(task)}
                          >
                            {uk.actions.delete}
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="goal-related-empty">
              <Icon name="constellation" className="goal-related-empty-art" />
              <h3>{uk.goals.noLinkedTasks}</h3>
              <p>
                {uk.goals.firstTaskHint}
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

export default function GoalsPage({ onNavigate }: GoalsPageProps) {
  const { notifyError } = useNotifications();
  const [goals, setGoals] = useState<ApiGoal[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'all'>('all');
  const [openMenuId, setOpenMenuId] = useState('');
  const [editor, setEditor] = useState<GoalEditorState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiGoal | null>(null);
  const [detailsGoal, setDetailsGoal] = useState<ApiGoal | null>(null);
  const [taskEditor, setTaskEditor] = useState<TaskEditorState | null>(null);
  const [taskDeleteTarget, setTaskDeleteTarget] = useState<ApiTask | null>(null);
  const [taskMenuId, setTaskMenuId] = useState('');
  const [errorToast, setErrorToast] = useState<GoalsErrorToast | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [deletingGoal, setDeletingGoal] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState('');

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const [goalPage, categoryList] = await Promise.all([
        fetchAllGoals({ pageSize: 100 }),
        authenticatedRequest<ApiCategory[]>('/api/categories'),
      ]);
      setGoals(goalPage.items);
      setTotalCount(goalPage.totalCount);
      setCategories(
        [...categoryList].sort((a, b) => a.sortOrder - b.sortOrder),
      );
      setLoaded(true);
    } catch (requestError) {
      setLoaded(false);
      notifyError(
        requestError instanceof Error ? requestError.message : uk.goals.loadFailed,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadGoals);
  }, [loadGoals]);

  const detailsGoalId = detailsGoal?.id;

  useEffect(() => {
    if (!detailsGoalId) return;
    let active = true;
    void fetchTasks({ goalId: detailsGoalId })
      .then(({ items }) => {
        if (!active) return;
        const tasks = items.filter((task) => task.goalId === detailsGoalId);
        setGoals((current) =>
          current.map((goal) =>
            goal.id === detailsGoalId ? goalWithTasks(goal, tasks) : goal,
          ),
        );
        setDetailsGoal((current) =>
          current?.id === detailsGoalId
            ? goalWithTasks(current, tasks)
            : current,
        );
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 404) {
          return;
        }
        setErrorToast({
          title: uk.goals.tasks.loadErrorTitle,
          message: uk.goals.tasks.loadError,
          ...(requestError instanceof Error && requestError.message
            ? { detail: requestError.message }
            : {}),
        });
      });
    return () => {
      active = false;
    };
  }, [detailsGoalId]);

  const activeCount = goals.filter(
    (goal) => getGoalPresentation(goal).status !== 'Completed',
  ).length;
  const completedCount = goals.filter(
    (goal) => getGoalPresentation(goal).status === 'Completed',
  ).length;
  const visibleGoals = useMemo(
    () =>
      statusFilter === 'all'
        ? goals
        : goals.filter(
            (goal) => getGoalPresentation(goal).status === statusFilter,
          ),
    [goals, statusFilter],
  );
  const categoryLoadState: CategoryLoadState = loading
    ? 'loading'
    : loaded
      ? 'ready'
      : 'error';

  function showSaveError(requestError?: unknown) {
    notifyError(
      requestError instanceof Error ? requestError.message : uk.goals.saveFailed,
    );
  }

  function showDeleteError(requestError: unknown) {
    notifyError(
      requestError instanceof Error
        ? requestError.message
        : uk.goals.deleteFailed,
    );
  }

  function showTaskSaveError(requestError: unknown) {
    setErrorToast({
      title: uk.goals.tasks.saveErrorTitle,
      message: uk.goals.tasks.saveError,
      ...(requestError instanceof Error && requestError.message
        ? { detail: requestError.message }
        : {}),
    });
  }

  function showTaskDeleteError(requestError: unknown) {
    setErrorToast({
      title: uk.goals.tasks.deleteErrorTitle,
      message: uk.goals.tasks.deleteError,
      ...(requestError instanceof Error && requestError.message
        ? { detail: requestError.message }
        : {}),
    });
  }

  function updateTaskInGoalLists(task: ApiTask, previousGoalId: string | null) {
    const updateGoalTasks = (goal: ApiGoal): ApiGoal => {
      if (goal.id !== previousGoalId && goal.id !== task.goalId) return goal;
      let tasks = goal.tasks ?? [];
      if (goal.id === previousGoalId && previousGoalId !== task.goalId) {
        tasks = tasks.filter((existingTask) => existingTask.id !== task.id);
      }
      if (goal.id === task.goalId) {
        const exists = tasks.some((existingTask) => existingTask.id === task.id);
        tasks = exists
          ? tasks.map((existingTask) =>
              existingTask.id === task.id ? task : existingTask,
            )
          : [...tasks, task];
      }
      return goalWithTasks(goal, tasks);
    };
    setGoals((current) => current.map(updateGoalTasks));
    setDetailsGoal((current) => (current ? updateGoalTasks(current) : current));
  }

  function removeTaskFromGoalLists(task: ApiTask) {
    const updateGoalTasks = (goal: ApiGoal): ApiGoal => {
      if (goal.id !== task.goalId) return goal;
      return goalWithTasks(
        goal,
        (goal.tasks ?? []).filter((existingTask) => existingTask.id !== task.id),
      );
    };
    setGoals((current) => current.map(updateGoalTasks));
    setDetailsGoal((current) => (current ? updateGoalTasks(current) : current));
  }

  async function saveTask(details: CreateTaskDetails) {
    if (savingTask || !taskEditor) return;
    setSavingTask(true);
    setErrorToast(null);
    try {
      let savedTask: ApiTask;
      let previousGoalId: string | null = null;
      if (taskEditor.mode === 'edit') {
        previousGoalId = taskEditor.task.goalId;
        if (previousGoalId !== details.goalId && details.goalId) {
          const { items } = await fetchTasks({ goalId: details.goalId });
          const destinationTasks = items.filter(
            (task) => task.goalId === details.goalId,
          );
          setGoals((current) =>
            current.map((goal) =>
              goal.id === details.goalId
                ? goalWithTasks(goal, destinationTasks)
                : goal,
            ),
          );
        }
        savedTask = await updateTask(taskEditor.task.id, details);
      } else {
        savedTask = await createTask(details);
      }
      updateTaskInGoalLists(savedTask, previousGoalId);
      setTaskEditor(null);
      setTaskMenuId('');
    } catch (requestError) {
      showTaskSaveError(requestError);
    } finally {
      setSavingTask(false);
    }
  }

  async function toggleTaskCompletion(task: ApiTask) {
    if (busyTaskId) return;
    const status: TaskStatus =
      task.status === 'Completed' ? 'Active' : 'Completed';
    const updatedTask: ApiTask = {
      ...task,
      status,
      progress: status === 'Completed' ? 100 : 0,
      completedAtUtc:
        status === 'Completed' ? new Date().toISOString() : null,
    };
    setBusyTaskId(task.id);
    updateTaskInGoalLists(updatedTask, task.goalId);
    try {
      await setTaskCompleted(task.id, status === 'Completed');
    } catch (requestError) {
      updateTaskInGoalLists(task, task.goalId);
      showTaskSaveError(requestError);
    } finally {
      setBusyTaskId('');
    }
  }

  async function confirmDeleteTask() {
    if (!taskDeleteTarget || deletingTask) return;
    setDeletingTask(true);
    setErrorToast(null);
    try {
      await deleteTask(taskDeleteTarget.id);
      removeTaskFromGoalLists(taskDeleteTarget);
      setTaskDeleteTarget(null);
      setTaskEditor(null);
      setTaskMenuId('');
    } catch (requestError) {
      showTaskDeleteError(requestError);
    } finally {
      setDeletingTask(false);
    }
  }

  async function saveGoal(details: CreateGoalDetails) {
    if (savingGoal || !editor) return;
    setSavingGoal(true);
    try {
      if (editor.mode === 'edit') {
        const updatedGoal = await updateGoal(editor.goal.id, details);
        setDetailsGoal((current) =>
          current?.id === updatedGoal.id ? updatedGoal : current,
        );
      } else {
        await createGoal(details);
      }
      setEditor(null);
      await loadGoals();
    } catch (requestError) {
      showSaveError(requestError);
    } finally {
      setSavingGoal(false);
    }
  }

  async function confirmDeleteGoal() {
    if (!deleteTarget || deletingGoal) return;
    setDeletingGoal(true);
    try {
      await deleteGoal(deleteTarget.id);
      const deletedId = deleteTarget.id;
      setDeleteTarget(null);
      setDetailsGoal((current) =>
        current?.id === deletedId ? null : current,
      );
      setEditor((current) =>
        current?.mode === 'edit' && current.goal.id === deletedId
          ? null
          : current,
      );
      await loadGoals();
    } catch (requestError) {
      showDeleteError(requestError);
    } finally {
      setDeletingGoal(false);
    }
  }

  function validateGoalForm() {
    showSaveError();
  }

  return (
    <div className={`goals-page${detailsGoal ? ' is-detail-view' : ''}`}>
      <header className="goals-header">
        <a className="goals-brand" href="#home" aria-label="Stellora">
          <img className="goals-brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>
      </header>

      <div className="goals-shell">
        <aside className="goals-sidebar" aria-label={uk.navigation.mainMenu}>
          <nav className="goals-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`goals-nav-item${item.id === 'goals' ? ' is-active' : ''}`}
                aria-current={item.id === 'goals' ? 'page' : undefined}
                onClick={() => {
                  if (item.id !== 'goals') onNavigate?.(item.id);
                }}
              >
                <Icon name={item.icon} className="goals-nav-icon" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="goals-nav-item goals-profile"
            onClick={() => onNavigate?.('profile')}
          >
            <Icon name="user" className="goals-nav-icon" />
            <span>{uk.navigation.profile}</span>
          </button>
        </aside>

        <main className="goals-main">
          {detailsGoal ? (
            <GoalDetails
              goal={detailsGoal}
              category={getCategory(detailsGoal.categoryId, categories)}
              onBack={() => setDetailsGoal(null)}
              onEdit={() => setEditor({ mode: 'edit', goal: detailsGoal })}
              onDelete={() => setDeleteTarget(detailsGoal)}
              onAddTask={() =>
                setTaskEditor({ mode: 'create', goalId: detailsGoal.id })
              }
              onEditTask={(task) => {
                setTaskMenuId('');
                setTaskEditor({ mode: 'edit', task });
              }}
              onDeleteTask={(task) => {
                setTaskMenuId('');
                setTaskDeleteTarget(task);
              }}
              onToggleTask={(task) => void toggleTaskCompletion(task)}
              busyTaskId={busyTaskId}
              taskMenuId={taskMenuId}
              onToggleTaskMenu={(taskId) =>
                setTaskMenuId((current) => (current === taskId ? '' : taskId))
              }
            />
          ) : (
            <>
          <section
            className="goals-banner"
          >
            <Icon name="goals" className="goals-banner-icon" />
           <h1 style={{ color: 'white' }}>{uk.goals.title}</h1>
          </section>

          <section className="goals-summary" aria-label={uk.goals.summary}>
            <article className="goals-summary-card">
              <span className="goals-summary-icon is-total">
                <Icon name="target" />
              </span>
              <strong>{loaded ? totalCount : '—'}</strong>
              <span>{uk.goals.goals}</span>
            </article>
            <article className="goals-summary-card">
              <span className="goals-summary-icon is-active">
                <Icon name="active" />
              </span>
              <strong>{loaded ? activeCount : '—'}</strong>
              <span>{uk.goals.active}</span>
            </article>
            <article className="goals-summary-card">
              <span className="goals-summary-icon is-completed">
                <Icon name="completed" />
              </span>
              <strong>{loaded ? completedCount : '—'}</strong>
              <span>{uk.goals.completed}</span>
            </article>
          </section>

          <div className="goals-list-heading">
            <h2>{uk.goals.goalsList}</h2>
            <div className="goals-heading-actions">
              <label className="goals-status-filter">
                <span className="goals-visually-hidden">
                  {uk.goals.filterStatus}
                </span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    const value = event.target.value;
                    setStatusFilter(
                      value === 'all' || isGoalStatus(value) ? value : 'all',
                    );
                  }}
                >
                  <option value="all">{uk.goals.allStatuses}</option>
                  <option value="Created">{uk.goals.newStatus}</option>
                  <option value="Active">{uk.goals.activeStatus}</option>
                  <option value="ProgressUpdated">{uk.goals.statusInProgress}</option>
                  <option value="Completed">{uk.goals.completedStatus}</option>
                </select>
              </label>
              <button
                type="button"
                className="goals-add-button"
                onClick={() => setEditor({ mode: 'create' })}
              >
                <Icon name="plus" />
                <span>{uk.goals.newGoal}</span>
              </button>
            </div>
          </div>

          {loading && !loaded ? (
            <div className="goals-feedback" role="status">
              {uk.goals.loading}
            </div>
          ) : !loaded ? (
            <div className="goals-feedback goals-load-failed">
              <h2>{uk.goals.loadErrorTitle}</h2>
              <p>{uk.goals.loadErrorDescription}</p>
              <button type="button" onClick={() => void loadGoals()}>
                {uk.actions.retry}
              </button>
            </div>
          ) : totalCount === 0 ? (
            <section className="goals-empty">
              <span className="goals-empty-icon">
                <Icon name="constellation" />
              </span>
              <h2>{uk.goals.noGoals}</h2>
              <p>{uk.goals.emptyDescription}</p>
              <button
                type="button"
                className="goals-add-button"
                onClick={() => setEditor({ mode: 'create' })}
              >
                <Icon name="plus" />
                <span>{uk.goals.newGoal}</span>
              </button>
            </section>
          ) : visibleGoals.length === 0 ? (
            <div className="goals-feedback">{uk.goals.noStatusGoals}</div>
          ) : (
            <section className="goals-grid" aria-label={uk.navigation.goals}>
              {visibleGoals.map((goal) => {
                const category = getCategory(goal.categoryId, categories);
                const categoryStyle = getCategoryStyle(category);
                const { progress, status } = getGoalPresentation(goal);
                const isCompleted = progress === 100;
                const badgeStyle: CategoryBadgeStyle = {
                  '--category-color': categoryStyle.color,
                  '--category-background': categoryStyle.background,
                };

                return (
                  <article className="goal-card" key={goal.id}>
                    <div className="goal-card-top">
                      <span
                        className="goal-category-icon"
                        style={{
                          color: categoryStyle.color,
                          backgroundColor: categoryStyle.background,
                        }}
                      >
                        <Icon name={categoryStyle.icon} />
                      </span>
                      <div className="goal-card-title">
                        <h3>{goal.title}</h3>
                        <div className="goal-badges">
                          <span
                            className="goal-category-badge"
                            style={badgeStyle}
                          >
                            <i />
                            {category?.name ?? categoryStyle.label}
                          </span>
                          <span
                            className={`goal-status-badge ${statusModifier(status)}`}
                          >
                            <Icon
                              name={
                                status === 'Created'
                                  ? 'created'
                                  : status === 'Completed'
                                    ? 'completed'
                                    : 'active'
                              }
                            />
                            {statusLabel(status)}
                          </span>
                        </div>
                      </div>
                      <div className="goal-menu-wrap">
                        <button
                          type="button"
                          className="goal-menu-trigger"
                          aria-label={`${uk.goals.actions}: ${goal.title}`}
                          aria-expanded={openMenuId === goal.id}
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === goal.id ? '' : goal.id,
                            )
                          }
                        >
                          <span />
                          <span />
                          <span />
                        </button>
                        {openMenuId === goal.id && (
                          <div className="goal-action-menu" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setEditor({ mode: 'edit', goal });
                                setOpenMenuId('');
                              }}
                            >
                              {uk.actions.edit}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setDeleteTarget(goal);
                                setOpenMenuId('');
                              }}
                            >
                              {uk.actions.delete}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="goal-progress-heading">
                      <span>{uk.goals.progress}</span>
                      <strong>{progress}%</strong>
                    </div>
                    <div
                      className={`goal-progress-track${isCompleted ? ' is-completed' : ''}`}
                      role="progressbar"
                      aria-label={`${uk.goals.progressLabel} «${goal.title}»`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress}
                    >
                      <span style={{ width: `${progress}%` }} />
                    </div>

                    <div className="goal-card-footer">
                      <div className="goal-deadline">
                        <Icon name="calendar" />
                        <span>{formatDeadline(goal.deadlineUtc)}</span>
                      </div>
                      <button
                        type="button"
                        className="goal-details-button"
                        onClick={() => {
                          setOpenMenuId('');
                          setDetailsGoal(goal);
                        }}
                      >
                        <span>{uk.goals.details}</span>
                        <Icon name="arrow" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
            </>
          )}
        </main>
      </div>

      {editor && (
        <GoalEditorModal
          key={editor.mode === 'edit' ? `edit-${editor.goal.id}` : 'create'}
          mode={editor.mode}
          goal={editor.mode === 'edit' ? editor.goal : null}
          categories={categories}
          categoryLoadState={categoryLoadState}
          busy={savingGoal}
          onClose={() => {
            if (!savingGoal) setEditor(null);
          }}
          onSave={saveGoal}
          onRequestDelete={() => {
            if (editor.mode === 'edit') setDeleteTarget(editor.goal);
          }}
          onRetryCategories={() => void loadGoals()}
          onValidationError={validateGoalForm}
        />
      )}
      {deleteTarget && (
        <DeleteGoalModal
          goal={deleteTarget}
          busy={deletingGoal}
          onCancel={() => {
            if (!deletingGoal) setDeleteTarget(null);
          }}
          onConfirm={() => void confirmDeleteGoal()}
        />
      )}

      {taskEditor && detailsGoal && (
        <TaskEditorModal
          key={
            taskEditor.mode === 'edit'
              ? `edit-task-${taskEditor.task.id}`
              : `create-task-${taskEditor.goalId}`
          }
          mode={taskEditor.mode}
          task={taskEditor.mode === 'edit' ? taskEditor.task : null}
          currentGoal={detailsGoal}
          goals={goals}
          busy={savingTask}
          onClose={() => {
            if (!savingTask) setTaskEditor(null);
          }}
          onSave={saveTask}
          onRequestDelete={() => {
            if (taskEditor.mode === 'edit') {
              setTaskDeleteTarget(taskEditor.task);
            }
          }}
        />
      )}
      {taskDeleteTarget && (
        <DeleteTaskModal
          task={taskDeleteTarget}
          busy={deletingTask}
          onCancel={() => {
            if (!deletingTask) setTaskDeleteTarget(null);
          }}
          onConfirm={() => void confirmDeleteTask()}
        />
      )}

      {errorToast && (
        <div className="goals-error-toast" role="alert">
          <Icon name="warning" className="goals-error-icon" />
          <div>
            <strong>{errorToast.title}</strong>
            <p>{errorToast.message}</p>
            {errorToast.detail && <small>{errorToast.detail}</small>}
          </div>
          <button
            type="button"
            aria-label={uk.goals.closeNotice}
            onClick={() => setErrorToast(null)}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
