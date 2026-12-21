import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import './NotificationCenter.css';
import { rollHabitReminders } from '../services/reminderService';
import {
  KIND_LABEL,
  KIND_PAGE,
  agoLabel,
  clockOf,
  fetchNotifications,
  isFresh,
  loadNotificationLookup,
  markNotificationRead,
  permissionState,
  readLater,
  readSeen,
  requestPermission,
  showSystemNotification,
  watchPermission,
  whenLabel,
  writeLater,
  writeSeen,
  type AppNotification,
  type NotificationKind,
  type NotificationLookup,
  type NotificationPage,
  type PermissionState,
} from '../services/notificationService';

interface NotificationCenterProps {
  onOpen?: (page: NotificationPage) => void;
  bell?: boolean;
}

interface Toast {
  item: AppNotification;
  shownAt: number;
}

const POLL_MS = 30000;
const LOOKUP_TTL_MS = 120000;
const TOAST_MS = 10000;
const TOAST_LIMIT = 3;

const KIND_TONE: Record<NotificationKind, { fg: string; bg: string }> = {
  task: { fg: '#E0675A', bg: 'rgba(224, 103, 90, 0.16)' },
  goal: { fg: '#B06CF5', bg: 'rgba(176, 108, 245, 0.16)' },
  habit: { fg: '#22D38A', bg: 'rgba(34, 211, 138, 0.16)' },
};

const BELL_PATH = 'M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z';

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={BELL_PATH} />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

function BellOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="#F5A31A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={BELL_PATH} />
      <path d="M10 19a2 2 0 0 0 4 0" />
      <path d="M4 4l16 16" />
    </svg>
  );
}

function GearIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="6" cy="6" r="5" />
      <path d="M6 3.2V6l1.8 1.1" />
    </svg>
  );
}

function KindIcon({ kind }: { kind: NotificationKind }) {
  const color = KIND_TONE[kind].fg;
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {kind === 'task' && (
        <>
          <rect x="5" y="4.5" width="14" height="16" rx="2.4" />
          <path d="M9 4.5h6v2.4H9z" />
          <path d="m9 13.5 2.2 2.2 4-4.2" />
        </>
      )}
      {kind === 'goal' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.6" />
          <circle cx="12" cy="12" r="1.2" fill={color} />
        </>
      )}
      {kind === 'habit' && (
        <>
          <path d="M20 11a8 8 0 0 0-14-4M4 4v3.6h3.6" />
          <path d="M4 13a8 8 0 0 0 14 4M20 20v-3.6h-3.6" />
        </>
      )}
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="#8F86B0" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M1 1l8 8M9 1l-8 8" />
    </svg>
  );
}

function newLabel(count: number): string {
  const m10 = count % 10;
  const m100 = count % 100;
  return `${count} ${m10 === 1 && m100 !== 11 ? 'нове' : 'нових'}`;
}

function KindBadge({ kind }: { kind: NotificationKind }) {
  return (
    <span className="notif-icon" style={{ background: KIND_TONE[kind].bg }}>
      <KindIcon kind={kind} />
    </span>
  );
}

export default function NotificationCenter({ onOpen, bell = true }: NotificationCenterProps) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [permission, setPermission] = useState<PermissionState>(() => permissionState());
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const [later, setLater] = useState<boolean>(() => readLater());
  const [hint, setHint] = useState(false);
  const [note, setNote] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const rootRef = useRef<HTMLDivElement | null>(null);
  const lookupRef = useRef<NotificationLookup | null>(null);
  const lookupAtRef = useRef(0);
  const seenRef = useRef<Set<string> | null>(null);
  const noteTimer = useRef<number | null>(null);
  const openItemRef = useRef<(item: AppNotification) => void>(() => undefined);

  const openItem = useCallback(
    (item: AppNotification) => {
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)));
      setToasts((prev) => prev.filter((toast) => toast.item.id !== item.id));
      setOpen(false);
      void markNotificationRead(item.id).catch(() => undefined);
      onOpen?.(KIND_PAGE[item.kind]);
    },
    [onOpen],
  );

  useEffect(() => {
    openItemRef.current = openItem;
  }, [openItem]);

  const poll = useCallback(async () => {
    try {
      if (!lookupRef.current || Date.now() - lookupAtRef.current > LOOKUP_TTL_MS) {
        lookupRef.current = await loadNotificationLookup();
        lookupAtRef.current = Date.now();
      }
      const next = await fetchNotifications(lookupRef.current);
      setItems(next);

      if (!seenRef.current) seenRef.current = readSeen();
      const seen = seenRef.current;
      const unseen = next.filter((item) => !seen.has(item.id));
      if (unseen.length === 0) return;
      unseen.forEach((item) => seen.add(item.id));
      writeSeen(seen);

      const announce = unseen
        .filter((item) => isFresh(item))
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(-TOAST_LIMIT);
      if (announce.length === 0) return;
      const stamp = Date.now();
      setToasts((prev) =>
        [...prev, ...announce.map((item) => ({ item, shownAt: stamp }))].slice(-TOAST_LIMIT),
      );
      announce.forEach((item) =>
        showSystemNotification(item, `${item.title} · ${clockOf(item.at)}`, () =>
          openItemRef.current(item),
        ),
      );
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    void poll();
    const timer = window.setInterval(() => void poll(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void poll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [poll]);

  useEffect(() => {
    void rollHabitReminders();
    const timer = window.setInterval(() => void rollHabitReminders(), 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => watchPermission(() => setPermission(permissionState())), []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setToasts((prev) => {
      const next = prev.filter((toast) => now - toast.shownAt < TOAST_MS);
      return next.length === prev.length ? prev : next;
    });
  }, [now]);

  useEffect(
    () => () => {
      if (noteTimer.current !== null) window.clearTimeout(noteTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = items.filter((item) => !item.read);
  const blocked =
    permission === 'denied' || permission === 'unsupported' || (permission === 'default' && asked);
  const showPanel = open && blocked && !later;

  const ask = () => {
    void requestPermission().then((next) => {
      setPermission(next);
      setAsked(true);
      if (next !== 'granted') {
        setLater(false);
        writeLater(false);
      }
      setHint(next === 'default');
    });
  };

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setHint(false);
    if (permission === 'default') ask();
  };

  const postpone = () => {
    setLater(true);
    writeLater(true);
    setOpen(false);
  };

  const configure = () => {
    if (permission === 'default') {
      ask();
      return;
    }
    setHint(true);
  };

  const openSettings = () => {
    if (permission === 'granted') {
      setNote(true);
      if (noteTimer.current !== null) window.clearTimeout(noteTimer.current);
      noteTimer.current = window.setTimeout(() => setNote(false), 2500);
      return;
    }
    setLater(false);
    writeLater(false);
    setHint(false);
    if (permission === 'default') ask();
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.item.id !== id));
  };

  let hintText: ReactNode = (
    <>
      Щоб отримувати нагадування вчасно,
      <br />
      дозволь сповіщення для Stellora
      <br />
      в налаштуваннях браузера.
    </>
  );
  if (hint) {
    hintText =
      permission === 'unsupported'
        ? 'Цей браузер не підтримує системні сповіщення. Спробуй актуальну версію Chrome, Edge, Firefox або Safari.'
        : 'Натисни на значок замка біля адреси сайту, відкрий «Сповіщення» й обери «Дозволити». Потім онови сторінку.';
  }

  return (
    <>
      {bell && (
      <div className="notif-wrap" ref={rootRef}>
        <button
          type="button"
          className={`notif-bell${open ? ' is-open' : ''}`}
          aria-label="Сповіщення"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
        >
          <BellIcon className="notif-bell-icon" />
          {unread.length > 0 ? (
            <span className="notif-badge">{unread.length > 9 ? '9+' : unread.length}</span>
          ) : permission !== 'granted' ? (
            <span className="notif-warn" />
          ) : null}
        </button>

        {open && (
          <div className="notif-dropdown" role="dialog" aria-label="Сповіщення">
            <div className="notif-head">
              <h2>Сповіщення</h2>
              {!showPanel && unread.length > 0 && (
                <span className="notif-new">{newLabel(unread.length)}</span>
              )}
            </div>

            {showPanel ? (
              <div className="notif-denied">
                <span className="notif-denied-icon">
                  <BellOffIcon className="notif-denied-bell" />
                </span>
                <h3>Сповіщення вимкнено</h3>
                <p>{hintText}</p>
                <div className="notif-denied-actions">
                  <button type="button" className="notif-btn is-ghost" onClick={postpone}>
                    Пізніше
                  </button>
                  <button type="button" className="notif-btn is-primary" onClick={configure}>
                    Налаштувати
                  </button>
                </div>
              </div>
            ) : (
              <>
                {items.length === 0 ? (
                  <div className="notif-empty">
                    <span className="notif-empty-icon">
                      <BellIcon className="notif-empty-bell" />
                    </span>
                    <h3>Поки немає сповіщень</h3>
                    <p>
                      Коли настане час запланованих
                      <br />
                      нагадувань, вони з’являться тут.
                    </p>
                  </div>
                ) : (
                  <ul className="notif-list">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`notif-item ${item.read ? 'is-read' : 'is-unread'}`}
                          onClick={() => openItem(item)}
                        >
                          <KindBadge kind={item.kind} />
                          <span className="notif-text">
                            <span className="notif-label">{KIND_LABEL[item.kind]}</span>
                            <strong className="notif-name">{item.title}</strong>
                            <span className="notif-when">
                              <ClockIcon className="notif-clock" />
                              <span>{whenLabel(item, now)}</span>
                            </span>
                          </span>
                          {!item.read && <i className="notif-dot" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="button" className="notif-foot" onClick={openSettings}>
                  <GearIcon className="notif-foot-icon" />
                  <span>{note ? 'Сповіщення увімкнено' : 'Налаштування сповіщень'}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
      )}

      <div className="notif-toasts" aria-live="polite">
        {toasts.map((toast, index) => {
          const depth = toasts.length - 1 - index;
          const { item } = toast;
          return (
            <div key={item.id} className={`notif-toast is-d${depth}`} role="status">
              <KindBadge kind={item.kind} />
              <span className="notif-toast-label">{KIND_LABEL[item.kind]}</span>
              <span className="notif-toast-ago">{agoLabel(item.createdAt, now)}</span>
              <strong className="notif-toast-name">{`${item.title} · ${clockOf(item.at)}`}</strong>
              <button
                type="button"
                className="notif-toast-close"
                aria-label="Закрити"
                onClick={() => dismissToast(item.id)}
              >
                <CloseGlyph />
              </button>
              {depth === 0 && (
                <button type="button" className="notif-toast-open" onClick={() => openItem(item)}>
                  Відкрити
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}