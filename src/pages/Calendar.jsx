import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export default function Calendar() {
  const { tasks } = useApp();
  const [view, setView] = useState('Monthly'); // 'Daily', 'Weekly', 'Monthly'

  // Generate a very simple mock grid for a calendar month
  const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);

  // Group tasks by mock day
  const tasksByDay = useMemo(() => {
    const map = {};
    tasks.forEach(t => {
      // Extract a day number from startDate (1-30) for mock purposes
      const dateObj = new Date(t.dueDate || t.startDate);
      const day = dateObj.getDate() || 1;
      if (!map[day]) map[day] = [];
      map[day].push(t);
    });
    return map;
  }, [tasks]);

  return (
    <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '4px' }}>Task Calendar</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-3)' }}>May 2026</p>
        </div>
        
        <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
          {['Daily', 'Weekly', 'Monthly'].map(v => (
            <button 
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '8px 16px',
                border: 'none',
                background: view === v ? 'var(--primary-soft)' : 'transparent',
                color: view === v ? 'var(--primary)' : 'var(--text-2)',
                fontWeight: view === v ? '700' : '500',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'Monthly' && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border)' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} style={{ padding: '12px', textAlign: 'center', fontSize: '13px', fontWeight: '800', color: 'var(--text-2)' }}>{d}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', minHeight: '600px' }}>
            {/* Blank days for start of month */}
            <div style={{ borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', opacity: 0.5 }}></div>
            <div style={{ borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', opacity: 0.5 }}></div>
            
            {daysInMonth.map(day => (
              <div key={day} style={{ borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '8px', minHeight: '120px' }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: day === 24 ? 'var(--primary)' : 'var(--text-2)', marginBottom: '8px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: day === 24 ? 'var(--primary-soft)' : 'transparent', borderRadius: '50%' }}>
                  {day}
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {(tasksByDay[day] || []).slice(0, 3).map(t => (
                    <div key={t.id} style={{ fontSize: '11px', fontWeight: '600', color: '#ffffff', background: t.column === 'done' ? 'var(--success)' : 'var(--info)', padding: '4px 6px', borderRadius: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.title}
                    </div>
                  ))}
                  {(tasksByDay[day] || []).length > 3 && (
                    <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-3)', textAlign: 'center' }}>+ {(tasksByDay[day].length - 3)} more</div>
                  )}
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {view !== 'Monthly' && (
        <div style={{ textAlign: 'center', padding: '100px', color: 'var(--text-3)' }}>
          <i className="fa-regular fa-calendar" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }}></i>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-1)' }}>{view} View</h2>
          <p>This view maps directly to the active date schedule.</p>
        </div>
      )}

    </div>
  );
}
