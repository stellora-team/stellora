import { useContext } from 'react';
import { NotificationContext } from './notificationContext';

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications має використовуватися всередині NotificationProvider.');
  }
  return context;
}
