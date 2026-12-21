import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  clockOf,
  disableReminder,
  dmyOf,
  dueAtOf,
  findReminder,
  habitSummary,
  isoOf,
  lastReminderDue,
  nextHabitDue,
  saveReminder,
  stampOf,
  writeHabitConfig,
  type ReminderInfo,
  type ReminderKind,
} from '../services/reminderService';
import { permissionState, requestPermission } from '../services/notificationService';
import './ReminderModal.css';

export interface ReminderTarget {
  kind: ReminderKind;
  entityId: string | null;
  title: string;
  meta: string;
  color?: string;
  backLabel: string;
  deadlineLabel?: string;
  defaultDate?: string;
  days?: boolean[];
}

export interface ReminderDraft {
  date: string;
  time: string;
  enabled: boolean;
}

type IconName =
  | 'bell'
  | 'back'
  | 'close'
  | 'calendar'
  | 'clock'
  | 'chevron'
  | 'chevronRight'
  | 'info'
  | 'alert'
  | 'flag'
  | 'target'
  | 'task'
  | 'habit'
  | 'repeat';

const ICONS: Record<IconName, ReactNode> = {
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.01" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="M12 7v6M12 16.5v.01" stroke="#fff" />
    </>
  ),
  flag: <path d="M6 21V4m0 1h11l-2 4 2 4H6" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </>
  ),
  task: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  habit: (
    <>
      <path d="M20 12a8 8 0 0 0-14-5.3M4 12a8 8 0 0 0 14 5.3" />
      <path d="M6 3v4h4M18 21v-4h-4" />
    </>
  ),
  repeat: (
    <>
      <path d="M20 12a8 8 0 0 0-14-5.3M4 12a8 8 0 0 0 14 5.3" />
      <path d="M6 3v4h4M18 21v-4h-4" />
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

const KIND_ICON: Record<ReminderKind, IconName> = {
  task: 'task',
  goal: 'target',
  habit: 'habit',
};

const KIND_COLOR: Record<ReminderKind, string> = {
  task: '#E0675A',
  goal: '#B06CF5',
  habit: '#B06CF5',
};

const WEEKDAYS = ['П', 'В', 'С', 'Ч', 'П', 'С', 'Н'];
const EVERY_DAY = [true, true, true, true, true, true, true];

export function ReminderRow({
  kind,
  entityId,
  version = 0,
  summary,
  disabled,
  onOpen,
}: {
  kind: ReminderKind;
  entityId: string | null;
  version?: number;
  summary?: string | null;
  disabled?: boolean;
  onOpen: (existing: ReminderInfo | null) => void;
}) {
  const [info, setInfo] = useState<ReminderInfo | null>(null);
  const [loaded, setLoaded] = useState(summary !== undefined || !entityId);
  const lastDue = entityId && summary === undefined ? lastReminderDue(kind, entityId) : null;

  useEffect(() => {
    if (summary !== undefined || !entityId) return;
    let alive = true;
    findReminder(kind, entityId)
      .then((found) => {
        if (!alive) return;
        setInfo(found);
        setLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        setInfo(null);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [kind, entityId, version, summary]);

  const shownDue = info ? info.dueAt : lastDue;
  const fired = summary === undefined && shownDue !== null && shownDue <= Date.now();
  const text =
    summary !== undefined
      ? summary
      : shownDue !== null
        ? `${stampOf(shownDue)}${fired ? ' · надіслано' : ''}`
        : null;
  const configured = Boolean(text);

  return (
    <div className={`rm-row-frame${configured ? ' is-set' : ''}`}>
      <button
        type="button"
        className="rm-row"
        disabled={disabled || !loaded}
        onClick={() => onOpen(info)}
      >
        <span className="rm-row-icon">
          <Icon name="bell" />
        </span>
        <span className="rm-row-text">
          <strong>Нагадування</strong>
          <span>{configured ? text : 'Не налаштовано'}</span>
        </span>
        <span className="rm-row-action">
          {configured ? 'Змінити' : 'Налаштувати'}
          <Icon name="chevronRight" />
        </span>
      </button>
    </div>
  );
}

function PickerField({
  type,
  value,
  placeholder,
  invalid,
  disabled,
  label,
  onChange,
}: {
  type: 'date' | 'time';
  value: string;
  placeholder: string;
  invalid?: boolean;
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
}) {
  const shown = type === 'date' ? dmyOf(value) : value;

  function open(event: ReactMouseEvent<HTMLInputElement>) {
    try {
      event.currentTarget.showPicker();
    } catch {
      return;
    }
  }

  return (
    <span className={`rm-field${invalid ? ' is-invalid' : ''}${value ? '' : ' is-empty'}`}>
      <Icon name={type === 'date' ? 'calendar' : 'clock'} className="rm-field-icon" />
      <span className="rm-field-text">{shown || placeholder}</span>
      <Icon name="chevron" className="rm-field-chevron" />
      <input
        className="rm-field-native"
        type={type}
        value={value}
        aria-label={label}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={open}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

export default function ReminderModal({
  target,
  existing,
  draft,
  onClose,
  onSaved,
  onDraft,
}: {
  target: ReminderTarget;
  existing: ReminderInfo | null;
  draft?: ReminderDraft | null;
  onClose: () => void;
  onSaved: () => void;
  onDraft?: (value: ReminderDraft) => void;
}) {
  const isHabit = target.kind === 'habit';
  const days = target.days && target.days.length === 7 ? target.days : EVERY_DAY;
  const color = target.color ?? KIND_COLOR[target.kind];
  const isEdit = Boolean(existing);

  const upcomingExisting = existing && existing.dueAt > Date.now() ? existing : null;
  const [date, setDate] = useState(() =>
    upcomingExisting ? isoOf(upcomingExisting.dueAt) : (draft?.date ?? ''),
  );
  const [time, setTime] = useState(() => {
    if (upcomingExisting) return clockOf(upcomingExisting.dueAt);
    if (draft) return draft.time;
    return isHabit ? '20:00' : '';
  });
  const [enabled, setEnabled] = useState(draft ? draft.enabled : true);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const modalRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    modalRef.current?.focus();
  }, []);

  const todayIso = isoOf(Date.now());
  const nowClock = clockOf(Date.now());

  let dateError = '';
  let timeError = '';
  if (!isHabit) {
    if (!date) {
      if (submitted) dateError = 'Обери дату нагадування.';
    } else if (date < todayIso) {
      dateError = 'Обери майбутню дату нагадування.';
    }
    if (!time) {
      if (submitted) timeError = 'Обери час нагадування.';
    } else if (date === todayIso && time <= nowClock) {
      timeError = 'Цей час уже минув.';
    }
  } else if (!time && submitted) {
    timeError = 'Обери час нагадування.';
  }

  const showTodayHint = !isHabit && date === todayIso && Boolean(timeError);
  const formValid = enabled ? !dateError && !timeError && (isHabit || Boolean(date)) && Boolean(time) : true;
  const dueAt = !isHabit && date && time ? dueAtOf(date, time) : null;
  const upcomingStamp =
    !isHabit && isEdit && enabled && formValid && dueAt !== null ? stampOf(dueAt) : '';
  const habitDue = isHabit && time ? nextHabitDue(time, days) : null;

  async function submit() {
    if (busy) return;
    setSubmitted(true);
    setFailure('');
    if (!formValid) return;
    if (enabled && permissionState() === 'default') void requestPermission();

    if (!target.entityId) {
      onDraft?.({ date, time, enabled });
      onClose();
      return;
    }

    setBusy(true);
    try {
      if (!enabled) {
        await disableReminder(target.kind, target.entityId);
      } else if (isHabit) {
        const due = nextHabitDue(time, days);
        if (due === null) {
          setFailure('Не вдалося визначити наступну дату нагадування.');
          setBusy(false);
          return;
        }
        await saveReminder('habit', target.entityId, due, existing?.id);
        writeHabitConfig(target.entityId, { time, days });
      } else if (dueAt !== null) {
        await saveReminder(target.kind, target.entityId, dueAt, existing?.id);
      }
      onSaved();
    } catch {
      setFailure('Не вдалося зберегти нагадування. Спробуй ще раз.');
      setBusy(false);
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && !busy) {
      event.stopPropagation();
      onClose();
    }
  }

  const iconStyle = {
    '--rm-color': color,
  } as CSSProperties;

  return (
    <div
      className="rm-backdrop"
      onMouseDown={() => {
        if (!busy) onClose();
      }}
    >
      <section
        ref={modalRef}
        tabIndex={-1}
        className="rm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rm-title"
        style={iconStyle}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="rm-top">
          <button type="button" className="rm-back" onClick={onClose} disabled={busy}>
            <Icon name="back" />
            <span>{target.backLabel}</span>
          </button>
          <button
            type="button"
            className="rm-close"
            aria-label="Закрити"
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="rm-rule rm-rule--top" />

        <header className="rm-head">
          <span className="rm-head-icon">
            <Icon name="bell" />
          </span>
          <div>
            <h2 id="rm-title">{isEdit ? 'Редагувати нагадування' : 'Нове нагадування'}</h2>
            <p>Сповіщення надійде в обраний час</p>
          </div>
        </header>

        <div className="rm-target">
          <span className="rm-target-icon">
            <Icon name={KIND_ICON[target.kind]} />
          </span>
          <div>
            <strong>{target.title}</strong>
            <span>
              <i />
              {target.meta}
            </span>
          </div>
        </div>

        {target.deadlineLabel && (
          <div className="rm-deadline">
            <Icon name="flag" />
            <strong>{target.deadlineLabel}</strong>
            <span>довідково</span>
          </div>
        )}

        {isHabit ? (
          <>
            <div className="rm-label">Розклад звички</div>
            <div className="rm-schedule">
              <Icon name="repeat" className="rm-schedule-icon" />
              <strong>{days.every(Boolean) ? 'Щодня' : 'Дні тижня'}</strong>
              <span className="rm-days" aria-hidden="true">
                {WEEKDAYS.map((name, index) => (
                  <i key={index} className={days[index] ? 'is-on' : ''}>
                    {name}
                  </i>
                ))}
              </span>
            </div>
            <p className="rm-note">
              <Icon name="info" />
              Береться з налаштувань звички · лише перегляд
            </p>

            <div className="rm-label">Час нагадування *</div>
            <PickerField
              type="time"
              value={time}
              placeholder="Обери час"
              invalid={Boolean(timeError)}
              disabled={busy}
              label="Час нагадування"
              onChange={setTime}
            />
            {timeError ? (
              <p className="rm-error">
                <Icon name="alert" />
                {timeError}
              </p>
            ) : (
              habitDue !== null && (
                <p className="rm-hint">
                  Нагадування надходитиме {habitSummary(time, days).toLocaleLowerCase('uk-UA')}
                </p>
              )
            )}
          </>
        ) : (
          <>
            <div className="rm-grid">
              <div>
                <div className="rm-label">Дата нагадування *</div>
                <PickerField
                  type="date"
                  value={date}
                  placeholder="Обери дату"
                  invalid={Boolean(dateError)}
                  disabled={busy}
                  label="Дата нагадування"
                  onChange={setDate}
                />
              </div>
              <div>
                <div className="rm-label">Час нагадування *</div>
                <PickerField
                  type="time"
                  value={time}
                  placeholder="Обери час"
                  invalid={Boolean(timeError)}
                  disabled={busy}
                  label="Час нагадування"
                  onChange={setTime}
                />
              </div>
            </div>
            {(dateError || timeError) && (
              <div className={`rm-grid rm-grid--messages${dateError && timeError ? ' is-wrap' : ''}`}>
                <div>
                  {dateError ? (
                    <p className="rm-error">
                      <Icon name="alert" />
                      {dateError}
                    </p>
                  ) : (
                    showTodayHint && (
                      <p className="rm-today">{`Сьогодні ${dmyOf(todayIso).slice(0, 5)} · зараз ${nowClock}`}</p>
                    )
                  )}
                </div>
                <div>
                  {timeError && (
                    <p className="rm-error">
                      <Icon name="alert" />
                      {timeError}
                    </p>
                  )}
                </div>
              </div>
            )}
            {upcomingStamp && (
              <div className="rm-upcoming">
                <Icon name="clock" />
                <span>Наступне нагадування: {upcomingStamp}</span>
              </div>
            )}
          </>
        )}

        <div className="rm-rule" />

        <div className="rm-toggle">
          <div>
            <strong>Нагадування {enabled ? 'увімкнено' : 'вимкнено'}</strong>
            <span>Отримати повідомлення в запланований час</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Нагадування"
            className={`rm-switch${enabled ? ' is-on' : ''}`}
            disabled={busy}
            onClick={() => setEnabled((value) => !value)}
          >
            <i />
          </button>
        </div>

        {failure && (
          <p className="rm-error rm-error--form" role="alert">
            <Icon name="alert" />
            {failure}
          </p>
        )}

        <div className="rm-actions">
          <button type="button" className="rm-cancel" onClick={onClose} disabled={busy}>
            Скасувати
          </button>
          <button type="button" className="rm-save" onClick={() => void submit()} disabled={busy}>
            {isEdit ? 'Зберегти зміни' : 'Зберегти'}
          </button>
        </div>
      </section>
    </div>
  );
}