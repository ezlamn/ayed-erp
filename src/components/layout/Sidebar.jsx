import { NavLink } from 'react-router-dom';
import { useApp }         from '../../context/AppContext';
import { usePermissions } from '../../context/PermissionsContext';

export default function Sidebar() {
  const { currentUser, isSidebarOpen, setIsSidebarOpen } = useApp();
  const { canAccessRoute, userRole, ROLE_LABELS }         = usePermissions();
  const collapsed = !isSidebarOpen;

  if (!currentUser) return null;

  const roleCfg = ROLE_LABELS[userRole] || ROLE_LABELS.employee;

  // All nav items — filtered by canAccessRoute
  const NAV_MAIN = [
    { to: '/admin',       icon: 'fa-chart-line',         label: 'Dashboard'  },
    { to: '/workflow',    icon: 'fa-network-wired',      label: 'Workflow'   },
    { to: '/ayed',        icon: 'fa-list-check',          label: 'Tasks'      },
    { to: '/chat',        icon: 'fa-rocketchat',          label: 'Chat',  brand: true },
    { to: '/activity',    icon: 'fa-chart-pie',           label: 'Activity'   },
    { to: '/attachments', icon: 'fa-cloud',               label: 'Files'      },
    { to: '/assets',      icon: 'fa-laptop-medical',      label: 'Assets'     },
    { to: '/tickets',     icon: 'fa-screwdriver-wrench',  label: 'Tickets'    },
    { to: '/employees',   icon: 'fa-users',               label: 'Staff'      },
  ].filter((item) => canAccessRoute(item.to));

  const NAV_SYSTEM = [
    { to: '/users',    icon: 'fa-users-gear', label: 'Users', show: canAccessRoute('/users') },
    { to: '/settings', icon: 'fa-gear',       label: 'Settings', show: true },
  ].filter((item) => item.show);

  return (
    <aside
      className={`app-sidebar ${collapsed ? 'app-sidebar--collapsed' : 'app-sidebar--mobile-open'}`}
      aria-label="Main sidebar"
    >
      {/* Header: logo + user + toggle */}
      <div className="app-sidebar__header">
        {!collapsed && (
          <img src="/logo.svg" alt="" className="app-sidebar__logo" />
        )}
        <NavLink
          to="/settings"
          className="app-sidebar__avatar-btn"
          title={currentUser.name}
        >
          <img src={currentUser.avatar} alt="" />
          <span className="app-sidebar__status-dot" />
        </NavLink>
        <button
          type="button"
          className="app-sidebar__toggle"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          aria-label="Toggle sidebar"
        >
          <i className="fa-solid fa-bars" />
        </button>
      </div>

      {/* User name + Role badge */}
      {!collapsed && (
        <div className="app-sidebar__user-line">
          <span className="app-sidebar__user-name">{currentUser.name}</span>
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '2px 8px', borderRadius: 20, marginTop: 3,
              background: roleCfg.bg, color: roleCfg.color,
              fontSize: 10, fontWeight: 700,
            }}
          >
            <i className={`fa-solid ${roleCfg.icon}`} style={{ fontSize: 9 }} />
            {roleCfg.label}
          </span>
        </div>
      )}

      {/* Main nav */}
      <nav className="app-sidebar__nav" aria-label="Main menu">
        <span className="app-sidebar__section-label">{collapsed ? '' : 'Menu'}</span>
        {NAV_MAIN.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={item.label}
            className={({ isActive }) =>
              `sidebar-nav-item sidebar-nav-item--compact ${isActive ? 'active' : ''} ${collapsed ? 'collapsed' : ''}`
            }
          >
            <i className={`${item.brand ? 'fa-brands' : 'fa-solid'} ${item.icon} nav-icon`} />
            {!collapsed && <span className="nav-text">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* System/footer nav */}
      <div className="app-sidebar__footer">
        {!collapsed && <span className="app-sidebar__section-label">System</span>}
        {NAV_SYSTEM.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={item.label}
            className={({ isActive }) =>
              `sidebar-nav-item sidebar-nav-item--compact ${isActive ? 'active' : ''} ${collapsed ? 'collapsed' : ''}`
            }
          >
            <i className={`fa-solid ${item.icon} nav-icon`} />
            {!collapsed && <span className="nav-text">{item.label}</span>}
          </NavLink>
        ))}

        <a
          href="https://wa.me/201012345678"
          target="_blank"
          rel="noreferrer"
          title="WhatsApp Support"
          className={`sidebar-nav-item sidebar-nav-item--compact sidebar-nav-item--support ${collapsed ? 'collapsed' : ''}`}
        >
          <i className="fa-brands fa-whatsapp nav-icon" />
          {!collapsed && <span className="nav-text">Support</span>}
        </a>
      </div>
    </aside>
  );
}
