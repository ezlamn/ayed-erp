import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export default function Activity() {
  const { tasks, currentUser, departments, employees } = useApp();
  const [timeFilter, setTimeFilter] = useState('Weekly');
  const userId = currentUser?.id;

  const myTasks = useMemo(() => {
    if (!userId) return [];
    return tasks.filter((t) => t.assignees?.includes(userId));
  }, [tasks, userId]);

  const completedTasks = myTasks.filter(t => t.column === 'done');
  const inProgressTasks = myTasks.filter(t => t.column === 'inwork');
  const completionRate = myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0;

  // Find user's department and team members
  const myDepartment = departments.find(d => currentUser?.departmentId === d.id);
  const myTeamMembers = employees.filter(e => e.departmentId === myDepartment?.id && e.id !== userId);

  // Mocking activity log
  const activityLog = useMemo(() => {
    return myTasks.map(t => ({
      id: t.id,
      action: t.column === 'done' ? 'Completed task' : (t.column === 'inwork' ? 'Working on' : 'Assigned to'),
      title: t.title,
      date: t.column === 'done' ? t.dueDate : t.startDate,
      icon: t.column === 'done' ? 'fa-check-circle' : 'fa-clock',
      color: t.column === 'done' ? 'var(--success)' : 'var(--warning)'
    })).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [myTasks]);

  if (!currentUser) return null;

  return (
    <div className="page-fill">
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <img src={currentUser.avatar} alt={currentUser.name} style={{ width: '64px', height: '64px', borderRadius: '50%', border: '3px solid var(--primary)', objectFit: 'cover' }} />
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-1)', margin: '0 0 4px 0' }}>Hi, {currentUser.name} 👋</h1>
            <p style={{ fontSize: '14px', color: 'var(--text-3)', margin: 0 }}>Here is your activity and performance overview.</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
          {['Daily', 'Weekly', 'Monthly'].map(f => (
            <button 
              key={f}
              onClick={() => setTimeFilter(f)}
              style={{
                padding: '8px 16px',
                border: 'none',
                background: timeFilter === f ? 'var(--primary-soft)' : 'transparent',
                color: timeFilter === f ? 'var(--primary)' : 'var(--text-2)',
                fontWeight: timeFilter === f ? '700' : '500',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Performance Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)' }}>
                  <i className="fa-solid fa-list-check" style={{ fontSize: '18px' }}></i>
                </div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-3)' }}>Total Tasks</div>
              </div>
              <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-1)' }}>{myTasks.length}</div>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}>
                  <i className="fa-solid fa-check-double" style={{ fontSize: '18px' }}></i>
                </div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-3)' }}>Completed</div>
              </div>
              <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--success)' }}>{completedTasks.length}</div>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                  <i className="fa-solid fa-chart-line" style={{ fontSize: '18px' }}></i>
                </div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-3)' }}>Completion Rate</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--primary)' }}>{completionRate}%</div>
                <span style={{ fontSize: '12px', color: 'var(--success)', fontWeight: '700' }}><i className="fa-solid fa-arrow-trend-up"></i> +5%</span>
              </div>
              <div style={{ height: '6px', background: 'var(--bg-secondary)', borderRadius: '3px', marginTop: '12px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${completionRate}%`, background: 'var(--primary)', borderRadius: '3px' }}></div>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', flex: 1 }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '24px' }}>Recent Activity Log</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {activityLog.slice(0, 15).map((log, i) => (
                <div key={i} style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: `${log.color}20`, color: log.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`fa-solid ${log.icon}`}></i>
                    </div>
                    {i < activityLog.length - 1 && i < 14 && <div style={{ width: '2px', flex: 1, background: 'var(--border)' }}></div>}
                  </div>
                  <div style={{ paddingBottom: i === activityLog.length - 1 ? 0 : '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '4px' }}>
                      {log.action} <span style={{ color: 'var(--primary)' }}>"{log.title}"</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-3)', fontWeight: '600' }}>
                      {log.date ? new Date(log.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' }) : 'Recently'}
                    </div>
                  </div>
                </div>
              ))}
              {activityLog.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: '40px 0' }}>
                  <i className="fa-solid fa-ghost" style={{ fontSize: '32px', marginBottom: '16px', opacity: 0.5 }}></i>
                  <p>No recent activity.</p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Current Focus */}
          <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-fire" style={{ color: '#f97316' }}></i> Current Focus
            </h3>
            {inProgressTasks.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {inProgressTasks.map(t => (
                  <div key={t.id} style={{ padding: '16px', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>{t.title}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--text-2)', fontWeight: '600' }}>
                      <span>{t.space || 'General'}</span>
                      <span className="badge-soft status-pill--online">In Progress</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-3)', fontSize: '13px' }}>
                You have no tasks currently in progress.
              </div>
            )}
          </div>

          {/* My Team */}
          <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>My Team</h3>
              <span className="badge-soft">{myDepartment?.name || 'General'}</span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {myTeamMembers.length > 0 ? myTeamMembers.map(member => (
                <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ position: 'relative' }}>
                    <img src={member.avatar} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} alt={member.name} />
                    <span style={{ position: 'absolute', bottom: 0, right: 0, width: '10px', height: '10px', borderRadius: '50%', background: member.status === 'online' ? 'var(--success)' : 'var(--text-3)', border: '2px solid var(--bg-card)' }}></span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-1)' }}>{member.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-3)', fontWeight: '500' }}>{member.role}</div>
                  </div>
                  <button style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-secondary)', border: 'none', color: 'var(--text-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="fa-regular fa-comment"></i>
                  </button>
                </div>
              )) : (
                <div style={{ color: 'var(--text-3)', fontSize: '13px', textAlign: 'center', padding: '16px 0' }}>No other team members found.</div>
              )}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
