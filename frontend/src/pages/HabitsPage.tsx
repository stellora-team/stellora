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
import {
  createHabit,
  deleteHabit,
  loadHomeData,
  updateHabit,
  type ApiHabit,
  type CreateHabitDetails,
} from '../services/homeService';
import {
  getHabitHistory,
  setHabitCompletedToday,
  type HabitCompletion,
} from '../services/habitsService';
import './HabitsPage.css';
import { uk } from '../locales/uk';

type NavKey =
  | 'main'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistic'
  | 'diary'
  | 'profile';

type HabitsPageProps = {
  userName?: string;
  userId?: string;
  onBack?: () => void;
  onNavigate?: (page: NavKey) => void;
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

type HabitFrequency = 'daily' | 'selected-days' | 'interval';
type HabitModalMode = 'create' | 'edit';

const frequencyOptions: Array<{ value: HabitFrequency; label: string }> = [
  { value: 'daily', label: uk.habits.everyDay },
  { value: 'selected-days', label: uk.habits.selectedDays },
  { value: 'interval', label: uk.habits.interval },
];

function frequencyFromDays(days: number[]): HabitFrequency {
  if (days.length === 7) return 'daily';
  if (days.length === 1) return 'interval';
  return 'selected-days';
}

function daysForFrequency(frequency: HabitFrequency): number[] {
  const currentDay = new Date().getDay() || 7;
  if (frequency === 'daily') return [1, 2, 3, 4, 5, 6, 7];
  if (frequency === 'selected-days') return [1, 3, 5];
  return [currentDay];
}

function HabitModal({
  mode,
  habit,
  busy,
  onClose,
  onSubmit,
  onDelete,
}: {
  mode: HabitModalMode;
  habit: ApiHabit | null;
  busy: boolean;
  onClose: () => void;
  onSubmit: (details: CreateHabitDetails) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [title, setTitle] = useState(habit?.title ?? '');
  const [frequency, setFrequency] = useState<HabitFrequency>(
    habit ? frequencyFromDays(habit.scheduledDays) : 'daily',
  );
  const [formError, setFormError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError(uk.habits.formNameRequired);
      return;
    }

    setFormError('');
    try {
      await onSubmit({
        title: trimmedTitle,
        description: habit?.description ?? '',
        scheduledDays: daysForFrequency(frequency),
        ...(habit?.categoryId ? { categoryId: habit.categoryId } : {}),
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
    <div className="habit-modal-backdrop" onMouseDown={onClose}>
      <div
        className="habit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="habit-modal-heading">
          <h2 id="habit-modal-title">
            {mode === 'create' ? uk.habits.createHabit : uk.habits.editHabit}
          </h2>
          <button type="button" className="habit-modal-close" onClick={onClose} aria-label={uk.actions.close}>
            ×
          </button>
        </div>
        <form className="habit-modal-form" onSubmit={(event) => void submit(event)}>
          <label>
            <span>{uk.habits.habitName}</span>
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
          <fieldset className="habit-frequency">
            <legend>{uk.habits.regularity}</legend>
            <div className="habit-frequency-options">
              {frequencyOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={frequency === option.value ? 'is-selected' : ''}
                  onClick={() => setFrequency(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
          {formError && <p className="habit-modal-error" role="alert">{formError}</p>}
          <div className={`habit-modal-actions${mode === 'edit' ? ' is-editing' : ''}`}>
            {mode === 'edit' && (
              <button type="button" className="habit-modal-delete" onClick={() => void remove()} disabled={busy}>
                ▤ {uk.actions.delete}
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

  const loadHabits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadHomeData();
      setHabits(data.habits);
      setLoadFailed(false);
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
  }

  function openCreateHabitModal() {
    onAddHabit?.();
    setEditingHabit(null);
    setModalMode('create');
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
      await loadHabits();
      setSelectedId(savedHabit.id);
      setModalMode(null);
      setEditingHabit(null);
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
          busy={modalBusy}
          onClose={closeHabitModal}
          onSubmit={saveHabit}
          onDelete={removeHabit}
        />
      )}
      <nav className="habits-mobile-nav" aria-label={uk.navigation.primary}>
        <button type="button" onClick={onBack}>{uk.navigation.home}</button>
        <button type="button" className="is-active">{uk.navigation.habits}</button>
        <button type="button" onClick={() => onNavigate?.('space')}>{uk.navigation.space}</button>
        <button type="button" onClick={() => onNavigate?.('profile')}>{uk.navigation.profile}</button>
      </nav>
    </div>
  );
}
