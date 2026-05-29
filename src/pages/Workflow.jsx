import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';

function WorkflowEmployeeCard({ employee, tasks }) {
  const eTasks = tasks.filter(t => t.assignees?.includes(employee.id));
  const activeTasks = eTasks.filter(t => t.column !== 'done');
  const doneTasks = eTasks.filter(t => t.column === 'done');

  return (
    <div className="wf-emp-card">
      <div className="wf-emp-header">
        <img src={employee.avatar} alt="" className="wf-emp-avatar" />
        <div className="wf-emp-info">
          <div className="wf-emp-name">{employee.name}</div>
          <div className="wf-emp-role">{employee.jobDescription || 'Employee'}</div>
        </div>
        <div className={`wf-emp-status wf-emp-status--${employee.status}`}></div>
      </div>
      
      <div className="wf-emp-stats">
        <div className="wf-stat">
          <span className="wf-stat-label">Active</span>
          <span className="wf-stat-val text-warning">{activeTasks.length}</span>
        </div>
        <div className="wf-stat">
          <span className="wf-stat-label">Done</span>
          <span className="wf-stat-val text-success">{doneTasks.length}</span>
        </div>
      </div>

      <div className="wf-emp-tasks">
        {activeTasks.length === 0 ? (
          <div className="wf-no-tasks">No active tasks</div>
        ) : (
          activeTasks.slice(0, 3).map(t => {
            const pStr = typeof t.priority === 'boolean' 
              ? (t.priority ? 'high' : 'medium') 
              : String(t.priority || 'medium').toLowerCase();
            return (
              <div key={t.id} className="wf-task-item">
                <span className={`wf-task-dot bg-${pStr}`}></span>
                <span className="wf-task-title">{t.title}</span>
              </div>
            );
          })
        )}
        {activeTasks.length > 3 && (
          <div className="wf-task-more">+{activeTasks.length - 3} more</div>
        )}
      </div>
    </div>
  );
}

export default function Workflow() {
  const { departments, employees, tasks } = useApp();
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('All');

  const filteredDepts = useMemo(() => {
    let ds = departments;
    if (filterDept !== 'All') ds = ds.filter(d => d.id === filterDept);
    return ds;
  }, [departments, filterDept]);

  return (
    <div className="page-fill wf-page" style={{ padding: '24px', overflowY: 'auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '8px' }}>Company Workflow</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-3)' }}>Live view of all departments, employees, and active workloads.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="tk-search-wrap">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              type="search"
              placeholder="Search employees..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="tk-search-input"
              style={{ width: 250 }}
            />
          </div>
          <select 
            value={filterDept} 
            onChange={e => setFilterDept(e.target.value)}
            className="select-compact"
          >
            <option value="All">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {/* Departments Matrix */}
      <div className="wf-matrix">
        <AnimatePresence>
          {filteredDepts.map(dept => {
            let deptEmps = employees.filter(e => e.departmentId === dept.id);
            if (search.trim()) {
              const q = search.trim().toLowerCase();
              deptEmps = deptEmps.filter(e => e.name.toLowerCase().includes(q) || e.username.toLowerCase().includes(q));
            }
            if (deptEmps.length === 0) return null;

            // Department Stats
            const deptTasks = tasks.filter(t => t.assignees?.some(id => deptEmps.some(e => e.id === id)));
            const deptActive = deptTasks.filter(t => t.column !== 'done').length;
            const deptDone = deptTasks.filter(t => t.column === 'done').length;

            return (
              <motion.section 
                key={dept.id} 
                className="wf-dept-section"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <div className="wf-dept-header">
                  <div className="wf-dept-title">
                    <i className="fa-solid fa-building" style={{ color: 'var(--primary)', marginRight: 8 }} />
                    {dept.name} Department
                    <span className="wf-emp-count">{deptEmps.length}</span>
                  </div>
                  <div className="wf-dept-stats">
                    <span title="Active Tasks"><i className="fa-solid fa-fire text-warning" /> {deptActive}</span>
                    <span title="Completed Tasks"><i className="fa-solid fa-circle-check text-success" /> {deptDone}</span>
                  </div>
                </div>

                <div className="wf-emp-grid">
                  {deptEmps.map(emp => (
                    <WorkflowEmployeeCard key={emp.id} employee={emp} tasks={tasks} />
                  ))}
                </div>
              </motion.section>
            );
          })}
        </AnimatePresence>
      </div>

      <style>{`
        .wf-page {
          background: var(--bg-primary);
        }
        .wf-matrix {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .wf-dept-section {
          background: var(--bg-secondary);
          border-radius: 16px;
          border: 1px solid var(--border);
          overflow: hidden;
          box-shadow: var(--shadow-sm);
        }
        .wf-dept-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: var(--bg-tertiary);
          border-bottom: 1px solid var(--border);
        }
        .wf-dept-title {
          font-size: 18px;
          font-weight: 700;
          color: var(--text-1);
          display: flex;
          align-items: center;
        }
        .wf-emp-count {
          margin-left: 8px;
          background: var(--bg-primary);
          color: var(--text-2);
          padding: 2px 8px;
          border-radius: 20px;
          font-size: 12px;
          border: 1px solid var(--border);
        }
        .wf-dept-stats {
          display: flex;
          gap: 16px;
          font-size: 14px;
          font-weight: 600;
          color: var(--text-2);
        }
        .wf-dept-stats span {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .wf-emp-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
          padding: 24px;
        }
        .wf-emp-card {
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 16px;
          transition: all 0.2s ease;
        }
        .wf-emp-card:hover {
          border-color: var(--border-focus);
          box-shadow: var(--shadow-md);
        }
        .wf-emp-header {
          display: flex;
          align-items: center;
          gap: 12px;
          position: relative;
          margin-bottom: 16px;
        }
        .wf-emp-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid var(--bg-secondary);
        }
        .wf-emp-info {
          flex: 1;
          min-width: 0;
        }
        .wf-emp-name {
          font-weight: 700;
          color: var(--text-1);
          font-size: 15px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .wf-emp-role {
          font-size: 12px;
          color: var(--text-3);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .wf-emp-status {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          position: absolute;
          top: 0;
          right: 0;
        }
        .wf-emp-status--online { background: var(--success); box-shadow: 0 0 0 3px var(--success-soft); }
        .wf-emp-status--busy { background: var(--danger); box-shadow: 0 0 0 3px var(--danger-soft); }
        .wf-emp-status--offline { background: var(--text-3); box-shadow: 0 0 0 3px var(--bg-tertiary); }
        
        .wf-emp-stats {
          display: flex;
          gap: 16px;
          padding-bottom: 12px;
          border-bottom: 1px dashed var(--border);
          margin-bottom: 12px;
        }
        .wf-stat {
          display: flex;
          flex-direction: column;
        }
        .wf-stat-label {
          font-size: 11px;
          color: var(--text-3);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .wf-stat-val {
          font-size: 18px;
          font-weight: 800;
        }
        
        .wf-emp-tasks {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .wf-no-tasks {
          font-size: 12px;
          color: var(--text-3);
          font-style: italic;
          text-align: center;
          padding: 8px 0;
        }
        .wf-task-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--text-2);
          background: var(--bg-secondary);
          padding: 6px 10px;
          border-radius: 6px;
          border: 1px solid var(--border);
        }
        .wf-task-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .wf-task-title {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .wf-task-more {
          font-size: 11px;
          color: var(--primary);
          text-align: center;
          font-weight: 600;
          margin-top: 4px;
        }
        .bg-critical { background: var(--danger); }
        .bg-high { background: var(--warning); }
        .bg-medium { background: var(--info); }
        .bg-low { background: var(--success); }
        .text-warning { color: var(--warning); }
        .text-success { color: var(--success); }
      `}</style>
    </div>
  );
}
