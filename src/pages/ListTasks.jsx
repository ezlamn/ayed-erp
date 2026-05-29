import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export default function ListTasks() {
  const { tasks, employees, updateTask } = useApp();
  const [openSpaces, setOpenSpaces] = useState({});
  const [expandedTasks, setExpandedTasks] = useState({});

  const spaces = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      const name = t.space || 'General';
      if (!map[name]) map[name] = [];
      map[name].push(t);
    });
    return Object.entries(map).map(([name, spaceTasks], index) => ({
      id: name,
      name,
      count: spaceTasks.length,
      tasks: spaceTasks,
      isOpen: openSpaces[name] !== undefined ? openSpaces[name] : index === 0,
    }));
  }, [tasks, openSpaces]);

  const toggleSpace = (id) => {
    setOpenSpaces((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTaskExpand = (id, e) => {
    e.stopPropagation();
    setExpandedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTaskStatus = (task, e) => {
    e.stopPropagation();
    const newStatus = task.column === 'done' ? 'todo' : 'done';
    updateTask(task.id, { column: newStatus });
  };

  const toggleSubtask = (task, subtaskId, isDone) => {
    const updatedSubtasks = task.subtasks.map(st => 
      st.id === subtaskId ? { ...st, done: !isDone } : st
    );
    updateTask(task.id, { subtasks: updatedSubtasks });
  };

  return (
    <div className="page-fill">
      <div className="page-toolbar">
        <div>
          <h1 className="page-title">Tasks Checklist</h1>
          <p className="page-subtitle">Track your projects and subtasks in detail</p>
        </div>
      </div>

      <div className="page-fill__scroll checklist-container">
        {spaces.map((space) => (
          <div key={space.id} className="checklist-space">
            <button type="button" className="checklist-space-header" onClick={() => toggleSpace(space.id)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <i className={`fa-solid fa-chevron-${space.isOpen ? 'up' : 'down'} checklist-space-icon`} />
                <h2 className="checklist-space-title">{space.name}</h2>
              </div>
              <span className="badge-soft">{space.count} tasks</span>
            </button>

            {space.isOpen && (
              <div className="checklist-tasks">
                {space.tasks.map((task) => {
                  const isDone = task.column === 'done';
                  const isExpanded = expandedTasks[task.id];
                  const hasSubtasks = task.subtasks && task.subtasks.length > 0;
                  const completedSubtasks = hasSubtasks ? task.subtasks.filter(st => st.done).length : 0;
                  const progress = hasSubtasks ? Math.round((completedSubtasks / task.subtasks.length) * 100) : (isDone ? 100 : 0);
                  
                  return (
                    <div key={task.id} className={`checklist-task-card ${isDone ? 'is-done' : ''}`}>
                      <div className="checklist-task-main" onClick={(e) => toggleTaskExpand(task.id, e)}>
                        
                        <div className="checklist-task-left">
                          <button 
                            className={`checklist-checkbox ${isDone ? 'checked' : ''}`}
                            onClick={(e) => toggleTaskStatus(task, e)}
                          >
                            <i className="fa-solid fa-check"></i>
                          </button>
                          
                          <div className="checklist-task-info">
                            <h3 className="checklist-task-title">{task.title}</h3>
                            <div className="checklist-task-meta">
                              {task.priority && <span className="meta-tag meta-priority"><i className="fa-solid fa-flag"></i> Priority</span>}
                              {task.dueDate && <span className="meta-tag"><i className="fa-regular fa-calendar"></i> {new Date(task.dueDate).toLocaleDateString()}</span>}
                              {hasSubtasks && <span className="meta-tag"><i className="fa-solid fa-list-check"></i> {completedSubtasks}/{task.subtasks.length} Subtasks</span>}
                            </div>
                          </div>
                        </div>

                        <div className="checklist-task-right">
                          <div className="checklist-assignees">
                            {task.assignees?.map(id => {
                              const emp = employees.find(e => e.id === id);
                              if (!emp) return null;
                              return <img key={id} src={emp.avatar} alt={emp.name} title={emp.name} className="assignee-avatar" />;
                            })}
                          </div>
                          {hasSubtasks && (
                            <i className={`fa-solid fa-chevron-${isExpanded ? 'up' : 'down'} expand-icon`} />
                          )}
                        </div>

                      </div>

                      {/* Subtasks Dropdown */}
                      {hasSubtasks && isExpanded && (
                        <div className="checklist-subtasks-area">
                          <div className="checklist-progress-wrap">
                            <div className="checklist-progress-bar">
                              <div className="checklist-progress-fill" style={{ width: `${progress}%`, background: progress === 100 ? 'var(--success)' : 'var(--primary)' }}></div>
                            </div>
                            <span className="checklist-progress-text">{progress}% Completed</span>
                          </div>
                          
                          <div className="checklist-subtasks-list">
                            {task.subtasks.map(st => (
                              <div key={st.id} className={`checklist-subtask-item ${st.done ? 'is-done' : ''}`} onClick={() => toggleSubtask(task, st.id, st.done)}>
                                <div className={`subtask-checkbox ${st.done ? 'checked' : ''}`}>
                                  <i className="fa-solid fa-check"></i>
                                </div>
                                <span className="subtask-text">{st.title}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
