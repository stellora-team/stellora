import { useEffect, useState, type ReactNode } from 'react';
import LoginCard from './components/LoginCard';
import RegisterCard from './components/RegisterCard';
import HomePage from './pages/HomePage';
import GoalsPage from './pages/GoalsPage';
import PlannerPage from './pages/PlannerPage';
import ProfilePage from './pages/ProfilePage';
import DiaryPage from './pages/DiaryPage';
import HabitsPage from './pages/HabitsPage';
import FocusPage from './pages/FocusPage';
import SpacePage from './pages/SpacePage';
import GlobalTopBar from './components/GlobalTopBar';
import {
  getCurrentUser,
  logoutUser,
  SESSION_EXPIRED_EVENT,
  type UserProfile,
} from './services/authService';
import logoIcon from './assets/icons/logo.svg';
import './App.css';
import StatisticsPage from './pages/StatisticsPage';
import { uk } from './locales/uk';

type AuthPage =
  | 'login'
  | 'register'
  | 'home'
  | 'goals'
  | 'profile'
  | 'habits'
  | 'planner'
  | 'statistics'
  | 'diary'
  | 'focus'
  | 'space';
type AppNavigationDestination =
  | 'home'
  | 'main'
  | 'profile'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'statistic'
  | 'daily'
  | 'diary';

function App() {
  const [page, setPage] = useState<AuthPage>('register');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
      setAuthNotice('Сесію завершено. Увійдіть знову.');
      setPage('login');
      setCheckingSession(false);
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        if (currentUser) {
          setUser(currentUser);
          setPage('home');
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof Error && error.message.includes('Сесію завершено')) {
          setPage('login');
          return;
        }
        setAuthNotice(
          error instanceof Error
            ? `${uk.auth.sessionCheckFailedWithReason} ${error.message}`
            : uk.auth.sessionCheckFailed,
        );
        setPage('login');
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    let notice = '';
    try {
      await logoutUser();
    } catch (error) {
      notice =
        error instanceof Error
          ? `${uk.auth.logoutFailedWithReason} ${error.message}`
          : uk.auth.logoutFailed;
    } finally {
      setUser(null);
      setAuthNotice(notice);
      setPage('login');
    }
  }

  function handlePageNavigate(destination: AppNavigationDestination) {
    switch (destination) {
      case 'home':
      case 'main':
        setPage('home');
        break;
      case 'profile':
      case 'goals':
      case 'planner':
      case 'habits':
      case 'diary':
        setPage(destination);
        break;
      case 'space':
        setPage('space');
        break;
      case 'daily':
        setPage('diary');
        break;
      case 'statistics':
      case 'statistic':
        setPage('statistics');
        break;
      case 'focus':
        setPage('focus');
        break;
    }
  }

  function withBar(screen: ReactNode) {
    return (
      <>
        {screen}
        <GlobalTopBar
          hideProfile={page === 'profile'}
          onNavigate={handlePageNavigate}
        />
      </>
    );
  }

  if (checkingSession) {
    return (
      <main className="app-loading" role="status">
        {uk.states.checkingSession}
      </main>
    );
  }

  if (page === 'home' && user) {
    return withBar(
      <HomePage
        userName={user.displayName}
        userId={user.id}
        onLogout={handleLogout}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'goals' && user) {
    return withBar(
      <GoalsPage
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'planner' && user) {
    return withBar(
      <PlannerPage
        userId={user.id}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'profile' && user) {
    return withBar(
      <ProfilePage
        userName={user.displayName}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'statistics' && user) {
    return withBar(
      <StatisticsPage
        userName={user.displayName}
        userId={user.id}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'habits' && user) {
    return withBar(
      <HabitsPage
        userName={user.displayName}
        userId={user.id}
        onBack={() => setPage('home')}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'diary' && user) {
    return withBar(
      <DiaryPage
        onUnauthorized={() => void handleLogout()}
        onNavigate={handlePageNavigate}
      />
    );
  }

  if (page === 'focus' && user) {
    return <FocusPage onNavigate={handlePageNavigate} />;
  }

  if (page === 'space' && user) {
    return withBar(<SpacePage onNavigate={handlePageNavigate} />);
  }

  if (page === 'login') {
    return (
      <LoginCard
        onRegisterClick={() => setPage('register')}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setAuthNotice('');
          setPage('home');
        }}
        initialNotice={authNotice}
      />
    );
  }

  return (
    <main className="stellora-page register-page">
      <header className="stellora-header">
        <a className="stellora-brand" href="#home" aria-label="Stellora">
          <img className="brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>

        <nav className="stellora-nav" aria-label={uk.navigation.primary}>
          <a href="#home">{uk.actions.backHome}</a>
          <a href="#features">{uk.landing.navFeatures}</a>
          <a href="#about">{uk.landing.navAbout}</a>
        </nav>

        <button
          className="header-register-button"
          type="button"
          onClick={() => setPage('login')}
        >
          {uk.auth.login}
        </button>
      </header>

      <div className="stellora-content">
        <div className="stellora-intro">
          <h1 className="intro-brand">Stellora</h1>
          <h2 className="intro-title">
            {uk.landing.introTitle}
            <br />
            {uk.landing.introSubtitle}
          </h2>
          <p className="intro-text">
            {uk.landing.introDescription}
          </p>
        </div>

        <RegisterCard onLoginClick={() => setPage('login')} />
      </div>
    </main>
  );
}

export default App;