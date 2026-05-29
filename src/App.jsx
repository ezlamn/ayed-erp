import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth }             from './context/AuthContext';
import { useUI }               from './context/UIContext';
import { UIProvider }            from './context/UIContext';
import { AuthProvider }          from './context/AuthContext';
import { TasksProvider }         from './context/TasksContext';
import { ChatsProvider }         from './context/ChatsContext';
import { TicketsProvider }       from './context/TicketsContext';
import { AssetsProvider }        from './context/AssetsContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { FilesProvider }         from './context/FilesContext';
import { PermissionsProvider }   from './context/PermissionsContext';
import Sidebar from './components/layout/Sidebar';
import RightSidebar from './components/layout/RightSidebar';
import Header from './components/layout/Header';
import ProjectNav from './components/layout/ProjectNav';
import AyedBoard from './pages/AyedBoard';
import Timeline from './pages/Timeline';
import ListTasks from './pages/ListTasks';
import AdminDashboard from './pages/AdminDashboard';
import ChatWorkspace from './pages/ChatWorkspace';
import Files from './pages/Files';
import Settings from './pages/Settings';
import AssetManagement from './pages/AssetManagement';
import Auth from './pages/Auth';
import Activity from './pages/Activity';
import Calendar from './pages/Calendar';
import Employees from './pages/Employees';
import Tickets from './pages/Tickets';
import UserManagement from './pages/UserManagement';
import Workflow from './pages/Workflow';
import Toast from './components/ui/Toast';
import AnimatedPage from './components/ui/AnimatedPage';
import CommandPalette from './components/ui/CommandPalette';
import { AnimatePresence } from 'framer-motion';
import './index.css';

const TASK_ROUTES = ['/ayed', '/list', '/timeline', '/calendar', '/activity'];

function AppLayout() {
  const { isAuthenticated } = useAuth();
  const { isSidebarOpen, setIsSidebarOpen } = useUI();
  const location = useLocation();
  const { pathname } = location;
  const showProjectNav = TASK_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="*"    element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />

      {/* Mobile overlay — closes sidebar when tapping outside */}
      {isSidebarOpen && (
        <div
          className="sidebar-overlay visible"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="app-main">
        <Header />

        <div className="app-workspace">
          <div className="app-page-scroll">
            {showProjectNav && <ProjectNav />}
            <div className={`app-page-inner ${showProjectNav ? 'app-page-inner--with-tabs' : ''}`}>
              <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                  <Route path="/"            element={<Navigate to="/ayed" replace />} />
                  <Route path="/admin"       element={<AnimatedPage><AdminDashboard /></AnimatedPage>} />
                  <Route path="/chat"        element={<AnimatedPage><ChatWorkspace /></AnimatedPage>} />
                  <Route path="/ayed"        element={<AnimatedPage><AyedBoard /></AnimatedPage>} />
                  <Route path="/list"        element={<AnimatedPage><ListTasks /></AnimatedPage>} />
                  <Route path="/timeline"    element={<AnimatedPage><Timeline /></AnimatedPage>} />
                  <Route path="/calendar"    element={<AnimatedPage><Calendar /></AnimatedPage>} />
                  <Route path="/gantt"       element={<Navigate to="/calendar" replace />} />
                  <Route path="/attachments" element={<AnimatedPage><Files /></AnimatedPage>} />
                  <Route path="/settings"    element={<AnimatedPage><Settings /></AnimatedPage>} />
                  <Route path="/assets"      element={<AnimatedPage><AssetManagement /></AnimatedPage>} />
                  <Route path="/workflow"    element={<AnimatedPage><Workflow /></AnimatedPage>} />
                  <Route path="/employees"   element={<AnimatedPage><Employees /></AnimatedPage>} />
                  <Route path="/tickets"     element={<AnimatedPage><Tickets /></AnimatedPage>} />
                  <Route path="/activity"    element={<AnimatedPage><Activity /></AnimatedPage>} />
                  <Route path="/users"       element={<AnimatedPage><UserManagement /></AnimatedPage>} />
                  <Route path="/auth"        element={<Navigate to="/ayed" replace />} />
                  <Route path="*"            element={<Navigate to="/ayed" replace />} />
                </Routes>
              </AnimatePresence>
            </div>
          </div>

          <RightSidebar />
        </div>
      </div>

      <CommandPalette />
      <Toast />
    </div>
  );
}

/**
 * Provider order (outermost → innermost):
 *  1. UIProvider        — no dependencies
 *  2. AuthProvider      — depends on UIContext (showToast)
 *                         renders boot screen / auth wall before children mount
 *  3. Data providers    — all depend on UIContext; Chats & Tickets also need AuthContext
 *                         they only mount AFTER AuthProvider confirms auth, so they
 *                         start their parallel lazy-loads immediately on mount.
 */
function AppProviders({ children }) {
  return (
    <UIProvider>
      <AuthProvider>
        <PermissionsProvider>
          <TasksProvider>
            <AssetsProvider>
              <FilesProvider>
                <NotificationsProvider>
                  <ChatsProvider>
                    <TicketsProvider>
                      {children}
                    </TicketsProvider>
                  </ChatsProvider>
                </NotificationsProvider>
              </FilesProvider>
            </AssetsProvider>
          </TasksProvider>
        </PermissionsProvider>
      </AuthProvider>
    </UIProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppLayout />
      </AppProviders>
    </BrowserRouter>
  );
}
