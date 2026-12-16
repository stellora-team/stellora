import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useNotifications } from '../components/useNotifications';
import logoIcon from '../assets/icons/logo.svg';
import {
  authenticatedRequest,
  getCurrentUser,
  type UserProfile,
} from '../services/authService';
import { fetchAllTasks } from '../services/homeService';
import { loadFocusHistory } from '../services/focusService';
import './ProfilePage.css';
import { uk } from '../locales/uk';

type NavKey =
  | 'home'
  | 'main'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistic'
  | 'diary'
  | 'profile';

type ProfileNavigationDestination = NavKey;

type ProfilePageProps = {
  userName?: string;
  userEmail?: string;
  onBack?: () => void;
  onNavigate?: (destination: ProfileNavigationDestination) => void;
};

type Profile = {
  username: string;
  timezone: string;
  createdAt: string;
};

type Status = { type: 'ok' | 'error'; text: string } | null;
type DashboardHabits = {
  totalCount: number;
  completedTodayCount: number;
};

type TaskSummary = { total: number; done: number };

const DARK = '#12103a';

const ICONS = {
  home: <path fill="currentColor" stroke="none" d="M12 3 3 10.5V21h6.5v-6h5v6H21V10.5z" />,
  book: (
    <path
      fill="currentColor"
      stroke="none"
      d="M3 5.5c2.5-1 5.5-1 8.5.5v13c-3-1.5-6-1.5-8.5-.5zM12.5 6c3-1.5 6-1.5 8.5-.5v13c-2.5-1-5.5-1-8.5.5z"
    />
  ),
  clipboard: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M9 3h6v2h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3zM8.5 11h7v1.6h-7zM8.5 14.5h7v1.6h-7z"
    />
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="M7.5 12.5l3 3 6-6.5" stroke={DARK} strokeWidth="2.4" />
    </>
  ),
  focusFill: (
    <>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="5" stroke={DARK} strokeWidth="2" />
      <circle cx="12" cy="12" r="1.5" fill={DARK} stroke="none" />
    </>
  ),
  star: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 2l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 18l-6.4 3.7L7 14.5 1.7 9.5l7.2-.9z"
    />
  ),
  bars: <path fill="currentColor" stroke="none" d="M3 11h4v10H3zM10 3h4v18h-4zM17 14h4v7h-4z" />,
  calendarCheck: (
    <>
      <rect x="3.5" y="4.5" width="17" height="16.5" rx="2.5" />
      <path d="M8 2.5v4M16 2.5v4M3.5 10h17M9 15.5l2 2 4-4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4" fill="currentColor" stroke="none" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor" stroke="none" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.5 7.5l8.5 6 8.5-6" />
    </>
  ),
  timerFill: (
    <>
      <rect x="9.5" y="2" width="5" height="2.4" rx="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13.5" r="8.5" fill="currentColor" stroke="none" />
      <path d="M12 9v4.6l2.6 1.6" stroke={DARK} strokeWidth="2" />
    </>
  ),
  chevronDown: <path d="M6 9l6 6 6-6" />,
} satisfies Record<string, ReactNode>;

type IconName = keyof typeof ICONS;

function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const NAV: { key: NavKey; label: string; icon: IconName }[] = [
  { key: 'main', label: uk.navigation.home, icon: 'home' },
  { key: 'goals', label: uk.navigation.goals, icon: 'book' },
  { key: 'planner', label: uk.navigation.planner, icon: 'clipboard' },
  { key: 'habits', label: uk.navigation.habits, icon: 'checkCircle' },
  { key: 'focus', label: uk.navigation.focus, icon: 'focusFill' },
  { key: 'space', label: uk.navigation.space, icon: 'star' },
  { key: 'statistic', label: uk.navigation.statistics, icon: 'bars' },
  { key: 'diary', label: uk.navigation.diary, icon: 'calendarCheck' },
  { key: 'profile', label: uk.navigation.profile, icon: 'user' },
];

const TIMEZONES = [
  'Europe/Kyiv',
  'Europe/Warsaw',
  'Europe/Berlin',
  'Europe/Paris',
  'Europe/London',
  'Europe/Istanbul',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Australia/Sydney',
  'UTC',
];

function toISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function formatSince(iso: string): string {
  const d = new Date(iso);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function detectTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === 'Europe/Kiev') return 'Europe/Kyiv';
    return tz || 'Europe/Kyiv';
  } catch {
    return 'Europe/Kyiv';
  }
}

function timezoneLabel(tz: string): string {
  if (tz === 'UTC') return 'UTC';
  try {
    const options = { timeZone: tz, timeZoneName: 'shortOffset' } as unknown as Intl.DateTimeFormatOptions;
    const part = new Intl.DateTimeFormat('en', options)
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName');
    const offset = (part?.value ?? '').replace('GMT', 'UTC') || 'UTC';
    return `${tz} (${offset})`;
  } catch {
    return tz;
  }
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

function readStoredUser(): { name: string; email: string; key: string; createdAt: string } {
  try {
    const raw = localStorage.getItem('stellora_user');
    if (raw) {
      const u = JSON.parse(raw) as Record<string, string>;
      return {
        name: u.name || u.username || '',
        email: u.email || '',
        key: u.id || u.email || u.name || 'guest',
        createdAt: u.createdAt || '',
      };
    }
  } catch {
    return { name: '', email: '', key: 'guest', createdAt: '' };
  }
  return { name: '', email: '', key: 'guest', createdAt: '' };
}

function syncStoredUser(user: UserProfile) {
  try {
    const raw = localStorage.getItem('stellora_user');
    const u = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    localStorage.setItem(
      'stellora_user',
      JSON.stringify({
        ...u,
        id: user.id,
        email: user.email,
        name: user.displayName,
        createdAt: user.createdAtUtc,
      }),
    );
  } catch {
    return;
  }
}

export default function ProfilePage({ userName, userEmail, onBack, onNavigate }: ProfilePageProps) {
  const { notifyError } = useNotifications();
  const stored = useMemo(() => readStoredUser(), []);
  const [serverUserId, setServerUserId] = useState('');
  const scope = serverUserId || stored.key;
  const profileKey = `stellora:${scope}:profile`;
  const [email, setEmail] = useState(userEmail || stored.email);
  const [dashboardHabits, setDashboardHabits] = useState<DashboardHabits | null>(null);
  const [taskSummary, setTaskSummary] = useState<TaskSummary>({ total: 0, done: 0 });
  const [focusMinutes, setFocusMinutes] = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileRetry, setProfileRetry] = useState(0);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [profile, setProfile] = useState<Profile>(() => {
    const saved = readJSON<Partial<Profile>>(profileKey, {});
    return {
      username: saved.username ?? (userName || stored.name || ''),
      timezone: saved.timezone || detectTimezone(),
      createdAt: saved.createdAt || stored.createdAt || toISO(new Date()),
    };
  });

  useEffect(() => {
    writeJSON(profileKey, profile);
  }, [profileKey, profile]);

  const [form, setForm] = useState({ username: profile.username, timezone: profile.timezone });
  const [status, setStatus] = useState<Status>(null);

  const dirty = form.username.trim() !== profile.username || form.timezone !== profile.timezone;

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const currentUser = await getCurrentUser();
        if (!active) return;
        if (!currentUser) {
          setStatus({ type: 'error', text: uk.states.sessionExpired });
          return;
        }

        setServerUserId(currentUser.id);
        setProfileLoadFailed(false);
        setEmail(currentUser.email);
        setProfile({
          username: currentUser.displayName,
          timezone: currentUser.timeZone || detectTimezone(),
          createdAt: currentUser.createdAtUtc,
        });
        setForm({
          username: currentUser.displayName,
          timezone: currentUser.timeZone || detectTimezone(),
        });
        syncStoredUser(currentUser);

        const dashboard = await authenticatedRequest<{
          habits: DashboardHabits;
        }>('/api/dashboard');
        if (active) {
          setDashboardHabits(dashboard.habits);
        }

        const [tasks, focusHistory] = await Promise.all([
          fetchAllTasks().catch(() => null),
          loadFocusHistory(),
        ]);
        if (active) {
          if (tasks) {
            setTaskSummary({
              total: tasks.length,
              done: tasks.filter(
                (task) => task.status === 'Completed' || Boolean(task.completedAtUtc),
              ).length,
            });
          }
          const monthStart = Date.parse(toISO(addDays(new Date(), -29)));
          setFocusMinutes(
            focusHistory
              .filter((item) => Date.parse(item.startedAt) >= monthStart)
              .reduce((sum, item) => sum + item.elapsedMin, 0),
          );
        }
      } catch (error) {
        if (active) {
          setProfileLoadFailed(true);
          setStatus({
            type: 'error',
            text: error instanceof Error
              ? `${uk.profile.loadFailed} ${error.message}`
              : uk.profile.loadFailed,
          });
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    void Promise.resolve().then(loadProfile);
    return () => {
      active = false;
    };
  }, [profileRetry]);

  useEffect(() => {
    if (status?.type !== 'ok') return;
    const id = window.setTimeout(() => setStatus(null), 3000);
    return () => window.clearTimeout(id);
  }, [status]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const name = form.username.trim();

    if (savingProfile) return;
    if (name.length < 2) {
      setStatus({ type: 'error', text: uk.profile.usernameTooShort });
      return;
    }

    setSavingProfile(true);
    setStatus(null);
    try {
      const updatedUser = await authenticatedRequest<UserProfile | void>('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify({
          displayName: name,
          email,
          timeZone: form.timezone,
        }),
      });
      const nextProfile = {
        username: updatedUser?.displayName || name,
        timezone: updatedUser?.timeZone || form.timezone,
        createdAt: updatedUser?.createdAtUtc || profile.createdAt,
      };
      setProfile(nextProfile);
      setForm({ username: nextProfile.username, timezone: nextProfile.timezone });
      if (updatedUser) {
        setEmail(updatedUser.email);
        setServerUserId(updatedUser.id);
        syncStoredUser(updatedUser);
      } else {
        syncStoredUser({
          id: serverUserId,
          email,
          displayName: name,
          createdAtUtc: profile.createdAt,
          timeZone: form.timezone,
        });
      }
      setStatus({ type: 'ok', text: uk.profile.saved });
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Не вдалося зберегти зміни.');
      setStatus({
        type: 'error',
        text: error instanceof Error
          ? `${uk.profile.saveFailed} ${error.message}`
          : uk.profile.saveFailed,
      });
    } finally {
      setSavingProfile(false);
    }
  }

  function handleCancel() {
    setForm({ username: profile.username, timezone: profile.timezone });
    setStatus(null);
  }

  const tzOptions = TIMEZONES.includes(form.timezone) ? TIMEZONES : [form.timezone, ...TIMEZONES];
  const displayName = profile.username || uk.profile.defaultName;

  const stats = useMemo(() => {
    const hours = Math.round((focusMinutes / 60) * 10) / 10;

    return {
      tasksTotal: taskSummary.total,
      tasksDone: taskSummary.done,
      habitsTotal: dashboardHabits?.totalCount ?? 0,
      habitsActive: dashboardHabits?.completedTodayCount ?? 0,
      hours: hours.toLocaleString('uk-UA'),
    };
  }, [dashboardHabits, taskSummary, focusMinutes]);

  function go(key: NavKey) {
    if (key === 'main') {
      if (onNavigate) {
        onNavigate('home');
      } else {
        onBack?.();
      }
      return;
    }
    if (key === 'profile') return;
    onNavigate?.(key);
  }

  return (
    <div className="profile-page">
      <header className="profile-header">
        <a className="profile-brand" href="#home" aria-label="Stellora">
          Stellora
        </a>
        <img className="profile-brand-star" src={logoIcon} alt="" />
      </header>

      <div className="profile-body">
        {}
        <aside className="profile-sidebar">
          <nav aria-label={uk.navigation.primary}>
            {NAV.filter((item) => item.key !== 'profile').map((item) => (
              <button
                key={item.key}
                type="button"
                className="profile-nav-item"
                onClick={() => go(item.key)}
              >
                <Icon name={item.icon} size={20} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="profile-nav-item profile-nav-profile is-active"
            aria-current="page"
            onClick={() => go('profile')}
          >
            <Icon name="user" size={20} />
            <span>{uk.navigation.profile}</span>
          </button>
        </aside>

        {}
        <main className="profile-content">
          <div className="profile-col">
            {}
            <section className="profile-hero" aria-label={uk.profile.title}>
              <div className="profile-hero-glow" />
              <div className="profile-avatar" aria-hidden="true">
                <Icon name="user" size={64} />
              </div>
              <div className="profile-hero-text">
                <h1>{displayName}</h1>
                <p className="profile-hero-email">{email || '—'}</p>
                <p className="profile-hero-since">{uk.profile.memberSince} {formatSince(profile.createdAt)}</p>
              </div>
              <img className="profile-hero-star" src={logoIcon} alt="" />
            </section>

            {}
            <div className="profile-tabs" role="tablist">
              <button type="button" role="tab" aria-selected="true" className="profile-tab">
                {uk.profile.personalInfo}
              </button>
            </div>

            {}
            <form className="profile-card profile-form-card" onSubmit={handleSubmit} noValidate>
              <h2 className="profile-form-title">{uk.profile.personalInfo}</h2>
              <p className="profile-form-sub">{uk.profile.viewEditData}</p>

              <div className="profile-fields">
                <div className="profile-field">
                  <span className="profile-field-icon">
                    <Icon name="user" size={20} />
                  </span>
                  <label htmlFor="profile-username">{uk.profile.username}</label>
                  <input
                    id="profile-username"
                    type="text"
                    value={form.username}
                    maxLength={30}
                    placeholder={uk.profile.username}
                    autoComplete="nickname"
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, username: e.target.value }));
                      setStatus(null);
                    }}
                  />
                </div>

                <div className="profile-field">
                  <span className="profile-field-icon">
                    <Icon name="mail" size={20} />
                  </span>
                  <label htmlFor="profile-email">{uk.profile.email}</label>
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    placeholder="name@example.com"
                    readOnly
                    title={uk.profile.emailCannotChange}
                  />
                </div>

                <div className="profile-field">
                  <span className="profile-field-icon">
                    <Icon name="timerFill" size={20} />
                  </span>
                  <label htmlFor="profile-timezone">{uk.profile.timezone}</label>
                  <div className="profile-select">
                    <select
                      id="profile-timezone"
                      value={form.timezone}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, timezone: e.target.value }));
                        setStatus(null);
                      }}
                    >
                      {tzOptions.map((tz) => (
                        <option key={tz} value={tz}>
                          {timezoneLabel(tz)}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevronDown" size={16} className="profile-select-arrow" />
                  </div>
                </div>
              </div>

              <div className="profile-actions">
                <p
                  className={`profile-status${status ? ` is-${status.type}` : ''}`}
                  role="status"
                  aria-live="polite"
                >
                  {status?.text}
                </p>
                {profileLoadFailed && status?.type === 'error' && !loadingProfile && (
                  <button
                    type="button"
                    className="profile-btn profile-btn-cancel"
                    onClick={() => {
                      setStatus(null);
                      setProfileLoadFailed(false);
                      setLoadingProfile(true);
                      setProfileRetry((attempt) => attempt + 1);
                    }}
                  >
                    Спробувати ще раз
                  </button>
                )}
                <button type="button" className="profile-btn profile-btn-cancel" onClick={handleCancel} disabled={!dirty || savingProfile || loadingProfile}>
                  {uk.actions.cancel}
                </button>
                <button type="submit" className="profile-btn profile-btn-save" disabled={!dirty || savingProfile || loadingProfile}>
                  {uk.actions.saveChanges}
                </button>
              </div>
            </form>
          </div>

          <div className="profile-col">
            {}
            <section className="profile-card profile-activity" aria-label={uk.profile.activity}>
              <h2 className="profile-activity-title">{uk.profile.activity}</h2>
              <div className="profile-stats">
                <div className="profile-stat">
                  <Icon name="focusFill" size={20} className="profile-stat-icon is-pink" />
                  <strong>{stats.tasksTotal}</strong>
                  <span>{uk.profile.tasks}</span>
                  <small>{stats.tasksDone} {uk.profile.done}</small>
                </div>
                <div className="profile-stat">
                  <Icon name="checkCircle" size={20} className="profile-stat-icon is-violet" />
                  <strong>{loadingProfile ? '…' : stats.habitsTotal}</strong>
                  <span>{uk.navigation.habits}</span>
                  <small>{dashboardHabits ? `${stats.habitsActive} ${uk.profile.completedToday}` : `${stats.habitsActive} ${uk.statistics.active}`}</small>
                </div>
                <div className="profile-stat">
                  <Icon name="timerFill" size={20} className="profile-stat-icon is-gold" />
                  <strong>{stats.hours}</strong>
                  <span>{uk.profile.focusHours}</span>
                  <small>{uk.profile.month}</small>
                </div>
              </div>
            </section>

            {}
            <div className="profile-photo" role="img" aria-label={uk.profile.cosmicLandscape} />
          </div>
        </main>
      </div>

      <div className="profile-footer" aria-hidden="true" />
    </div>
  );
}