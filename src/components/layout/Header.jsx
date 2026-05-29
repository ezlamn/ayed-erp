import { useState, useRef, useEffect } from 'react';
import { useApp }         from '../../context/AppContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useNavigate } from 'react-router-dom';

export default function Header() {
  const { currentUser, updateEmployee, logout, theme, setTheme, color, setColor, lang, setLang, notifications, markNotificationRead, isSidebarOpen, setIsSidebarOpen } = useApp();
  const { userRole, ROLE_LABELS } = usePermissions();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isCheckedIn, setIsCheckedIn] = useState(true);

  
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfileMenu(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStatusChange = (status) => {
    if (currentUser) updateEmployee(currentUser.id, { status });
    setShowProfileMenu(false);
  };

  if (!currentUser) return null;

  return (
    <header className="app-header main-header">
      
      {/* Mobile hamburger — only visible on small screens */}
      <button
        type="button"
        className="btn-icon-round header-mobile-menu-btn"
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        aria-label="Toggle menu"
      >
        <i className={`fa-solid ${isSidebarOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
      </button>

      {/* Brand & Global Search */}
      <div className="header-left">
        <div className="header-brand-wrap">
          <img src="/logo.svg" alt="Ayed Academy" className="header-brand-logo" />
        </div>
        
        <div className="header-search">
          <i className="fa-solid fa-magnifying-glass search-icon"></i>
          <input 
            type="text" 
            placeholder="Search tasks, employees, or files..." 
            className="search-input"
          />
          <div className="search-shortcut">Ctrl K</div>
        </div>
      </div>

      {/* Tools & Profile */}
      <div className="header-actions">
        
        {/* Attendance Toggle */}
        <button 
          onClick={() => setIsCheckedIn(!isCheckedIn)}
          className={`btn-checkin ${isCheckedIn ? 'active' : ''}`}
        >
          <i className="fa-solid fa-fingerprint"></i>
          <span className="checkin-text">{isCheckedIn ? 'Checked In' : 'Check In'}</span>
        </button>

        {/* Quick Messages */}
        <button 
          onClick={() => navigate('/chat')}
          className="btn-icon-round header-msg-btn"
          title="Messages"
        >
          <i className="fa-regular fa-comment-dots"></i>
        </button>

        {/* Settings / Theming Group */}
        <div className="header-tools-group">
          <button 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="btn-icon-round btn-theme-toggle"
            title="Toggle Dark Mode"
          >
            <i className={`fa-solid ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i>
          </button>
          
          <button 
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            className="btn-lang-toggle"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>

          <div className="theme-colors">
            {['blue', 'purple', 'green', 'orange'].map(c => {
              let bg = '#6366f1';
              if(c === 'purple') bg = '#a855f7';
              if(c === 'green') bg = 'var(--success)';
              if(c === 'orange') bg = '#f97316';
              return (
                <button
                  key={c} onClick={() => setColor(c)}
                  className={`color-dot ${color === c ? 'active' : ''}`}
                  style={{ background: bg }}
                />
              )
            })}
          </div>
        </div>

        <div className="header-divider"></div>

        {/* Notifications Toggle */}
        <div ref={notifRef} className="header-notif-wrap">
          <button 
            onClick={() => setShowNotif(!showNotif)}
            className={`btn-icon-round ${showNotif ? 'active' : ''}`}
          >
            <i className="fa-regular fa-bell"></i>
            {notifications.filter(n => !n.read).length > 0 && (
              <span className="notif-badge-dot"></span>
            )}
          </button>
          {showNotif && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <h3>Notifications</h3>
                <span className="notif-count">{notifications.filter(n=>!n.read).length} New</span>
              </div>
              <div className="notif-body">
                {notifications.map(notif => (
                  <div key={notif.id} onClick={() => markNotificationRead(notif.id)} className={`notif-item ${notif.read ? '' : 'unread'}`}>
                    <div className="notif-title">{notif.title}</div>
                    <div className="notif-desc">{notif.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Profile & Status Toggle */}
        <div ref={profileRef} className="header-profile-wrap">
          <div onClick={() => setShowProfileMenu(!showProfileMenu)} className="profile-trigger">
            <div className="profile-info">
              <div className="profile-name">{currentUser.name}</div>
              <div className="profile-status" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className={`status-dot ${currentUser.status}`}></span>
                {currentUser.status === 'online' ? 'Online' : (currentUser.status === 'busy' ? 'Busy' : 'Offline')}
                {ROLE_LABELS[userRole] && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    padding: '1px 7px', borderRadius: 20,
                    background: ROLE_LABELS[userRole].bg,
                    color: ROLE_LABELS[userRole].color,
                    fontSize: 10, fontWeight: 700, marginLeft: 2,
                  }}>
                    <i className={`fa-solid ${ROLE_LABELS[userRole].icon}`} style={{ fontSize: 9 }} />
                    {ROLE_LABELS[userRole].label}
                  </span>
                )}
              </div>
            </div>
            <img src={currentUser.avatar} alt="Profile" className="profile-avatar" />
          </div>


          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div className="profile-dropdown">
              <div className="dropdown-label">Set Status</div>
              <button onClick={() => handleStatusChange('online')} className="dropdown-item">
                <span className="status-dot online"></span> Online
              </button>
              <button onClick={() => handleStatusChange('busy')} className="dropdown-item">
                <span className="status-dot busy"></span> Busy (Do Not Disturb)
              </button>
              <button onClick={() => handleStatusChange('offline')} className="dropdown-item">
                <span className="status-dot offline"></span> Invisible
              </button>
              <div className="dropdown-divider"></div>
              <button onClick={() => navigate('/settings')} className="dropdown-item">
                <i className="fa-solid fa-gear"></i> Account Settings
              </button>
              <button onClick={() => { logout(); navigate('/auth'); setShowProfileMenu(false); }} className="dropdown-item text-danger">
                <i className="fa-solid fa-right-from-bracket"></i> Log Out
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}

