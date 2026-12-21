import NotificationCenter from './NotificationCenter';
import './GlobalTopBar.css';

type TopBarPage =
  | 'home'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'daily'
  | 'profile';

interface GlobalTopBarProps {
  hideProfile?: boolean;
  onNavigate: (page: TopBarPage) => void;
}

export default function GlobalTopBar({ hideProfile = false, onNavigate }: GlobalTopBarProps) {
  return (
    <div className="global-topbar">
      <NotificationCenter onOpen={(page) => onNavigate(page)} />
      {!hideProfile && (
        <button
          type="button"
          className="global-topbar-profile"
          aria-label="Профіль"
          onClick={() => onNavigate('profile')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="7.5" r="4.5" fill="currentColor" />
            <path d="M3.5 21a8.5 8.5 0 0 1 17 0z" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}