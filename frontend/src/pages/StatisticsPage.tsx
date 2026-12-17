import { useEffect, useRef, useState } from 'react';
import Sidebar, { type SidebarPage } from '../components/Sidebar';
import logoIcon from '../assets/icons/logo.svg';
import tasksSummaryIcon from '../assets/Vector (1).png';
import habitsSummaryIcon from '../assets/Vector (2).png';
import focusSummaryIcon from '../assets/Vector (3).png';
import goalsSummaryIcon from '../assets/Group 24.png';
import emptyTasksImage from '../assets/images/image 11.png';
import emptyHabitsImage from '../assets/images/image 10.png';
import emptyGoalsImage from '../assets/images/image 8.png';
import emptyFocusImage from '../assets/images/image 9.png';
import statisticsLoadErrorImage from '../assets/images/image 6.png';
import {
  getStatistics,
  isStatisticsEmpty,
  STATISTICS_PERIODS,
  normalizeStatisticsCategoryId,
  normalizeStatisticsPeriod,
  type ChartPoint,
  type StatisticsData,
  type StatisticsCategoryId,
  type StatisticsPeriod,
} from '../services/statisticsService';
import './StatisticsPage.css';
import { uk } from '../locales/uk';

export type NavigationDestination =
  | 'home'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'profile'
  | 'statistics'
  | 'diary';

type StatisticsPageProps = {
  userName: string;
  userId: string;
  onNavigate?: (destination: SidebarPage) => void;
};

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: StatisticsData };

type StatisticsCategory = {
  id: number | null;
  label: string;
  color: string;
};

const STATISTICS_CATEGORIES: StatisticsCategory[] = [
  { id: null, label: uk.statistics.allCategories, color: '#b8a5e8' },
  { id: 1, label: uk.categories.health, color: '#ff6b9d' },
  { id: 2, label: uk.categories.study, color: '#5dc9ff' },
  { id: 3, label: uk.categories.work, color: '#a77bff' },
  { id: 6, label: uk.categories.growth, color: '#c56cff' },
  { id: 5, label: uk.categories.relations, color: '#ff9e67' },
  { id: 4, label: uk.categories.finance, color: '#f5ce4e' },
  { id: 8, label: uk.categories.home, color: '#65d6b3' },
  { id: 9, label: uk.categories.hobby, color: '#65a8ff' },
  { id: 10, label: uk.categories.harmony, color: '#d99aff' },
];

type NavKey = SidebarPage;

function BarChart({ points, maxValue }: { points: ChartPoint[]; maxValue: number }) {
  return (
    <div className="statistics-bar-chart" role="img" aria-label={uk.statistics.activityChart}>
      {points.map((point) => (
        <div className="statistics-bar-column" key={point.label}>
          <span className="statistics-bar-value">{point.value}</span>
          <div className="statistics-bar-track">
            <div
              className="statistics-bar"
              style={{ height: `${Math.max((point.value / maxValue) * 100, point.value ? 8 : 0)}%` }}
            />
          </div>
          <span className="statistics-bar-label">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function StatisticsPage({ userName, userId, onNavigate }: StatisticsPageProps) {
  const [period, setPeriod] = useState<StatisticsPeriod>('7d');
  const [categoryId, setCategoryId] = useState<StatisticsCategoryId>(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [filterLoading, setFilterLoading] = useState(false);
  const [filterToast, setFilterToast] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const hasDataRef = useRef(false);
  const skipFilterRequestRef = useRef(false);
  const lastSuccessfulFilterRef = useRef<{
    period: StatisticsPeriod;
    categoryId: StatisticsCategoryId;
  }>({ period: '7d', categoryId: null });

  const selectedCategory =
    STATISTICS_CATEGORIES.find((category) => category.id === categoryId) ??
    STATISTICS_CATEGORIES[0];

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [categoryMenuOpen]);

  useEffect(() => {
    if (!filterToast) return;
    const timeoutId = window.setTimeout(() => setFilterToast(false), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [filterToast]);

  useEffect(() => {
    if (skipFilterRequestRef.current) {
      skipFilterRequestRef.current = false;
      return;
    }

    let cancelled = false;
    const isInitialLoad = !hasDataRef.current;
    if (isInitialLoad) {
      setLoadState({ status: 'loading' });
    } else {
      setFilterLoading(true);
    }

    getStatistics(
      userId,
      normalizeStatisticsPeriod(period),
      normalizeStatisticsCategoryId(categoryId),
    )
      .then((data) => {
        if (cancelled) return;
        hasDataRef.current = true;
        lastSuccessfulFilterRef.current = { period, categoryId };
        setLoadState({ status: 'ready', data });
      })
      .catch(() => {
        if (cancelled) return;
        if (isInitialLoad) {
          setLoadState({ status: 'error' });
        } else {
          setFilterToast(true);
          skipFilterRequestRef.current = true;
          setPeriod(lastSuccessfulFilterRef.current.period);
          setCategoryId(lastSuccessfulFilterRef.current.categoryId);
        }
      })
      .finally(() => {
        if (!cancelled) setFilterLoading(false);
      });

    // Відповідь на застарілий період ігноруємо, якщо користувач встиг переключити вкладку.
    return () => {
      cancelled = true;
    };
  }, [categoryId, period, reloadNonce, userId]);

  function retryInitialLoad() {
    hasDataRef.current = false;
    setLoadState({ status: 'loading' });
    setReloadNonce((nonce) => nonce + 1);
    setPeriod(normalizeStatisticsPeriod(period));
    setCategoryId(normalizeStatisticsCategoryId(categoryId));
  }

  function navigate(destination: NavKey) {
    onNavigate?.(destination);
  }

  const isLoading = loadState.status === 'loading';

  return (
    <div className="statistics-page">
      <header className="statistics-topbar">
        <a className="statistics-brand" href="#home" aria-label="Stellora">
          Stellora
        </a>
        <img className="statistics-brand-star" src={logoIcon} alt="" />
      </header>

      <div className="statistics-body">
        <Sidebar activePage="statistics" onNavigate={navigate} />

        <main className="statistics-main" aria-busy={isLoading || filterLoading}>
          <section className="statistics-banner">
            <h1>{uk.statistics.title}</h1>
            <div className="statistics-banner-controls">
              <div className="statistics-category-filter" ref={categoryMenuRef}>
                <button
                  type="button"
                  className="statistics-category-trigger"
                  aria-expanded={categoryMenuOpen}
                  aria-haspopup="listbox"
                  onClick={() => setCategoryMenuOpen((open) => !open)}
                >
                  <i style={{ backgroundColor: selectedCategory.color }} />
                  <span>{selectedCategory.label}</span>
                  <b>⌄</b>
                </button>
                {categoryMenuOpen && (
                  <div className="statistics-category-menu" role="listbox" aria-label={uk.fields.category}>
                    {STATISTICS_CATEGORIES.map((category) => (
                      <button
                        type="button"
                        role="option"
                        aria-selected={category.id === categoryId}
                        className={category.id === categoryId ? 'is-selected' : ''}
                        key={category.label}
                        onClick={() => {
                          setCategoryId(category.id);
                          setCategoryMenuOpen(false);
                        }}
                      >
                        <i style={{ backgroundColor: category.color }} />
                        <span>{category.label}</span>
                        {category.id === categoryId && <b>✓</b>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="statistics-periods" role="group" aria-label={uk.statistics.periodLabel}>
              {STATISTICS_PERIODS.map((option) => (
                <button
                  type="button"
                  className={period === option.key ? 'is-selected' : ''}
                  key={option.key}
                  aria-pressed={period === option.key}
                  onClick={() => setPeriod(option.key)}
                >
                  {option.label}
                </button>
              ))}
              </div>
            </div>
          </section>

          {loadState.status === 'loading' && <LoadingStatistics />}

          {loadState.status === 'error' && <StatisticsLoadError onRetry={retryInitialLoad} />}

          {loadState.status === 'ready' &&
            (isStatisticsEmpty(loadState.data) ? (
              <EmptyStatistics onNavigate={navigate} />
            ) : (
              <StatisticsContent data={loadState.data} period={period} userName={userName} />
            ))}
          {filterToast && (
            <div className="statistics-filter-toast" role="alert">
              <span className="statistics-toast-icon">!</span>
              <div><strong>{uk.statistics.filterFailed}</strong><small>{uk.statistics.notUpdated}</small></div>
              <button type="button" aria-label={uk.actions.close} onClick={() => setFilterToast(false)}>×</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function StatisticsLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="statistics-load-error" role="alert">
      <img className="statistics-load-error-image" src={statisticsLoadErrorImage} alt="" />
      <h2>{uk.statistics.loadFailed}</h2>
      <p>{uk.statistics.loadFailedDescription}</p>
      <button type="button" onClick={onRetry}>{uk.actions.retry}</button>
    </section>
  );
}

function StatisticsContent({
  data,
  period,
  userName,
}: {
  data: StatisticsData;
  period: StatisticsPeriod;
  userName: string;
}) {
  const maxHabits = Math.max(...data.habits.map((point) => point.value), 1);
  const maxFocus = Math.max(...data.focus.map((point) => point.value), 1);
  const totalTasks = data.taskBreakdown.completed + data.taskBreakdown.inProgress + data.taskBreakdown.notStarted;

  return (
    <>
      <p className="statistics-greeting">{uk.statistics.greeting} {userName}</p>

      <section className="statistics-summary" aria-label={uk.statistics.summary}>
        <article className="statistics-summary-card">
          <span className="statistics-summary-icon"><img src={tasksSummaryIcon} alt="" /></span>
          <div><span>{uk.statistics.tasks}</span><strong>{data.summary.tasks.value}</strong><small>{data.summary.tasks.completion}% {uk.statistics.completedHint}</small></div>
        </article>
        <article className="statistics-summary-card">
          <span className="statistics-summary-icon"><img src={habitsSummaryIcon} alt="" /></span>
          <div><span>{uk.navigation.habits}</span><strong>{data.summary.habits}</strong><small>{uk.statistics.active}</small></div>
        </article>
        <article className="statistics-summary-card">
          <span className="statistics-summary-icon"><img src={goalsSummaryIcon} alt="" /></span>
          <div><span>{uk.navigation.goals}</span><strong>{data.summary.goals}</strong><small>{uk.statistics.inProgress}</small></div>
        </article>
        <article className="statistics-summary-card">
          <span className="statistics-summary-icon"><img src={focusSummaryIcon} alt="" /></span>
          <div><span>{uk.statistics.focusSessions}</span><strong>{data.summary.focusHours} {uk.statistics.hoursUnit}</strong><small>{period === '7d' ? uk.statistics.thisWeek : uk.statistics.forPeriod}</small></div>
        </article>
      </section>

      <section className="statistics-grid">
        <article className="statistics-card statistics-task-card">
          <h2>{uk.statistics.tasks}</h2>
          <div className="statistics-task-content">
            <div className="statistics-donut-wrap">
              <svg className="statistics-donut" viewBox="0 0 120 120" aria-label={`${data.summary.tasks.completion}% ${uk.statistics.tasks.toLocaleLowerCase('uk-UA')} ${uk.statistics.completed.toLocaleLowerCase('uk-UA')}`} role="img">
                <circle className="statistics-donut-track" cx="60" cy="60" r="44" pathLength="100" />
                <circle className="statistics-donut-progress" cx="60" cy="60" r="44" pathLength="100" strokeDasharray={`${data.summary.tasks.completion} ${100 - data.summary.tasks.completion}`} />
              </svg>
              <div className="statistics-donut-label"><strong>{data.summary.tasks.completion}%</strong><span>{data.taskBreakdown.completed} {uk.statistics.countConnector} {totalTasks}</span></div>
            </div>
            <div className="statistics-legend">
              <div><i className="legend-done" />{uk.statistics.completed} <b>{data.taskBreakdown.completed}</b></div>
              <div><i className="legend-progress" />{uk.goals.activeStatus} <b>{data.taskBreakdown.inProgress}</b></div>
              <div><i className="legend-idle" />{uk.statistics.notStarted} <b>{data.taskBreakdown.notStarted}</b></div>
            </div>
          </div>
        </article>

        <article className="statistics-card">
          <h2>{uk.navigation.habits}</h2>
          <BarChart points={data.habits} maxValue={maxHabits} />
        </article>

        <article className="statistics-card statistics-goals-card">
          <h2>{uk.navigation.goals}</h2>
          <div className="statistics-goals">
            {data.goals.map((goal) => (
              <div className="statistics-goal" key={goal.title}>
                <div><span>{goal.title}</span><b>{goal.progress}%</b></div>
                <div className="statistics-goal-track"><span style={{ width: `${goal.progress}%` }} /></div>
              </div>
            ))}
          </div>
        </article>

        <article className="statistics-card">
          <h2>{uk.navigation.focus}</h2>
          <BarChart points={data.focus} maxValue={maxFocus} />
        </article>
      </section>
    </>
  );
}

function LoadingStatistics() {
  return (
    <>
      <section className="statistics-summary" aria-label={uk.statistics.loadingMetrics}>
        {Array.from({ length: 4 }, (_, index) => (
          <article className="statistics-summary-card statistics-skeleton-card" key={index}>
            <span className="statistics-skeleton statistics-skeleton-icon" />
            <div>
              <span className="statistics-skeleton statistics-skeleton-label" />
              <strong className="statistics-skeleton statistics-skeleton-value" />
              <small className="statistics-skeleton statistics-skeleton-small" />
            </div>
          </article>
        ))}
      </section>

      <section className="statistics-grid" aria-label={uk.statistics.loadingCharts}>
        {Array.from({ length: 4 }, (_, index) => (
          <article className="statistics-card statistics-skeleton-chart" key={index}>
            <span className="statistics-skeleton statistics-skeleton-heading" />
            <span className="statistics-skeleton statistics-skeleton-graph" />
          </article>
        ))}
      </section>
    </>
  );
}

const EMPTY_CARDS: {
  image: string;
  icon: string;
  title: string;
  text: string;
  action: string;
  destination: NavKey;
}[] = [
  { image: emptyTasksImage, icon: '✓', title: uk.statistics.noTasks, text: uk.statistics.emptyTasksDescription, action: uk.statistics.createTask, destination: 'home' },
  { image: emptyHabitsImage, icon: '●', title: uk.statistics.noHabits, text: uk.statistics.emptyHabitsDescription, action: uk.statistics.createHabit, destination: 'home' },
  { image: emptyGoalsImage, icon: '◎', title: uk.statistics.noGoals, text: uk.statistics.emptyGoalsDescription, action: uk.statistics.createGoal, destination: 'home' },
  { image: emptyFocusImage, icon: '◷', title: uk.statistics.noFocus, text: uk.statistics.emptyFocusDescription, action: uk.statistics.startSession, destination: 'home' },
];

function EmptyStatistics({ onNavigate }: { onNavigate: (destination: NavKey) => void }) {
  return (
    <>
      <section className="statistics-summary" aria-label={uk.statistics.emptyMetrics}>
        {[
          [uk.statistics.tasks, '0', uk.statistics.completedHint],
          [uk.navigation.habits, '0', uk.statistics.active],
          [uk.navigation.goals, '0', uk.statistics.inProgress],
          [uk.statistics.focusSessions, `0 ${uk.statistics.hoursUnit}`, uk.statistics.forPeriod],
        ].map(([label, value, hint]) => (
          <article className="statistics-summary-card" key={label}>
            <span className="statistics-summary-icon">
              <img
                src={
                  label === uk.statistics.tasks
                    ? tasksSummaryIcon
                    : label === uk.navigation.habits
                      ? habitsSummaryIcon
                      : label === uk.navigation.goals
                        ? goalsSummaryIcon
                        : focusSummaryIcon
                }
                alt=""
              />
            </span>
            <div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>
          </article>
        ))}
      </section>

      <section className="statistics-empty-grid" aria-label={uk.statistics.startUsing}>
        {EMPTY_CARDS.map((card) => (
          <article className="statistics-empty-card" key={card.title}>
            <img className="statistics-empty-image" src={card.image} alt="" />
            <h2>{card.title}</h2>
            <p>{card.text}</p>
            <button type="button" onClick={() => onNavigate(card.destination)}>{card.action}</button>
          </article>
        ))}
      </section>
    </>
  );
}