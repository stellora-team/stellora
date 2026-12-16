import { createContext } from 'react';

export type NotificationContextValue = {
  notifyError: (message: string) => void;
};

export const NotificationContext =
  createContext<NotificationContextValue | null>(null);
