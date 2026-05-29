import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError } from '../api/client';
import { useUI } from './UIContext';

const TasksContext = createContext(null);

export function TasksProvider({ children }) {
  const { showToast } = useUI();

  const [tasks, setTasks]             = useState([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);

  // ── Auto-load on mount (we only mount after AuthProvider confirms auth) ────
  useEffect(() => {
    loadTasks();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTasks = useCallback(async () => {
    if (tasksLoaded || tasksLoading) return;
    setTasksLoading(true);
    try {
      const data = await api.fetchTasks();
      setTasks(data);
      setTasksLoaded(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to load tasks';
      showToast(message, 'error');
    } finally {
      setTasksLoading(false);
    }
  }, [tasksLoaded, tasksLoading, showToast]);

  const addTask = useCallback(async (data) => {
    try {
      const task = await api.addTask(data);
      setTasks((prev) => [...prev, task]);
      showToast('Task created successfully');
      return task;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create task';
      showToast(message, 'error');
      return null;
    }
  }, [showToast]);

  const updateTask = useCallback(async (taskId, updates) => {
    // Optimistic update
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t)));
    try {
      const updated = await api.updateTask(taskId, updates);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err) {
      // Rollback: re-fetch tasks
      const fresh = await api.fetchTasks().catch(() => null);
      if (fresh) setTasks(fresh);
      const message = err instanceof ApiError ? err.message : 'Failed to save task';
      showToast(message, 'error');
    }
  }, [showToast]);

  return (
    <TasksContext.Provider
      value={{
        tasks, setTasks,
        tasksLoaded, tasksLoading,
        loadTasks, addTask, updateTask,
      }}
    >
      {children}
    </TasksContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTasks = () => {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error('useTasks must be used within TasksProvider');
  return ctx;
};
