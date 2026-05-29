import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../api/client';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const [notifications, setNotifications]   = useState([]);
  const [notifLoaded, setNotifLoaded]       = useState(false);

  // ── Auto-load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    loadNotifications();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadNotifications = useCallback(async () => {
    if (notifLoaded) return;
    try {
      const data = await api.fetchNotifications();
      setNotifications(data);
      setNotifLoaded(true);
    } catch {
      // notifications are non-critical — fail silently
    }
  }, [notifLoaded]);

  const addNotification = useCallback(async (notif) => {
    try {
      const n = await api.addNotification(notif);
      setNotifications((prev) => [n, ...prev]);
    } catch {
      /* non-critical */
    }
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await api.markNotificationRead(id);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <NotificationsContext.Provider
      value={{
        notifications, setNotifications,
        notifLoaded,
        loadNotifications, addNotification, markNotificationRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
};
