import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api, ApiError, setToken, checkHealth } from '../api/client';
import { BootScreen, ConnectionErrorScreen } from '../components/ui/BootScreen.jsx';
import { useUI } from './UIContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useUI();

  const [currentUser, setCurrentUser]     = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!sessionStorage.getItem('erp_token')
  );
  const [loading, setLoading]             = useState(
    () => !!sessionStorage.getItem('erp_token')
  );
  const [connectionError, setConnectionError] = useState(false);
  const [authError, setAuthError]         = useState(null);

  // employees & departments are fetched in bootstrap (needed everywhere in the UI)
  const [employees, setEmployees]         = useState([]);
  const [departments, setDepartments]     = useState([]);

  // ── Bootstrap (lightweight: currentUser + employees + departments) ──────────
  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setConnectionError(false);
    try {
      const data = await api.bootstrap();
      setCurrentUser(data.currentUser);
      setEmployees(data.employees   || []);
      setDepartments(data.departments || []);
      setIsAuthenticated(true);
    } catch (err) {
      setToken(null);
      setIsAuthenticated(false);
      if (err.code === 'NETWORK' || !(await checkHealth())) {
        setConnectionError(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Retry after connection error ───────────────────────────────────────────
  const retryConnection = useCallback(async () => {
    setConnectionError(false);
    setLoading(true);
    const ok = await checkHealth();
    if (!ok) {
      setConnectionError(true);
      setLoading(false);
      return;
    }
    if (sessionStorage.getItem('erp_token')) {
      await loadBootstrap();
    } else {
      setLoading(false);
    }
  }, [loadBootstrap]);

  // ── Auto-load on mount if token exists ─────────────────────────────────────
  useEffect(() => {
    if (isAuthenticated && sessionStorage.getItem('erp_token')) {
      loadBootstrap();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auth actions ───────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    setAuthError(null);
    setLoading(true);
    try {
      const { token, user } = await api.login(email, password);
      setToken(token);
      setCurrentUser(user);
      setIsAuthenticated(true);
      await loadBootstrap();
      return true;
    } catch (err) {
      const message = err instanceof ApiError
        ? err.message
        : 'Login failed. Please try again.';
      setAuthError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadBootstrap]);

  const register = useCallback(async (name, email, password) => {
    setAuthError(null);
    setLoading(true);
    try {
      const { token, user } = await api.register(name, email, password);
      setToken(token);
      setCurrentUser(user);
      setIsAuthenticated(true);
      await loadBootstrap();
      return true;
    } catch (err) {
      const message = err instanceof ApiError
        ? err.message
        : 'Registration failed. Please try again.';
      setAuthError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadBootstrap]);

  const logout = useCallback(() => {
    setToken(null);
    setIsAuthenticated(false);
    setCurrentUser(null);
    setEmployees([]);
    setDepartments([]);
  }, []);

  // ── Employee mutations (here because employees live in AuthContext) ─────────
  const updateEmployee = useCallback(async (empId, updates) => {
    // Optimistic update
    setEmployees((prev) => prev.map((e) => (e.id === empId ? { ...e, ...updates } : e)));
    if (currentUser?.id === empId) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
    }
    try {
      const updated = await api.updateEmployee(empId, updates);
      setEmployees((prev) => prev.map((e) => (e.id === empId ? updated : e)));
      if (currentUser?.id === empId) setCurrentUser(updated);
    } catch (err) {
      // Rollback
      await loadBootstrap();
      const message = err instanceof ApiError ? err.message : 'Failed to update employee';
      showToast(message, 'error');
    }
  }, [loadBootstrap, currentUser, showToast]);

  const updateProfile = useCallback(async (updates) => {
    if (!currentUser) return;
    setCurrentUser((prev) => ({ ...prev, ...updates }));
    setEmployees((prev) =>
      prev.map((e) => (e.id === currentUser.id ? { ...e, ...updates } : e))
    );
    try {
      const updated = await api.updateEmployee(currentUser.id, updates);
      setCurrentUser(updated);
      setEmployees((prev) => prev.map((e) => (e.id === currentUser.id ? updated : e)));
      showToast('Profile updated successfully');
    } catch (err) {
      await loadBootstrap();
      const message = err instanceof ApiError ? err.message : 'Failed to update profile';
      showToast(message, 'error');
    }
  }, [currentUser, loadBootstrap, showToast]);

  const addEmployee = useCallback(async (empData) => {
    try {
      const emp = await api.addEmployee(empData);
      setEmployees((prev) => [...prev, emp]);
      showToast('Employee added successfully');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to add employee';
      showToast(message, 'error');
    }
  }, [showToast]);

  const addDepartment = useCallback(async (name) => {
    try {
      const dept = await api.addDepartment(name);
      setDepartments((prev) => [...prev, dept]);
      showToast('Department added');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to add department';
      showToast(message, 'error');
    }
  }, [showToast]);

  // ── Boot / Error screens (before rendering children) ──────────────────────
  if (connectionError) {
    return (
      <ConnectionErrorScreen
        onRetry={retryConnection}
        onOffline={() => {
          setConnectionError(false);
          setIsAuthenticated(false);
        }}
      />
    );
  }

  if (loading || (isAuthenticated && !currentUser)) {
    return <BootScreen message="Loading workspace..." />;
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser, setCurrentUser,
        isAuthenticated, setIsAuthenticated,
        employees, setEmployees,
        departments, setDepartments,
        login, register, logout,
        loading, authError,
        updateEmployee, updateProfile,
        addEmployee, addDepartment,
        loadBootstrap,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
