import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import logoIcon from '../assets/icons/logo.svg';
import { useNotifications } from '../components/useNotifications';
import Sidebar, { type SidebarPage } from '../components/Sidebar';
import ReminderModal, {
  ReminderRow,
  type ReminderDraft,
  type ReminderTarget,
} from '../components/ReminderModal';
import {
  createHabit,
  deleteHabit,
  loadHomeData,
  updateHabit,
  type ApiCategory,
  type ApiHabit,
  type CreateHabitDetails,
} from '../services/homeService';
import {
  clearReminders,
  findReminder,
  habitSummary,
  nextHabitDue,
  readHabitConfig,
  saveReminder,
  writeHabitConfig,
  type ReminderInfo,
} from '../services/reminderService';
import {
  getHabitHistory,
  setHabitCompletedToday,
  type HabitCompletion,
} from '../services/habitsService';
import './HabitsPage.css';
import { uk } from '../locales/uk';

type HabitsPageProps = {
  userName?: string;
  userId?: string;
  onBack?: () => void;
  onNavigate?: (page: SidebarPage) => void;
  onAddHabit?: () => void;
  onEditHabit?: (habit: ApiHabit) => void;
};

function toISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatFrequency(days: number[]): string {
  if (days.length === 7) return uk.habits.everyDay;
  if ([1, 2, 3, 4, 5].every((day) => days.includes(day)) && days.length === 5) return uk.habits.weekdays;
  return uk.habits.onSchedule;
}

type HabitModalMode = 'create' | 'edit';
type ScheduleTab = 'daily' | 'selected';
type HabitReminderForm = { title: string; categoryId: string; days: boolean[] };

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const ALL_DAYS = [true, true, true, true, true, true, true];
const SOME_DAYS = [true, false, true, false, true, false, false];
const DEFAULT_REMINDER: ReminderDraft = { date: '', time: '20:00', enabled: true };

function daysOf(scheduled: number[]): boolean[] {
  return Array.from({ length: 7 }, (_, index) => scheduled.includes(index + 1));
}

function scheduledFrom(days: boolean[]): number[] {
  return days.flatMap((on, index) => (on ? [index + 1] : []));
}

async function scheduleHabitReminder(
  habitId: string,
  time: string,
  days: boolean[],
): Promise<void> {
  const due = nextHabitDue(time, days);
  if (due === null) return;
  try {
    await saveReminder('habit', habitId, due);
    writeHabitConfig(habitId, { time, days });
  } catch {
    return;
  }
}

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function HabitModal({
  mode,
  habit,
  categories,
  defaultCategoryId,
  busy,
  suspended,
  reminderVersion,
  getReminderSummary,
  onClose,
  onSubmit,
  onDelete,
  onOpenReminder,
}: {
  mode: HabitModalMode;
  habit: ApiHabit | null;
  categories: ApiCategory[];
  defaultCategoryId: string;
  busy: boolean;
  suspended: boolean;
  reminderVersion: number;
  getReminderSummary: (days: boolean[]) => string | null;
  onClose: () => void;
  onSubmit: (details: CreateHabitDetails) => Promise<void>;
  onDelete: () => Promise<void>;
  onOpenReminder: (form: HabitReminderForm) => void;
}) {
  const [title, setTitle] = useState(habit?.title ?? '');
  const [categoryId, setCategoryId] = useState(habit?.categoryId ?? defaultCategoryId);
  const [days, setDays] = useState<boolean[]>(() =>
    habit ? daysOf(habit.scheduledDays) : ALL_DAYS,
  );
  const [tab, setTab] = useState<ScheduleTab>(() =>
    !habit || habit.scheduledDays.length === 7 ? 'daily' : 'selected',
  );
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [formError, setFormError] = useState('');

  const selectedCategory = categories.find((item) => String(item.id) === String(categoryId));

  function chooseTab(next: ScheduleTab) {
    setTab(next);
    setFormError('');
    if (next === 'daily') setDays(ALL_DAYS);
    else if (days.every(Boolean)) setDays(SOME_DAYS);
  }

  function toggleDay(index: number) {
    if (tab === 'daily') return;
    setFormError('');
    setDays((current) => current.map((on, position) => (position === index ? !on : on)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError(uk.habits.formNameRequired);
      return;
    }
    if (!days.some(Boolean)) {
      setFormError('Обери хоча б один день.');
      return;
    }

    setFormError('');
    try {
      await onSubmit({
        title: trimmedTitle,
        description: habit?.description ?? '',
        scheduledDays: scheduledFrom(days),
        ...(categoryId ? { categoryId } : {}),
      });
    } catch (requestError) {
      setFormError(
        requestError instanceof Error ? requestError.message : uk.habits.saveError,
      );
    }
  }

  async function remove() {
    setFormError('');
    try {
      await onDelete();
    } catch (requestError) {
      setFormError(
        requestError instanceof Error ? requestError.message : uk.habits.deleteError,
      );
    }
  }

  return (
    <div
      className={`habit-modal-backdrop${suspended ? ' is-suspended' : ''}`}
      onMouseDown={onClose}
    >
      <div
        className="habit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
        onMouseDown={(event) => {
          event.stopPropagation();
          if (!(event.target instanceof Element)) return;
          if (!event.target.closest('.habit-category')) setCategoryOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          if (categoryOpen) setCategoryOpen(false);
          else if (!busy) onClose();
        }}
      >
        <div className="habit-modal-heading">
          <h2 id="habit-modal-title">
            {mode === 'create' ? 'Нова звичка' : uk.habits.editHabit}
          </h2>
          <button type="button" className="habit-modal-close" onClick={onClose} aria-label={uk.actions.close}>
            <CloseGlyph />
          </button>
        </div>
        <form className="habit-modal-form" onSubmit={(event) => void submit(event)} noValidate>
          <label className="habit-field">
            <span className="habit-modal-label">Назва звички</span>
            <input
              autoFocus
              value={title}
              maxLength={60}
              placeholder={uk.habits.placeholder}
              onChange={(event) => {
                setTitle(event.target.value);
                setFormError('');
              }}
            />
          </label>

          <div className={`habit-field habit-category${categoryOpen ? ' is-open' : ''}`}>
            <span className="habit-modal-label" id="habit-category-label">Категорія</span>
            <button
              type="button"
              className="habit-select-trigger"
              aria-haspopup="listbox"
              aria-expanded={categoryOpen}
              aria-labelledby="habit-category-label"
              disabled={busy}
              onClick={() => setCategoryOpen((open) => !open)}
            >
              <i className="habit-dot" />
              <span>{selectedCategory?.name ?? 'Оберіть категорію'}</span>
              <ChevronDown />
            </button>
            {categoryOpen && (
              <div className="habit-select-options" role="listbox" aria-labelledby="habit-category-label">
                {categories.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={String(option.id) === String(categoryId)}
                    className={String(option.id) === String(categoryId) ? 'is-selected' : ''}
                    onClick={() => {
                      setCategoryId(String(option.id));
                      setCategoryOpen(false);
                    }}
                  >
                    <i className="habit-dot" />
                    <span>{option.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="habit-field">
            <span className="habit-modal-label">Розклад</span>
            <div className="habit-schedule-tabs" role="tablist" aria-label="Розклад">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'daily'}
                className={tab === 'daily' ? 'is-selected' : ''}
                onClick={() => chooseTab('daily')}
              >
                Щодня
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'selected'}
                className={tab === 'selected' ? 'is-selected' : ''}
                onClick={() => chooseTab('selected')}
              >
                Дні тижня
              </button>
            </div>
            <div className="habit-day-chips">
              {WEEKDAY_LABELS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={days[index]}
                  className={days[index] ? 'is-selected' : ''}
                  disabled={tab === 'daily'}
                  onClick={() => toggleDay(index)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ReminderRow
            kind="habit"
            entityId={habit ? habit.id : null}
            version={reminderVersion}
            summary={getReminderSummary(days)}
            disabled={busy}
            onOpen={() => onOpenReminder({ title, categoryId: String(categoryId ?? ''), days })}
          />

          {formError && <p className="habit-modal-error" role="alert">{formError}</p>}
          <div className={`habit-modal-actions${mode === 'edit' ? ' is-editing' : ''}`}>
            {mode === 'edit' && (
              <button type="button" className="habit-modal-delete" onClick={() => void remove()} disabled={busy}>
                {uk.actions.delete}
              </button>
            )}
            <button type="button" className="habit-modal-cancel" onClick={onClose} disabled={busy}>
              {uk.actions.cancel}
            </button>
            <button type="submit" className="habit-modal-submit" disabled={busy}>
              {busy ? uk.actions.saving : mode === 'create' ? uk.habits.createHabit : uk.actions.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function HabitsPage({
  userName,
  onBack,
  onNavigate,
  onAddHabit,
  onEditHabit,
}: HabitsPageProps) {
  const { notifyError } = useNotifications();
  const [habits, setHabits] = useState<ApiHabit[]>([]);
  const [todayCompletedIds, setTodayCompletedIds] = useState<Set<string>>(new Set());
  const [today, setToday] = useState(() => toISO(new Date()));
  const [selectedId, setSelectedId] = useState('');
  const [history, setHistory] = useState<HabitCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);
  const [modalMode, setModalMode] = useState<HabitModalMode | null>(null);
  const [editingHabit, setEditingHabit] = useState<ApiHabit | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [defaultCategoryId, setDefaultCategoryId] = useState('');
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [reminderState, setReminderState] = useState<{
    target: ReminderTarget;
    existing: ReminderInfo | null;
    draft: ReminderDraft | null;
  } | null>(null);
  const [reminderVersion, setReminderVersion] = useState(0);
  const [habitDraft, setHabitDraft] = useState<ReminderDraft | null>(null);

  const loadHabits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadHomeData();
      setHabits(data.habits);
      setLoadFailed(false);
      setCategories(data.categories);
      setDefaultCategoryId((current) => current || data.categories[0]?.id || '');
      setTodayCompletedIds(
        new Set(
          data.dashboard.habits.items
            .filter((habit) => habit.isCompletedToday)
            .map((habit) => habit.id),
        ),
      );
      setToday(data.dashboard.today);
      setSelectedId((current) => current || data.habits[0]?.id || '');
    } catch (requestError) {
      setLoadFailed(true);
      setError(requestError instanceof Error ? requestError.message : uk.habits.loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadHabits);
  }, [loadHabits]);

  const selectedHabit = habits.find((habit) => habit.id === selectedId) ?? null;

  const loadHistory = useCallback(async (habitId: string) => {
    setHistoryLoading(true);
    setError('');
    try {
      setHistory(await getHabitHistory(habitId));
      setHistoryLoadFailed(false);
    } catch (requestError) {
      setHistory([]);
      setHistoryLoadFailed(true);
      setError(requestError instanceof Error ? requestError.message : uk.habits.loadHistoryError);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) void Promise.resolve().then(() => loadHistory(selectedId));
  }, [loadHistory, selectedId]);

  const completedDates = useMemo(
    () => new Set(history.map((item) => item.completedOn)),
    [history],
  );
  const calendarDays = useMemo(() => {
    const end = new Date(`${today}T00:00:00`);
    return Array.from({ length: 30 }, (_, index) => toISO(addDays(end, index - 29)));
  }, [today]);

  const streak = useMemo(() => {
    let count = 0;
    for (let date = today; completedDates.has(date); date = toISO(addDays(new Date(`${date}T00:00:00`), -1))) {
      count += 1;
    }
    return count;
  }, [completedDates, today]);

  async function toggleToday(habit: ApiHabit) {
    if (busyId) return;
    const completed = todayCompletedIds.has(habit.id);
    setBusyId(habit.id);
    setError('');
    try {
      await setHabitCompletedToday(habit.id, !completed);
      setTodayCompletedIds((current) => {
        const next = new Set(current);
        if (completed) next.delete(habit.id);
        else next.add(habit.id);
        return next;
      });
      if (habit.id === selectedId) {
        setHistory((current) =>
          completed
            ? current.filter((item) => item.completedOn !== today)
            : [{ id: `local-${today}`, completedOn: today, createdAtUtc: new Date().toISOString() }, ...current],
        );
      } else if (!completed) {
        setSelectedId(habit.id);
      }
    } catch (requestError) {
      const message = requestError instanceof Error
        ? requestError.message
        : uk.habits.updateCompletionError;
      setError(message);
      notifyError(message);
    } finally {
      setBusyId('');
    }
  }

  function closeHabitModal() {
    if (modalBusy) return;
    setModalMode(null);
    setEditingHabit(null);
    setHabitDraft(null);
    setReminderState(null);
  }

  function openCreateHabitModal() {
    onAddHabit?.();
    setEditingHabit(null);
    setHabitDraft(DEFAULT_REMINDER);
    setModalMode('create');
  }

  function getReminderSummary(days: boolean[]): string | null {
    if (!days.some(Boolean)) return null;
    if (modalMode === 'edit' && editingHabit) {
      const config = readHabitConfig(editingHabit.id);
      return config ? habitSummary(config.time, days) : null;
    }
    return habitDraft && habitDraft.enabled && habitDraft.time
      ? habitSummary(habitDraft.time, days)
      : null;
  }

  async function openHabitReminder(form: HabitReminderForm) {
    const habitId = modalMode === 'edit' && editingHabit ? editingHabit.id : null;
    const category = categories.find((item) => String(item.id) === form.categoryId);
    let existing: ReminderInfo | null = null;
    let draft: ReminderDraft | null = habitDraft;
    if (habitId) {
      const config = readHabitConfig(habitId);
      draft = config ? { date: '', time: config.time, enabled: true } : null;
      if (config) {
        try {
          existing = await findReminder('habit', habitId);
        } catch {
          existing = null;
        }
      }
    }
    setReminderState({
      existing,
      draft,
      target: {
        kind: 'habit',
        entityId: habitId,
        title: form.title.trim() || 'Нова звичка',
        meta: `Звичка · ${category?.name ?? 'Без категорії'}`,
        backLabel: habitId ? uk.habits.editHabit : 'Нова звичка',
        days: form.days,
      },
    });
  }

  function openEditHabitModal(habit: ApiHabit) {
    onEditHabit?.(habit);
    setEditingHabit(habit);
    setModalMode('edit');
  }

  async function saveHabit(details: CreateHabitDetails) {
    if (modalBusy) return;
    const categoryId = details.categoryId || defaultCategoryId;
    if (!categoryId) {
      throw new Error(uk.habits.categoryError);
    }
    setModalBusy(true);
    try {
      const payload = { ...details, categoryId };
      const savedHabit = modalMode === 'edit' && editingHabit
        ? await updateHabit(editingHabit.id, payload)
        : await createHabit(payload);
      const savedDays = daysOf(payload.scheduledDays);
      if (modalMode === 'edit' && editingHabit) {
        const config = readHabitConfig(savedHabit.id);
        if (config) await scheduleHabitReminder(savedHabit.id, config.time, savedDays);
      } else if (habitDraft && habitDraft.enabled && habitDraft.time) {
        await scheduleHabitReminder(savedHabit.id, habitDraft.time, savedDays);
      }
      await loadHabits();
      setSelectedId(savedHabit.id);
      setModalMode(null);
      setEditingHabit(null);
      setHabitDraft(null);
    } catch (requestError) {
      notifyError(requestError instanceof Error ? requestError.message : uk.habits.saveError);
      throw requestError;
    } finally {
      setModalBusy(false);
    }
  }

  async function removeHabit() {
    if (!editingHabit || modalBusy) return;
    if (!window.confirm(`${uk.habits.deleteConfirmation} «${editingHabit.title}»?`)) return;
    setModalBusy(true);
    try {
      await deleteHabit(editingHabit.id);
      void clearReminders('habit', editingHabit.id);
      setSelectedId('');
      setHistory([]);
      await loadHabits();
      setModalMode(null);
      setEditingHabit(null);
    } catch (requestError) {
      notifyError(requestError instanceof Error ? requestError.message : uk.habits.deleteError);
      throw requestError;
    } finally {
      setModalBusy(false);
    }
  }

  function handleHabitMenuClick(
    event: MouseEvent<HTMLButtonElement>,
    habit: ApiHabit,
  ) {
    event.stopPropagation();
    openEditHabitModal(habit);
  }

  return (
    <div className="habits-page">
      <header className="habits-header">
        <button type="button" className="habits-back" onClick={onBack}>← {uk.actions.backHome}</button>
        <div className="habits-brand">Stellora<img src={logoIcon} alt="" /></div>
        <span className="habits-greeting">{userName ? `${uk.habits.greeting}, ${userName}` : ''}</span>
      </header>
      <div className="habits-shell">
      <Sidebar activePage="habits" onNavigate={onNavigate} />
      <main className="habits-content">
        <div className="habits-heading">
          <div>
            <p className="habits-eyebrow">{uk.habits.dailyProgress}</p>
            <h1>{uk.habits.title}</h1>
          </div>
          <div className="habits-heading-actions">
            <button type="button" className="habit-add-button" onClick={openCreateHabitModal}>
              {uk.habits.newHabit}
            </button>
            <button type="button" className="habits-back secondary" onClick={onBack}>{uk.actions.backHome}</button>
          </div>
        </div>
        {error && (
          <div className="habits-error" role="alert">
            <span>{error}</span>
            {(loadFailed || historyLoadFailed) && (
              <button
                type="button"
                onClick={() => void (loadFailed ? loadHabits() : loadHistory(selectedId))}
              >
                {uk.actions.retry}
              </button>
            )}
          </div>
        )}
        {loading ? (
          <div className="habits-empty" role="status">{uk.home.loadingHabits}</div>
        ) : habits.length === 0 ? (
          <div className="habits-empty">{uk.habits.noHabits}</div>
        ) : (
          <div className="habits-layout">
            <section className="habits-list-card">
              <div className="habits-list-heading">
                <h2>{uk.habits.list}</h2>
              </div>
              <ul>
                {habits.map((habit) => {
                  const done = todayCompletedIds.has(habit.id);
                  return (
                    <li key={habit.id} className={habit.id === selectedId ? 'is-selected' : ''}>
                      <button type="button" className="habit-select" onClick={() => setSelectedId(habit.id)}>
                        <strong>{habit.title}</strong>
                        <small>{formatFrequency(habit.scheduledDays)}</small>
                      </button>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        aria-label={`${uk.habits.completedToday}: ${habit.title}`}
                        className={`habit-check${done ? ' is-done' : ''}`}
                        disabled={busyId === habit.id}
                        onClick={() => void toggleToday(habit)}
                      >
                        {done ? '✓' : ''}
                      </button>
                      <button
                        type="button"
                        className="habit-menu-button"
                        aria-label={`${uk.habits.editHabitLabel}: ${habit.title}`}
                        onClick={(event) => handleHabitMenuClick(event, habit)}
                      >
                        ⋮
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
            {selectedHabit && (
              <section className="habit-history-card">
                <div className="habit-history-heading">
                  <div><p className="habits-eyebrow">{uk.habits.history}</p><h2>{selectedHabit.title}</h2></div>
                  <div className="habit-streak"><strong>{streak}</strong><span>{uk.habits.streak}</span></div>
                </div>
                {historyLoading ? <p className="habits-muted" role="status">{uk.home.loadingHistory}</p> : (
                  <>
                    <div className="habit-calendar" aria-label={uk.habits.last30Days}>
                      {calendarDays.map((date) => (
                        <div key={date} className={`habit-calendar-day${completedDates.has(date) ? ' is-done' : ''}${date === today ? ' is-today' : ''}`} title={formatDate(date)}>
                          <span>{new Date(`${date}T00:00:00`).getDate()}</span>
                        </div>
                      ))}
                    </div>
                    {history.length === 0 ? <p className="habits-muted">{uk.habits.noHistory}</p> : (
                      <ul className="habit-history-list">
                        {history.map((item) => <li key={item.id}><span>{formatDate(item.completedOn)}</span><b>{uk.habits.completedCount}</b></li>)}
                      </ul>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
        )}
      </main>
      {modalMode && (
        <HabitModal
          key={`${modalMode}-${editingHabit?.id ?? 'new'}`}
          mode={modalMode}
          habit={editingHabit}
          categories={categories}
          defaultCategoryId={defaultCategoryId}
          busy={modalBusy}
          suspended={reminderState !== null}
          reminderVersion={reminderVersion}
          getReminderSummary={getReminderSummary}
          onClose={closeHabitModal}
          onSubmit={saveHabit}
          onDelete={removeHabit}
          onOpenReminder={(form) => void openHabitReminder(form)}
        />
      )}
      {reminderState && (
        <ReminderModal
          key={`habit-${reminderState.target.entityId ?? 'new'}`}
          target={reminderState.target}
          existing={reminderState.existing}
          draft={reminderState.draft}
          onDraft={setHabitDraft}
          onClose={() => setReminderState(null)}
          onSaved={() => {
            setReminderVersion((current) => current + 1);
            setReminderState(null);
          }}
        />
      )}
      </div>
    </div>
  );
}