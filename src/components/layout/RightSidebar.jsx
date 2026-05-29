import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function RightSidebar() {
  const {
    employees,
    tasks,
    updateTask,
    addTask,
    isRightSidebarOpen,
    isRightSidebarExpanded,
    setIsRightSidebarExpanded,
    showToast
  } = useApp();
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState('view'); // 'view' | 'assign' | 'create'
  
  // Create Task Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  
  // Assign Existing Task State
  const [selectedTaskId, setSelectedTaskId] = useState('');

  const navigate = useNavigate();

  const expanded = isRightSidebarExpanded;

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name?.toLowerCase().includes(q) ||
        e.username?.toLowerCase().includes(q) ||
        e.role?.toLowerCase().includes(q)
    );
  }, [employees, search]);

  if (!isRightSidebarOpen) return null;

  const handleCloseModal = () => {
    setSelectedEmp(null);
    setModalMode('view');
    setNewTaskTitle('');
    setSelectedTaskId('');
  };

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim()) return;
    await addTask({
      title: newTaskTitle.trim(),
      assignees: [selectedEmp.id],
      column: 'todo'
    });
    handleCloseModal();
  };

  const handleAssignExistingTask = async () => {
    if (!selectedTaskId) return;
    const task = tasks.find(t => t.id === selectedTaskId);
    if (!task) return;
    
    if (task.assignees.includes(selectedEmp.id)) {
      showToast('User is already assigned to this task');
      return;
    }
    
    await updateTask(selectedTaskId, {
      assignees: [...task.assignees, selectedEmp.id]
    });
    showToast('Task assigned successfully!');
    handleCloseModal();
  };

  return (
    <>
      <aside className={`app-right-sidebar ${expanded ? 'app-right-sidebar--expanded' : 'app-right-sidebar--collapsed'}`}>
        <div className="app-right-sidebar__header">
          {expanded && <h3 className="app-right-sidebar__title">Team</h3>}
          <button
            type="button"
            className="app-right-sidebar__toggle"
            onClick={() => setIsRightSidebarExpanded(!expanded)}
            title={expanded ? 'Collapse' : 'Expand'}
            aria-label="Toggle team panel"
          >
            <i className={`fa-solid ${expanded ? 'fa-angles-right' : 'fa-angles-left'}`} />
          </button>
        </div>

        {expanded && (
          <div className="app-right-sidebar__search">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              type="search"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search employees"
            />
            {search && (
              <button type="button" className="app-right-sidebar__clear" onClick={() => setSearch('')} aria-label="Clear search">
                <i className="fa-solid fa-xmark" />
              </button>
            )}
          </div>
        )}

        <div className="app-right-sidebar__list" role="list">
          {filteredEmployees.length === 0 ? (
            <p className="app-right-sidebar__empty">{search ? 'No matches' : 'No employees'}</p>
          ) : (
            filteredEmployees.map((emp) => {
              let statusColor = 'var(--text-3)';
              if (emp.status === 'online') statusColor = 'var(--success)';
              if (emp.status === 'busy') statusColor = 'var(--danger)';

              const safeName = emp.name || 'Unknown';
              const initials = safeName
                .split(' ')
                .map((n) => n?.[0] || '')
                .join('')
                .substring(0, 2)
                .toUpperCase();

              return (
                <button
                  key={emp.id}
                  type="button"
                  role="listitem"
                  className={`app-right-sidebar__item ${expanded ? '' : 'app-right-sidebar__item--compact'}`}
                  onClick={() => setSelectedEmp(emp)}
                  title={safeName}
                  style={{ alignItems: expanded ? 'flex-start' : 'center', padding: expanded ? '14px 16px' : '10px' }}
                >
                  <div className="app-right-sidebar__item-avatar">
                    {emp.avatar && emp.avatar.trim() !== '' ? (
                      <>
                        <img 
                          src={emp.avatar} 
                          alt="" 
                          onError={(e) => { 
                            e.target.style.display = 'none'; 
                            if(e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex'; 
                          }} 
                        />
                        <span style={{ display: 'none' }}>{initials}</span>
                      </>
                    ) : (
                      <span style={{ display: 'flex' }}>{initials}</span>
                    )}
                    <span className="app-right-sidebar__item-dot" style={{ background: statusColor }} />
                  </div>
                  {expanded && (
                    <div className="app-right-sidebar__item-info">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                        <span className="app-right-sidebar__item-name" style={{ fontSize: '13px' }}>{safeName}</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: statusColor, textTransform: 'uppercase' }}>{emp.status}</span>
                      </div>
                      <span className="app-right-sidebar__item-role" style={{ fontSize: '11px', color: 'var(--text-2)', marginBottom: 6, display: 'block' }}>{emp.role}</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '10px', color: 'var(--text-3)' }}>
                        <span><i className="fa-regular fa-clock" style={{ marginRight: 4 }} /> {emp.shift}</span>
                        <span><i className="fa-solid fa-arrow-right-to-bracket" style={{ marginRight: 4 }} /> {emp.attendance}</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {expanded && (
          <div className="app-right-sidebar__count">
            {filteredEmployees.length} / {employees.length}
          </div>
        )}
      </aside>

      {selectedEmp && (
        <div className="modal-backdrop" onClick={handleCloseModal}>
          <div className="modal-box modal-box--sm" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            
            {modalMode === 'view' && (
              <>
                <div className="modal-head">
                  <h2 className="modal-title">Employee Actions</h2>
                  <button type="button" className="modal-close" onClick={handleCloseModal} aria-label="Close">
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
                <div className="modal-body" style={{ textAlign: 'center' }}>
                  <div className="app-right-sidebar__item-avatar" style={{ width: 80, height: 80, margin: '0 auto 12px', fontSize: '24px' }}>
                    <img
                      src={selectedEmp.avatar}
                      alt=""
                      onError={(e) => { 
                        e.target.style.display = 'none'; 
                        if(e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex'; 
                      }}
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <span style={{ display: 'none' }}>
                      {selectedEmp.name.split(' ').map((n) => n?.[0] || '').join('').substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 4px 0', color: 'var(--text-1)' }}>{selectedEmp.name}</h3>
                  <p style={{ color: 'var(--text-2)', fontWeight: 600, marginBottom: 24 }}>{selectedEmp.role}</p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setModalMode('create')}
                    >
                      <i className="fa-solid fa-plus" /> Create New Task
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setModalMode('assign')}
                    >
                      <i className="fa-solid fa-link" /> Assign Existing Task
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        navigate(`/chat?user=${selectedEmp.id}`);
                        handleCloseModal();
                      }}
                    >
                      <i className="fa-brands fa-rocketchat" /> Direct Message
                    </button>
                  </div>
                </div>
              </>
            )}

            {modalMode === 'create' && (
              <>
                <div className="modal-head">
                  <h2 className="modal-title">Create Task for {selectedEmp.name.split(' ')[0]}</h2>
                  <button type="button" className="modal-close" onClick={handleCloseModal}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
                <div className="modal-body">
                  <label className="form-label">Task Title</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. Update user documentation"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setModalMode('view')}>Back</button>
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleCreateTask}>Create Task</button>
                  </div>
                </div>
              </>
            )}

            {modalMode === 'assign' && (
              <>
                <div className="modal-head">
                  <h2 className="modal-title">Assign to Task</h2>
                  <button type="button" className="modal-close" onClick={handleCloseModal}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
                <div className="modal-body">
                  <label className="form-label">Select Task</label>
                  <select 
                    className="form-control" 
                    value={selectedTaskId} 
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                  >
                    <option value="">-- Choose a Task --</option>
                    {tasks.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.title} {t.assignees.includes(selectedEmp.id) ? '(Already assigned)' : ''}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setModalMode('view')}>Back</button>
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleAssignExistingTask} disabled={!selectedTaskId}>Assign Task</button>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      )}
    </>
  );
}
