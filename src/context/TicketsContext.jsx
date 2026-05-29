import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError } from '../api/client';
import { useUI } from './UIContext';
import { useAuth } from './AuthContext';

const TicketsContext = createContext(null);

export function TicketsProvider({ children }) {
  const { showToast } = useUI();
  const { currentUser } = useAuth();

  const [tickets, setTickets]               = useState([]);
  const [ticketsLoaded, setTicketsLoaded]   = useState(false);
  const [ticketsLoading, setTicketsLoading] = useState(false);

  // ── Auto-load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    loadTickets();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTickets = useCallback(async () => {
    if (ticketsLoaded || ticketsLoading) return;
    setTicketsLoading(true);
    try {
      const data = await api.fetchTickets();
      setTickets(data);
      setTicketsLoaded(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to load tickets';
      showToast(message, 'error');
    } finally {
      setTicketsLoading(false);
    }
  }, [ticketsLoaded, ticketsLoading, showToast]);

  const addTicket = useCallback(async (ticket) => {
    try {
      const created = await api.addTicket(ticket);
      setTickets((prev) => [created, ...prev]);
      showToast('Ticket created successfully');
      return created.id;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create ticket';
      showToast(message, 'error');
      return null;
    }
  }, [showToast]);

  const updateTicket = useCallback(async (id, updates) => {
    // Optimistic update
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    try {
      const updated = await api.updateTicket(id, updates);
      setTickets((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      // Rollback
      const fresh = await api.fetchTickets().catch(() => null);
      if (fresh) setTickets(fresh);
      const message = err instanceof ApiError ? err.message : 'Failed to update ticket';
      showToast(message, 'error');
    }
  }, [showToast]);

  const deleteTicket = useCallback(async (id) => {
    // Optimistic delete
    setTickets((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.deleteTicket(id);
      showToast('Ticket deleted');
    } catch (err) {
      // Rollback
      const fresh = await api.fetchTickets().catch(() => null);
      if (fresh) setTickets(fresh);
      const message = err instanceof ApiError ? err.message : 'Failed to delete ticket';
      showToast(message, 'error');
    }
  }, [showToast]);

  const addTicketComment = useCallback(async (ticketId, text) => {
    if (!currentUser) return null;
    try {
      const comment = await api.addTicketComment(ticketId, text, currentUser.id);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, comments: [...(t.comments || []), comment] }
            : t
        )
      );
      return comment;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to add comment';
      showToast(message, 'error');
      return null;
    }
  }, [currentUser, showToast]);

  return (
    <TicketsContext.Provider
      value={{
        tickets, setTickets,
        ticketsLoaded, ticketsLoading,
        loadTickets, addTicket, updateTicket, deleteTicket, addTicketComment,
      }}
    >
      {children}
    </TicketsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTickets = () => {
  const ctx = useContext(TicketsContext);
  if (!ctx) throw new Error('useTickets must be used within TicketsProvider');
  return ctx;
};
