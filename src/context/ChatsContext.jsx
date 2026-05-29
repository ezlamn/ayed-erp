import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError } from '../api/client';
import { useUI } from './UIContext';
import { useAuth } from './AuthContext';

const ChatsContext = createContext(null);

export function ChatsProvider({ children }) {
  const { showToast } = useUI();
  const { currentUser } = useAuth();

  const [chats, setChats]             = useState([]);
  const [chatsLoaded, setChatsLoaded] = useState(false);
  const [chatsLoading, setChatsLoading] = useState(false);

  // ── Auto-load on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    loadChats();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadChats = useCallback(async () => {
    if (chatsLoaded || chatsLoading) return;
    setChatsLoading(true);
    try {
      const data = await api.fetchChats();
      setChats(data);
      setChatsLoaded(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to load chats';
      showToast(message, 'error');
    } finally {
      setChatsLoading(false);
    }
  }, [chatsLoaded, chatsLoading, showToast]);

  const sendMessage = useCallback(async (chatId, text) => {
    // Optimistic message
    const optimistic = {
      id: `m_temp_${Date.now()}`,
      senderId: currentUser?.id,
      text,
      createdAt: new Date().toISOString(),
      isRead: false,
    };

    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          lastMessage: text,
          updatedAt: optimistic.createdAt,
          messages: [...(c.messages || []), optimistic],
        };
      })
    );

    try {
      const msg = await api.sendMessage(chatId, { text });
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, messages: c.messages.map((m) => (m.id === optimistic.id ? msg : m)) }
            : c
        )
      );
    } catch (err) {
      // Rollback optimistic message
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, messages: (c.messages || []).filter((m) => m.id !== optimistic.id) }
            : c
        )
      );
      const message = err instanceof ApiError ? err.message : 'Failed to send message';
      showToast(message, 'error');
    }
  }, [currentUser, showToast]);

  const createChat = useCallback(async (participants, type = 'direct') => {
    try {
      const chat = await api.createChat(participants, type);
      setChats((prev) => [...prev, chat]);
      return chat;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create chat';
      showToast(message, 'error');
      return null;
    }
  }, [showToast]);

  return (
    <ChatsContext.Provider
      value={{
        chats, setChats,
        chatsLoaded, chatsLoading,
        loadChats, sendMessage, createChat,
      }}
    >
      {children}
    </ChatsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChats = () => {
  const ctx = useContext(ChatsContext);
  if (!ctx) throw new Error('useChats must be used within ChatsProvider');
  return ctx;
};
