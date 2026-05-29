/**
 * AppContext — backward-compatibility shim
 *
 * The application state has been refactored into focused domain contexts:
 *   UIContext, AuthContext, TasksContext, ChatsContext,
 *   TicketsContext, AssetsContext, NotificationsContext, FilesContext
 *
 * This file re-exports `useApp()` which merges all domain contexts so that
 * every existing component continues to work without any changes.
 *
 * ✅ New components should import from the specific context directly for
 *    better re-render performance:
 *      import { useTasks }  from './TasksContext'
 *      import { useChats }  from './ChatsContext'
 *      import { useAuth }   from './AuthContext'
 *      import { useUI }     from './UIContext'
 */

// ── Re-export individual domain hooks ─────────────────────────────────────────
export { useUI }             from './UIContext';
export { useAuth }           from './AuthContext';
export { useTasks }          from './TasksContext';
export { useChats }          from './ChatsContext';
export { useTickets }        from './TicketsContext';
export { useAssets }         from './AssetsContext';
export { useNotifications }  from './NotificationsContext';
export { useFiles }          from './FilesContext';
export { usePermissions }    from './PermissionsContext';

// ── Re-export providers (used by App.jsx) ─────────────────────────────────────
export { UIProvider }            from './UIContext';
export { AuthProvider }          from './AuthContext';
export { TasksProvider }         from './TasksContext';
export { ChatsProvider }         from './ChatsContext';
export { TicketsProvider }       from './TicketsContext';
export { AssetsProvider }        from './AssetsContext';
export { NotificationsProvider } from './NotificationsContext';
export { FilesProvider }         from './FilesContext';
export { PermissionsProvider }   from './PermissionsContext';

// ── Imports needed for the useApp() shim ──────────────────────────────────────
import { useUI }            from './UIContext';
import { useAuth }          from './AuthContext';
import { useTasks }         from './TasksContext';
import { useChats }         from './ChatsContext';
import { useTickets }       from './TicketsContext';
import { useAssets }        from './AssetsContext';
import { useNotifications } from './NotificationsContext';
import { useFiles }         from './FilesContext';
import { usePermissions }   from './PermissionsContext';

/**
 * useApp — backward-compatible hook that merges all domain contexts.
 *
 * Components using this hook will re-render when ANY of the combined
 * contexts changes.  For components that only use one domain (e.g., Chat),
 * prefer importing the specific hook (useChats) for better performance.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => {
  const ui     = useUI();
  const auth   = useAuth();
  const tasks  = useTasks();
  const chats  = useChats();
  const tix    = useTickets();
  const assets = useAssets();
  const notifs = useNotifications();
  const files  = useFiles();
  const perms  = usePermissions();

  return {
    // ── Auth & User ──────────────────────────────────────────────────────────
    currentUser:       auth.currentUser,
    setCurrentUser:    auth.setCurrentUser,
    isAuthenticated:   auth.isAuthenticated,
    setIsAuthenticated:auth.setIsAuthenticated,
    login:             auth.login,
    register:          auth.register,
    logout:            auth.logout,
    loading:           auth.loading,
    authError:         auth.authError,
    updateEmployee:    auth.updateEmployee,
    updateProfile:     auth.updateProfile,
    addEmployee:       auth.addEmployee,
    addDepartment:     auth.addDepartment,
    loadBootstrap:     auth.loadBootstrap,

    // ── Employees & Departments (fetched during bootstrap) ───────────────────
    employees:         perms.filterByDept(auth.employees, e => e.departmentId),
    setEmployees:      auth.setEmployees,
    departments:       auth.departments,
    setDepartments:    auth.setDepartments,

    // ── Tasks ────────────────────────────────────────────────────────────────
    tasks:             perms.filterMyTasks(tasks.tasks, auth.employees),
    addTask:           tasks.addTask,
    updateTask:        tasks.updateTask,

    // ── Chats ────────────────────────────────────────────────────────────────
    chats:             chats.chats,
    sendMessage:       chats.sendMessage,
    createChat:        chats.createChat,

    // ── Tickets ──────────────────────────────────────────────────────────────
    tickets:           perms.filterByDept(tix.tickets, t => {
      const emp = auth.employees.find(e => e.id === t.assigneeId);
      return emp ? emp.departmentId : null;
    }),
    addTicket:         tix.addTicket,
    updateTicket:      tix.updateTicket,
    deleteTicket:      tix.deleteTicket,
    addTicketComment:  tix.addTicketComment,

    // ── Assets ───────────────────────────────────────────────────────────────
    assets:            perms.filterByDept(assets.assets, a => a.departmentId),
    addAsset:          assets.addAsset,
    updateAsset:       assets.updateAsset,
    deleteAsset:       assets.deleteAsset,

    // ── Notifications ─────────────────────────────────────────────────────────
    notifications:         notifs.notifications,
    addNotification:       notifs.addNotification,
    markNotificationRead:  notifs.markNotificationRead,

    // ── Files ─────────────────────────────────────────────────────────────────
    files:             files.files,

    // ── UI ───────────────────────────────────────────────────────────────────
    isSidebarOpen:             ui.isSidebarOpen,
    setIsSidebarOpen:          ui.setIsSidebarOpen,
    isRightSidebarOpen:        ui.isRightSidebarOpen,
    setIsRightSidebarOpen:     ui.setIsRightSidebarOpen,
    isRightSidebarExpanded:    ui.isRightSidebarExpanded,
    setIsRightSidebarExpanded: ui.setIsRightSidebarExpanded,
    theme:             ui.theme,
    setTheme:          ui.setTheme,
    color:             ui.color,
    setColor:          ui.setColor,
    lang:              ui.lang,
    setLang:           ui.setLang,
    t:                 ui.t,
    toasts:            ui.toasts,
    showToast:         ui.showToast,
    dismissToast:      ui.dismissToast,
  };
};

// ── AppProvider — thin wrapper kept for backward compat ───────────────────────
// The real providers are now registered in App.jsx
export function AppProvider({ children }) {
  return children;
}
