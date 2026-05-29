import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export default function Timeline() {
  const { tasks, employees } = useApp();
  const [selectedSpace, setSelectedSpace] = useState(null);

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  // Group tasks by Space to form "Projects" on the timeline
  const projects = useMemo(() => {
    const map = {};
    tasks.forEach(t => {
      const space = t.space || 'General';
      if (!map[space]) {
        map[space] = { id: space, name: space, tasks: [], startDate: null, dueDate: null, assignees: new Set() };
      }
      map[space].tasks.push(t);
      if (t.assignees) t.assignees.forEach(a => map[space].assignees.add(a));
      
      const tStart = t.startDate ? new Date(t.startDate) : null;
      const tDue = t.dueDate ? new Date(t.dueDate) : null;

      if (tStart && (!map[space].startDate || tStart < map[space].startDate)) map[space].startDate = tStart;
      if (tDue && (!map[space].dueDate || tDue > map[space].dueDate)) map[space].dueDate = tDue;
    });

    const colors = ['var(--primary)', 'var(--info)', 'var(--success)', 'var(--warning)', '#f97316', '#ec4899'];

    return Object.values(map).map((p, i) => {
      // Default to today if no dates
      const start = p.startDate || new Date(now - 3 * 86400000);
      const end = p.dueDate || new Date(start.getTime() + 5 * 86400000);
      
      const startDay = start.getDate();
      const endDay = end.getDate();

      return {
        ...p,
        startDay: Math.max(1, startDay),
        endDay: Math.min(30, Math.max(startDay + 1, endDay)),
        color: colors[i % colors.length],
        assignees: Array.from(p.assignees)
      };
    }).sort((a, b) => a.startDay - b.startDay);
  }, [tasks, employees, now]);

  const DATES = Array.from({ length: 30 }, (_, i) => i + 1);
  const TODAY = new Date().getDate();

  return (
    <div style={{ display: 'flex', height: '100%', position: 'relative', overflow: 'hidden' }}>
      
      {/* Gantt Chart Area */}
      <div style={{ flex: 1, overflowX: 'auto', padding: '24px' }}>
        
        {/* Month Header */}
        <div style={{ textAlign: 'center', fontSize: '14px', fontWeight: '800', color: 'var(--text-1)', letterSpacing: '1px', marginBottom: '24px' }}>
          {new Date().toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase()}
        </div>

        {/* Days Header */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '32px', position: 'relative', minWidth: '800px' }}>
          {DATES.map(d => (
            <div key={d} style={{ flex: 1, textAlign: 'center', fontSize: '12px', fontWeight: '700', color: d === TODAY ? 'var(--bg-card)' : 'var(--text-2)', position: 'relative' }}>
              {d === TODAY ? (
                <span style={{ background: '#f97316', padding: '4px 8px', borderRadius: '4px', zIndex: 10, position: 'relative' }}>Today {d}</span>
              ) : (
                d
              )}
            </div>
          ))}
          {/* Vertical Today Line */}
          <div style={{ position: 'absolute', left: `${((TODAY - 1) / 30) * 100 + (50 / 30)}%`, top: '24px', bottom: '-2000px', width: '2px', background: '#f97316', zIndex: 0, opacity: 0.5 }}></div>
        </div>

        {/* Chart Rows */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '20px', zIndex: 1, minWidth: '800px' }}>
          {projects.map(proj => {
            const left = ((proj.startDay - 1) / 30) * 100;
            const width = ((proj.endDay - proj.startDay + 1) / 30) * 100;
            
            const firstAssignee = proj.assignees.length > 0 ? employees.find(e => e.id === proj.assignees[0]) : null;

            return (
              <div key={proj.id} style={{ position: 'relative', height: '36px', display: 'flex', alignItems: 'center' }}>
                {/* Background track line */}
                <div style={{ position: 'absolute', left: 0, right: 0, height: '1px', background: 'var(--border)', zIndex: -1, opacity: 0.5 }}></div>

                <div 
                  onClick={() => setSelectedSpace(proj)}
                  style={{ 
                    position: 'absolute', 
                    left: `${left}%`, 
                    width: `${width}%`, 
                    height: '100%', 
                    background: proj.color,
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 12px',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '700',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'; }}
                >
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{proj.name}</span>
                  {firstAssignee && (
                    <img src={firstAssignee.avatar} alt="user" style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', marginLeft: '8px' }} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Drawer Popup for Project Details */}
      <div className={`tk-drawer ${selectedSpace ? 'tk-drawer--open' : ''}`}>
        <div className="tk-drawer__overlay" onClick={() => setSelectedSpace(null)} />
        <div className="tk-drawer__panel">
          {selectedSpace && (
            <>
              <div className="tk-drawer__header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: selectedSpace.color }}></span>
                    <h2 className="tk-drawer__title" style={{ margin: 0 }}>{selectedSpace.name}</h2>
                  </div>
                  <span className="badge-soft">{selectedSpace.tasks.length} Total Tasks</span>
                </div>
                <button className="tk-drawer__close" onClick={() => setSelectedSpace(null)}>
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              <div className="tk-drawer__body" style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '24px' }}>
                
                {/* Project Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px', background: 'var(--bg-secondary)', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-3)', marginBottom: '4px', textTransform: 'uppercase' }}>Timeline</div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-1)' }}>Day {selectedSpace.startDay} - {selectedSpace.endDay}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-3)', marginBottom: '4px', textTransform: 'uppercase' }}>Completion</div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--success)' }}>
                      {Math.round((selectedSpace.tasks.filter(t => t.column === 'done').length / (selectedSpace.tasks.length || 1)) * 100)}%
                    </div>
                  </div>
                </div>

                {/* Team Members */}
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '12px' }}>Project Team</h3>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {selectedSpace.assignees.length > 0 ? selectedSpace.assignees.map(id => {
                      const emp = employees.find(e => e.id === id);
                      if(!emp) return null;
                      return (
                        <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-card)', padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                          <img src={emp.avatar} style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }} alt="" />
                          <span style={{ fontSize: '12px', fontWeight: '600' }}>{emp.name}</span>
                        </div>
                      );
                    }) : <span style={{ fontSize: '13px', color: 'var(--text-3)' }}>No members assigned</span>}
                  </div>
                </div>

                {/* Tasks List */}
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '12px' }}>Associated Tasks</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {selectedSpace.tasks.map(task => (
                      <div key={task.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontSize: '14px', fontWeight: '600', color: task.column === 'done' ? 'var(--text-3)' : 'var(--text-1)', textDecoration: task.column === 'done' ? 'line-through' : 'none' }}>
                            {task.title}
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--text-2)' }}>
                            <i className="fa-regular fa-comment" style={{ marginRight: '4px' }}></i> {task.comments?.length || 0}
                            <i className="fa-solid fa-paperclip" style={{ marginLeft: '12px', marginRight: '4px' }}></i> {task.attachments?.length || 0}
                          </span>
                        </div>
                        <span className={`status-pill status-pill--${task.column === 'done' ? 'online' : 'offline'}`}>
                          {task.column === 'inwork' ? 'In Progress' : (task.column || 'TODO').toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
