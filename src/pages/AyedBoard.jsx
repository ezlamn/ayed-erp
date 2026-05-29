import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';

const COLUMNS = [
  { id: 'todo', title: 'TO DO', color: 'var(--primary)' },
  { id: 'inwork', title: 'IN WORK', color: 'var(--info)' },
  { id: 'done', title: 'DONE', color: 'var(--success)' },
];

export default function AyedBoard() {
  const { tasks, updateTask, employees, addTask, showToast, currentUser } = useApp();
  const [selectedTask, setSelectedTask] = useState(null);
  const [newTodoText, setNewTodoText] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const taskFileInputRef = useRef(null);
  const [isAssigneeOpen, setIsAssigneeOpen] = useState(false);
  
  const [searchParams, setSearchParams] = useSearchParams();
  const taskIdParam = searchParams.get('taskId');

  useEffect(() => {
    if (taskIdParam && tasks.length > 0) {
      const t = tasks.find(x => x.id === taskIdParam);
      if (t) setSelectedTask(t);
    }
  }, [taskIdParam, tasks]);

  const closeTaskModal = () => {
    setSelectedTask(null);
    if (taskIdParam) setSearchParams({});
  };
  
  // Create Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createColId, setCreateColId] = useState('todo');
  const [newTaskForm, setNewTaskForm] = useState({
    title: '',
    description: '',
    space: 'Project Alpha',
    priority: 'Medium',
    assignees: [],
    attachments: []
  });
  
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleOpenCreateModal = (colId) => {
    setCreateColId(colId);
    setIsCreateModalOpen(true);
    setNewTaskForm({
      title: '',
      description: '',
      space: 'Project Alpha',
      priority: 'Medium',
      assignees: [],
      attachments: []
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      setNewTaskForm(prev => ({ ...prev, attachments: [...prev.attachments, ...files.map(f => ({ name: f.name, size: f.size }))] }));
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setNewTaskForm(prev => ({ ...prev, attachments: [...prev.attachments, ...files.map(f => ({ name: f.name, size: f.size }))] }));
    }
  };

  const handleSubmitTask = () => {
    if (!newTaskForm.title.trim()) return;
    
    addTask({
      title: newTaskForm.title.trim(),
      description: newTaskForm.description.trim(),
      space: newTaskForm.space,
      priority: newTaskForm.priority,
      assignees: newTaskForm.assignees,
      column: createColId,
      subtasks: [],
      attachments: newTaskForm.attachments,
      comments: []
    });
    
    showToast('Task Created Successfully!');
    setIsCreateModalOpen(false);
  };

  const getAvatars = (assigneeIds) => {
    if (!assigneeIds || assigneeIds.length === 0) return [];
    return assigneeIds.map(id => employees.find(e => e.id === id)?.avatar).filter(Boolean);
  };

  const onDragEnd = (result) => {
    const { draggableId, destination } = result;
    if (!destination) return;

    const newColumn = destination.droppableId;
    updateTask(draggableId, { column: newColumn });
  };

  const handleSubtaskToggle = (taskId, subtaskId) => {
    const task = tasks.find(t => t.id === taskId);
    const updatedSubtasks = task.subtasks.map(st => st.id === subtaskId ? { ...st, isDone: !st.isDone } : st);
    
    const updatedTask = { subtasks: updatedSubtasks };
    // Auto-transition to 'inwork' if currently 'todo'
    if (task.column === 'todo') updatedTask.column = 'inwork';
    
    updateTask(taskId, updatedTask);
    if (selectedTask?.id === taskId) {
      setSelectedTask(prev => ({...prev, subtasks: updatedSubtasks, column: updatedTask.column || prev.column}));
    }
  };

  const handleAddTodo = () => {
    if (!newTodoText.trim() || !selectedTask) return;
    const newTask = { id: `st${Date.now()}`, text: newTodoText, isDone: false };
    const updatedSubtasks = [...(selectedTask.subtasks || []), newTask];
    updateTask(selectedTask.id, { subtasks: updatedSubtasks });
    setSelectedTask(prev => ({...prev, subtasks: updatedSubtasks}));
    setNewTodoText('');
  };

  const toggleAssignee = (empId) => {
    if (!selectedTask) return;
    let newAssignees = [...(selectedTask.assignees || [])];
    if (newAssignees.includes(empId)) {
      newAssignees = newAssignees.filter(id => id !== empId);
    } else {
      newAssignees.push(empId);
    }
    updateTask(selectedTask.id, { assignees: newAssignees });
    setSelectedTask(prev => ({...prev, assignees: newAssignees}));
  };

  const handleAddComment = () => {
    if (!newCommentText.trim() || !selectedTask) return;
    const newComment = { id: `c${Date.now()}`, senderId: currentUser?.id, text: newCommentText, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) };
    const updatedComments = [...(selectedTask.comments || []), newComment];
    
    const updatedTask = { comments: updatedComments };
    if (selectedTask.column === 'todo') updatedTask.column = 'inwork'; // Auto inwork
    
    updateTask(selectedTask.id, updatedTask);
    setSelectedTask(prev => ({...prev, comments: updatedComments, column: updatedTask.column || prev.column}));
    setNewCommentText('');
  };

  const handleTaskFileUpload = async (e) => {
    if (!e.target.files || e.target.files.length === 0 || !selectedTask) return;
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);
    setIsUploading(true);
    
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('erp_token')}` },
        body: formData
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      
      const newAttachment = { name: data.name, url: data.url, size: data.size };
      const updatedAttachments = [...(selectedTask.attachments || []), newAttachment];
      
      const updatedTask = { attachments: updatedAttachments };
      if (selectedTask.column === 'todo') updatedTask.column = 'inwork'; // Auto inwork
      
      updateTask(selectedTask.id, updatedTask);
      setSelectedTask(prev => ({...prev, attachments: updatedAttachments, column: updatedTask.column || prev.column}));
      showToast('File uploaded successfully!');
    } catch (err) {
      console.error(err);
      showToast('Error uploading file');
    } finally {
      setIsUploading(false);
      if (taskFileInputRef.current) taskFileInputRef.current.value = '';
    }
  };

  const allTodosDone = selectedTask?.subtasks?.length > 0 && selectedTask.subtasks.every(st => st.isDone);

  return (
    <div className="page-fill" style={{ position: 'relative', height: 'calc(100vh - 160px)', overflow: 'hidden' }}>
    <div style={{ display: 'flex', gap: '24px', overflowX: 'auto', flex: 1, minHeight: 0, paddingBottom: 8, height: '100%' }}>
      <DragDropContext onDragEnd={onDragEnd}>
        {COLUMNS.map(col => {
          const colTasks = tasks.filter(t => t.column === col.id);

          return (
            <motion.div 
              key={col.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: COLUMNS.indexOf(col) * 0.1 }}
              style={{ minWidth: '280px', width: '280px', display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '100%', flexShrink: 0 }}
            >
              
              <div style={{ 
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                padding: '12px 16px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border)',
                borderTop: `4px solid ${col.color}`, marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{col.title}</span>
                  <span style={{ background: 'var(--bg-tertiary)', color: 'var(--text-2)', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>{colTasks.length}</span>
                </div>
                <i className="fa-solid fa-plus" onClick={() => handleOpenCreateModal(col.id)} style={{ cursor: 'pointer', color: 'var(--text-3)' }}></i>
              </div>

              <Droppable droppableId={col.id}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '150px', paddingRight: '4px', paddingBottom: '16px' }}
                    className="ayed-col-scroll"
                  >
                    {colTasks.map((task, index) => {
                      const avatars = getAvatars(task.assignees);
                      const doneSubtasks = task.subtasks?.filter(s=>s.isDone).length || 0;
                      const totalSubtasks = task.subtasks?.length || 0;
                      const progress = totalSubtasks > 0 ? (doneSubtasks / totalSubtasks) * 100 : 0;
                      
                      return (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              onClick={() => setSelectedTask(task)}
                              style={{
                                background: 'var(--bg-card)',
                                borderRadius: '12px',
                                boxShadow: snapshot.isDragging ? '0 12px 24px rgba(0,0,0,0.1)' : '0 2px 4px rgba(0,0,0,0.02)',
                                border: selectedTask?.id === task.id ? '2px solid var(--info)' : '1px solid var(--border)',
                                overflow: 'hidden',
                                flexShrink: 0,
                                ...provided.draggableProps.style
                              }}
                            >
                              {task.image && (
                                <img src={task.image} alt={task.title} style={{ width: '100%', height: '120px', objectFit: 'cover' }} />
                              )}
                              
                              <div style={{ padding: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                  <span style={{ fontSize: '10px', color: 'var(--text-2)', fontWeight: '700', background: 'var(--bg-primary)', padding: '3px 6px', borderRadius: '4px' }}>{task.space}</span>
                                  <div style={{ display: 'flex' }}>
                                    {avatars.map((av, i) => <img key={i} src={av} style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid var(--bg-card)', marginLeft: i > 0 ? '-8px' : 0 }} alt="user" />)}
                                  </div>
                                </div>
                                
                                <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '12px', lineHeight: '1.4' }}>{task.title}</h4>
                                
                                {totalSubtasks > 0 && (
                                  <div style={{ marginBottom: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '700', color: 'var(--text-2)', marginBottom: '4px' }}>
                                      <span>Progress</span>
                                      <span>{Math.round(progress)}%</span>
                                    </div>
                                    <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
                                      <div style={{ width: `${progress}%`, height: '100%', background: progress === 100 ? 'var(--success)' : 'var(--info)', transition: 'width 0.3s' }}></div>
                                    </div>
                                  </div>
                                )}

                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-3)', fontSize: '11px', fontWeight: '600', borderTop: '1px solid var(--bg-tertiary)', paddingTop: '12px' }}>
                                  {totalSubtasks > 0 && <span><i className="fa-solid fa-list-check" style={{marginRight: '4px', color: progress === 100 ? 'var(--success)' : 'var(--text-3)'}}></i>{doneSubtasks}/{totalSubtasks}</span>}
                                  {task.attachments?.length > 0 && <span><i className="fa-solid fa-paperclip" style={{marginRight: '4px'}}></i>{task.attachments.length}</span>}
                                  {task.time && <span style={{ color: task.timeColor || 'var(--text-3)', marginLeft: 'auto' }}><i className="fa-regular fa-clock" style={{marginRight: '4px'}}></i>{task.time}</span>}
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                    
                    <div onClick={() => handleOpenCreateModal(col.id)} style={{ background: 'transparent', border: '2px dashed var(--border)', borderRadius: '16px', color: 'var(--text-3)', fontSize: '13px', fontWeight: '700', cursor: 'pointer', padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <i className="fa-solid fa-plus"></i> Add New Task
                    </div>
                  </div>
                )}
              </Droppable>
            </motion.div>
          );
        })}
      </DragDropContext>

      {/* Task Details Popup */}
      {selectedTask && (
        <div style={{ 
          position: 'absolute', right: '0px', top: '0px', background: 'var(--bg-card)', width: '100%', maxWidth: '400px', height: '100%',
          borderRadius: '24px', boxShadow: '-10px 0 40px rgba(0,0,0,0.1)', border: '1px solid var(--border)',
          padding: '32px', zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--info)', background: '#eff6ff', padding: '6px 12px', borderRadius: '16px' }}>{selectedTask.space}</span>
            <div style={{ display: 'flex', gap: '16px' }}>
              <i className="fa-solid fa-ellipsis" style={{ color: 'var(--text-3)', cursor: 'pointer', fontSize: '18px' }}></i>
              <i className="fa-solid fa-xmark" style={{ color: 'var(--text-3)', cursor: 'pointer', fontSize: '18px' }} onClick={closeTaskModal}></i>
            </div>
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '24px', lineHeight: '1.3' }}>{selectedTask.title}</h2>

          {/* Assignees / Mentions */}
          <div style={{ marginBottom: '32px', position: 'relative' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-2)', marginBottom: '12px', textTransform: 'uppercase' }}>Assignees</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {selectedTask.assignees?.map(id => {
                const emp = employees.find(e => e.id === id);
                return emp ? (
                  <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-primary)', border: '1px solid var(--border)', padding: '4px 12px 4px 4px', borderRadius: '24px' }}>
                    <img src={emp.avatar} style={{ width: '24px', height: '24px', borderRadius: '50%' }} alt="av"/>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-1)' }}>{emp.name.split(' ')[0]}</span>
                    <i className="fa-solid fa-xmark" style={{ color: 'var(--text-3)', cursor: 'pointer', marginLeft: '4px' }} onClick={() => toggleAssignee(emp.id)}></i>
                  </div>
                ) : null;
              })}
              
              <button onClick={() => setIsAssigneeOpen(!isAssigneeOpen)} style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#eff6ff', border: '1px dashed var(--info)', color: 'var(--info)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-plus"></i>
              </button>
            </div>

            {/* Mention Dropdown */}
            {isAssigneeOpen && (
              <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: '8px', width: '240px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 60, padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                {employees.map(emp => {
                  const isAssigned = selectedTask.assignees?.includes(emp.id);
                  return (
                    <div key={emp.id} onClick={() => toggleAssignee(emp.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px', borderRadius: '8px', background: isAssigned ? 'var(--bg-primary)' : 'transparent', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src={emp.avatar} style={{ width: '24px', height: '24px', borderRadius: '50%' }} alt="av"/>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-1)' }}>{emp.name}</span>
                      </div>
                      {isAssigned && <i className="fa-solid fa-check" style={{ color: 'var(--info)' }}></i>}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div style={{ marginBottom: '32px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-2)', marginBottom: '16px', textTransform: 'uppercase' }}>To-Do List ({selectedTask.subtasks?.filter(s=>s.isDone).length || 0}/{selectedTask.subtasks?.length || 0})</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {selectedTask.subtasks?.map(st => (
                <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', background: 'var(--bg-primary)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '6px', border: `2px solid ${st.isDone ? 'var(--success)' : 'var(--border)'}`, background: st.isDone ? 'var(--success)' : 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {st.isDone && <i className="fa-solid fa-check" style={{ color: '#ffffff', fontSize: '12px' }}></i>}
                  </div>
                  <input type="checkbox" checked={st.isDone} onChange={() => handleSubtaskToggle(selectedTask.id, st.id)} style={{ display: 'none' }} />
                  <span style={{ fontSize: '14px', color: st.isDone ? 'var(--text-3)' : 'var(--text-1)', textDecoration: st.isDone ? 'line-through' : 'none', fontWeight: '600' }}>{st.text}</span>
                </label>
              ))}
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                <input 
                  type="text" 
                  placeholder="Add new to-do item..." 
                  value={newTodoText}
                  onChange={e => setNewTodoText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddTodo()}
                  style={{ flex: 1, padding: '10px 16px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none', fontSize: '13px', background: 'var(--bg-primary)' }}
                />
                <button onClick={handleAddTodo} style={{ background: 'var(--info)', color: '#ffffff', border: 'none', width: '38px', height: '38px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <i className="fa-solid fa-plus"></i>
                </button>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 'auto' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-2)', marginBottom: '16px', textTransform: 'uppercase' }}>Recent Comments</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '16px' }}>
              {selectedTask.comments?.map(c => {
                const sender = employees.find(e => e.id === c.senderId);
                return (
                  <div key={c.id} style={{ display: 'flex', gap: '12px' }}>
                    <img src={sender?.avatar} style={{ width: '32px', height: '32px', borderRadius: '50%' }} alt="avatar" />
                    <div style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: '0 12px 12px 12px', border: '1px solid var(--border)', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-1)' }}>{sender?.name}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-3)', fontWeight: '600' }}>{c.time}</span>
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--text-2)', margin: 0, lineHeight: '1.5' }}>{c.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-primary)', borderRadius: '24px', padding: '8px 16px', border: '1px solid var(--border)' }}>
              <input 
                type="text" 
                placeholder="Write a comment..." 
                value={newCommentText}
                onChange={e => setNewCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: '13px' }} 
              />
              <i className="fa-regular fa-paper-plane" onClick={handleAddComment} style={{ color: 'var(--info)', cursor: 'pointer' }}></i>
            </div>
            
            {/* Task Attachments Upload Area */}
            <div style={{ marginTop: '24px' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-2)', marginBottom: '12px', textTransform: 'uppercase' }}>Attachments</h4>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                {selectedTask.attachments?.map((file, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <i className="fa-solid fa-file" style={{ color: 'var(--primary)', fontSize: '20px' }}></i>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    {file.url ? (
                      <a href={file.url} target="_blank" rel="noopener noreferrer" style={{ padding: '6px 12px', background: 'var(--primary-soft)', color: 'var(--primary)', borderRadius: '6px', fontSize: '12px', fontWeight: '700', textDecoration: 'none' }}>
                        <i className="fa-solid fa-download"></i>
                      </a>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>No URL</span>
                    )}
                  </div>
                ))}
              </div>

              <input type="file" ref={taskFileInputRef} style={{ display: 'none' }} onChange={handleTaskFileUpload} />
              <div 
                onClick={() => !isUploading && taskFileInputRef.current?.click()}
                style={{ background: 'var(--bg-primary)', border: '2px dashed var(--border)', borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: isUploading ? 'not-allowed' : 'pointer', color: 'var(--text-3)', transition: 'all 0.2s' }}
              >
                {isUploading ? (
                  <span style={{ fontSize: '13px', fontWeight: '600' }}><i className="fa-solid fa-circle-notch fa-spin"></i> Uploading...</span>
                ) : (
                  <span style={{ fontSize: '13px', fontWeight: '600' }}><i className="fa-solid fa-cloud-arrow-up text-primary"></i> Upload Work File</span>
                )}
              </div>
            </div>

            {/* Auto-Complete Button */}
            {allTodosDone && selectedTask.column !== 'done' && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => {
                  updateTask(selectedTask.id, { column: 'done' });
                  setSelectedTask(prev => ({...prev, column: 'done'}));
                  showToast('Task marked as complete! 🎉');
                }}
                style={{ 
                  marginTop: '24px', width: '100%', padding: '16px', background: 'var(--success)', 
                  color: '#fff', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '800', 
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 4px 14px var(--success-soft)'
                }}
              >
                <i className="fa-solid fa-check-double"></i> Mark Task as Complete
              </motion.button>
            )}
          </div>

        </div>
      )}

      {/* Create Task Modal based on User Screenshot */}
      {isCreateModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', width: '90%', padding: '32px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Create New Task</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-2)', marginBottom: '24px' }}>Submit a new task to your team board.</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Category</label>
                <select 
                  className="form-control" 
                  value={newTaskForm.space}
                  onChange={(e) => setNewTaskForm({...newTaskForm, space: e.target.value})}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none' }}
                >
                  <option value="Project Alpha">Project Alpha</option>
                  <option value="HR">HR</option>
                  <option value="Design">Design</option>
                  <option value="Development">Development</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Priority</label>
                <select 
                  className="form-control" 
                  value={newTaskForm.priority}
                  onChange={(e) => setNewTaskForm({...newTaskForm, priority: e.target.value})}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none' }}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Subject</label>
              <input 
                type="text" 
                placeholder="Brief summary of your request" 
                value={newTaskForm.title}
                onChange={(e) => setNewTaskForm({...newTaskForm, title: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Description</label>
              <textarea 
                placeholder="Provide detailed information about your request..." 
                value={newTaskForm.description}
                onChange={(e) => setNewTaskForm({...newTaskForm, description: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', outline: 'none', height: '120px', resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '32px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)', marginBottom: '8px' }}>Attachments (Optional)</label>
              
              <input 
                type="file" 
                multiple 
                ref={fileInputRef} 
                style={{ display: 'none' }} 
                onChange={handleFileInput} 
              />
              
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{ 
                  border: isDragging ? '2px dashed var(--primary)' : '2px dashed #cbd5e1', 
                  borderRadius: '12px', 
                  padding: '32px', 
                  textAlign: 'center', 
                  cursor: 'pointer', 
                  background: isDragging ? 'var(--primary-soft)' : '#f8fafc',
                  transition: 'all 0.2s'
                }}
              >
                <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '32px', color: isDragging ? 'var(--primary)' : '#64748b', marginBottom: '12px' }}></i>
                <div style={{ fontSize: '14px', color: 'var(--text-1)', marginBottom: '4px' }}>
                  <span style={{ color: '#ea580c', fontWeight: '600' }}>Click to upload</span> or drag and drop
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>PDF, DOC, DOCX, or images up to 10MB</div>
              </div>

              {newTaskForm.attachments.length > 0 && (
                <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {newTaskForm.attachments.map((file, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      <i className="fa-solid fa-file-lines" style={{ color: 'var(--info)', fontSize: '16px' }}></i>
                      <div style={{ flex: 1, fontSize: '13px', fontWeight: '600', color: 'var(--text-1)' }}>{file.name}</div>
                      <i 
                        className="fa-solid fa-xmark" 
                        style={{ color: 'var(--text-3)', cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setNewTaskForm(prev => ({
                            ...prev, 
                            attachments: prev.attachments.filter((_, i) => i !== idx)
                          }));
                        }}
                      ></i>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '16px' }}>
              <button 
                onClick={handleSubmitTask} 
                style={{ padding: '12px 24px', background: '#ea580c', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <i className="fa-regular fa-paper-plane"></i> Submit Task
              </button>
              <button 
                onClick={() => setIsCreateModalOpen(false)} 
                style={{ padding: '12px 24px', background: '#fff', color: 'var(--text-1)', border: '1px solid var(--border)', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
    </div>
  );
}
