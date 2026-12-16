import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { NotificationContext } from './notificationContext';
import './NotificationProvider.css';

type Notification = {
  id: number;
  message: string;
};

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notification, setNotification] = useState<Notification | null>(null);
  const nextId = useRef(0);

  const notifyError = useCallback((message: string) => {
    nextId.current += 1;
    setNotification({ id: nextId.current, message });
  }, []);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = window.setTimeout(() => setNotification(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notification]);

  return (
    <NotificationContext.Provider value={{ notifyError }}>
      {children}
      {notification && (
        <div className="stellora-toast" role="alert" key={notification.id}>
          <span className="stellora-toast-icon" aria-hidden="true">!</span>
          <p>{notification.message}</p>
          <button
            type="button"
            aria-label="Закрити повідомлення"
            onClick={() => setNotification(null)}
          >
            ×
          </button>
        </div>
      )}
    </NotificationContext.Provider>
  );
}
