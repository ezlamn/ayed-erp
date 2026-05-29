import { NavLink } from 'react-router-dom';

export default function ProjectNav() {
  return (
    <div className="project-nav-bar">
      <div style={{ display: 'flex', gap: '32px' }}>
        <NavLink to="/list" className={({isActive}) => `project-tab ${isActive?'active':''}`}>
          <i className="fa-solid fa-list-check"></i> List Tasks
        </NavLink>
        <NavLink to="/ayed" className={({isActive}) => `project-tab ${isActive?'active':''}`}>
          <i className="fa-solid fa-border-all"></i> Boards
        </NavLink>
        <NavLink to="/calendar" className={({isActive}) => `project-tab ${isActive?'active':''}`}>
          <i className="fa-regular fa-calendar"></i> Calendar
        </NavLink>
        <NavLink to="/timeline" className={({isActive}) => `project-tab ${isActive?'active':''}`}>
          <i className="fa-solid fa-bars-staggered"></i> Timeline
        </NavLink>
        <NavLink to="/activity" className={({isActive}) => `project-tab ${isActive?'active':''}`}>
          <i className="fa-solid fa-chart-line"></i> Activity
        </NavLink>
      </div>

      <div style={{ position: 'relative', width: '240px' }}>
        <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: '13px' }}></i>
        <input 
          type="text" 
          placeholder="Search Tasks" 
          style={{ 
            width: '100%', 
            height: '36px', 
            borderRadius: '18px', 
            border: '1px solid var(--border)', 
            background: 'var(--bg-primary)',
            padding: '0 16px 0 40px',
            fontSize: '12px',
            color: 'var(--text-2)',
            outline: 'none'
          }} 
        />
      </div>
    </div>
  );
}
