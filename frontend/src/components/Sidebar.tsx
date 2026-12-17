import { useEffect, useState } from 'react';
import homeIcon from '../assets/icons/sidebar-home.svg';
import goalsIcon from '../assets/icons/sidebar-goals.svg';
import plannerIcon from '../assets/icons/sidebar-planner.svg';
import habitsIcon from '../assets/icons/sidebar-habits.svg';
import focusIcon from '../assets/icons/sidebar-focus.svg';
import spaceIcon from '../assets/icons/sidebar-space.svg';
import statisticsIcon from '../assets/icons/sidebar-statistics.svg';
import diaryIcon from '../assets/icons/sidebar-diary.svg';
import profileIcon from '../assets/icons/sidebar-profile.svg';
import { uk } from '../locales/uk';

export type SidebarPage =
  | 'home'
  | 'main'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'focus'
  | 'space'
  | 'statistics'
  | 'statistic'
  | 'diary'
  | 'daily'
  | 'profile';

type SidebarProps = {
  activePage: SidebarPage;
  onNavigate?: (page: SidebarPage) => void;
};

type NavigationItem = {
  page: SidebarPage;
  label: string;
  icon: string;
};

const items: NavigationItem[] = [
  { page: 'home', label: uk.navigation.home, icon: homeIcon },
  { page: 'goals', label: uk.navigation.goals, icon: goalsIcon },
  { page: 'planner', label: uk.navigation.planner, icon: plannerIcon },
  { page: 'habits', label: uk.navigation.habits, icon: habitsIcon },
  { page: 'focus', label: uk.navigation.focus, icon: focusIcon },
  { page: 'space', label: uk.navigation.space, icon: spaceIcon },
  { page: 'statistics', label: uk.navigation.statistics, icon: statisticsIcon },
];

const diaryItem: NavigationItem = {
  page: 'diary',
  label: uk.navigation.diary,
  icon: diaryIcon,
};

function isPageActive(activePage: SidebarPage, page: SidebarPage) {
  return (
    activePage === page ||
    (page === 'home' && activePage === 'main') ||
    (page === 'statistics' && activePage === 'statistic') ||
    (page === 'diary' && activePage === 'daily')
  );
}

function NavigationButton({
  item,
  active,
  className = '',
  onClick,
}: {
  item: NavigationItem;
  active: boolean;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`app-sidebar__item${active ? ' app-sidebar__item--active' : ''}${className ? ` ${className}` : ''}`}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      <img className="app-sidebar__icon" src={item.icon} alt="" draggable="false" />
      <span className="app-sidebar__label">{item.label}</span>
    </button>
  );
}

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    document.body.classList.add('app-sidebar-drawer-open');
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('app-sidebar-drawer-open');
    };
  }, [isOpen]);

  function navigate(page: SidebarPage) {
    setIsOpen(false);
    onNavigate?.(page);
  }

  return (
    <>
      <button
        className="app-sidebar__toggle"
        type="button"
        aria-label={isOpen ? uk.actions.close : uk.actions.menu}
        aria-expanded={isOpen}
        aria-controls="app-sidebar"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
      {isOpen && (
        <button
          className="app-sidebar__backdrop"
          type="button"
          aria-label={uk.actions.close}
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside
        id="app-sidebar"
        className={`app-sidebar${isOpen ? ' app-sidebar--open' : ''}`}
        aria-label={uk.navigation.mainMenu}
      >
        <nav className="app-sidebar__nav" aria-label={uk.navigation.primary}>
          {items.map((item) => (
            <NavigationButton
              key={item.page}
              item={item}
              active={isPageActive(activePage, item.page)}
              onClick={() => navigate(item.page)}
            />
          ))}
        </nav>
        <NavigationButton
          item={diaryItem}
          active={isPageActive(activePage, diaryItem.page)}
          className="app-sidebar__diary"
          onClick={() => navigate(diaryItem.page)}
        />
        <NavigationButton
          item={{ page: 'profile', label: uk.navigation.profile, icon: profileIcon }}
          active={activePage === 'profile'}
          className="app-sidebar__profile"
          onClick={() => navigate('profile')}
        />
      </aside>
      <div className="app-sidebar__spacer" aria-hidden="true" />
    </>
  );
}
