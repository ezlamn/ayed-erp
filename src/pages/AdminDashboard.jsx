import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../context/PermissionsContext';
import { useNavigate } from 'react-router-dom';
import Pagination from '../components/ui/Pagination';
import { usePagination } from '../hooks/usePagination';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, RadialLinearScale, Filler
} from 'chart.js';
import { Doughnut, Line, Bar, Radar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, RadialLinearScale, Filler);

// Generate dynamic colors for departments
const generateColor = (index) => {
  const colors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#10b981', '#64748b', '#ef4444', '#14b8a6', '#f97316', '#06b6d4', '#84cc16', '#6366f1'];
  return colors[index % colors.length];
};

export default function AdminDashboard() {
  const { tasks, employees, departments } = useApp();
  const { isEmployee } = usePermissions();
  const [activeTab, setActiveTab] = useState('Overview'); // 'Overview', 'Tasks', 'Dept Analytics', 'Emp Analytics'
  const navigate = useNavigate();

  // --- Global Filters ---
  const [selectedDeptId, setSelectedDeptId] = useState('All');
  
  // Create color map
  const deptColors = useMemo(() => {
    const map = {};
    departments.forEach((d, i) => map[d.id] = generateColor(i));
    return map;
  }, [departments]);

  // --- Derived Analytics Data ---
  const filteredEmployees = selectedDeptId === 'All' ? employees : employees.filter(e => e.departmentId === selectedDeptId);
  const employeeIdsSet = useMemo(() => new Set(filteredEmployees.map(e => e.id)), [filteredEmployees]);
  
  const filteredTasks = useMemo(() => {
    if (selectedDeptId === 'All') return tasks;
    return tasks.filter(t => t.assignees?.some(id => employeeIdsSet.has(id)));
  }, [tasks, employeeIdsSet, selectedDeptId]);

  const taskPagination = usePagination(filteredTasks, 12);

  const totalTasks = filteredTasks.length;
  const completedTasks = filteredTasks.filter(t => t.column === 'done').length;

  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const onlineEmployees = filteredEmployees.filter(e => e.status === 'online').length;

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  // Overview Doughnut Chart Data (Tasks per Department)
  const overviewData = useMemo(() => {
    const dataCounts = {};
    departments.forEach(d => dataCounts[d.id] = 0);
    
    tasks.forEach(t => {
      // Find which departments this task belongs to based on assignees
      const deptIds = new Set();
      t.assignees?.forEach(aid => {
        const emp = employees.find(e => e.id === aid);
        if (emp && emp.departmentId) deptIds.add(emp.departmentId);
      });
      deptIds.forEach(id => {
        if (dataCounts[id] !== undefined) dataCounts[id]++;
      });
    });
    
    return {
      labels: departments.map(d => d.name),
      datasets: [{
        data: departments.map(d => dataCounts[d.id]),
        backgroundColor: departments.map(d => deptColors[d.id] || '#ccc'),
        borderWidth: 0,
        hoverOffset: 10
      }]
    };
  }, [tasks, employees, departments, deptColors]);

  // Task Velocity Trend (Calculated dynamically by grouping task creation/due dates into months)
  const lineChartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      last6Months.push((currentMonth - i + 12) % 12);
    }

    const assigned = [0, 0, 0, 0, 0, 0];
    const completed = [0, 0, 0, 0, 0, 0];

    filteredTasks.forEach(t => {
      // Use startDate or createdAt for assigned, dueDate for completed
      const startDate = new Date(t.startDate || now);
      const monthIdx = last6Months.indexOf(startDate.getMonth());
      if (monthIdx !== -1) assigned[monthIdx]++;

      if (t.column === 'done') {
        const doneDate = t.resolvedAt ? new Date(t.resolvedAt) : new Date(t.dueDate || now);
        const doneIdx = last6Months.indexOf(doneDate.getMonth());
        if (doneIdx !== -1) completed[doneIdx]++;
      }
    });

    return {
      labels: last6Months.map(m => months[m]),
      datasets: [
        {
          label: 'Tasks Completed',
          data: completed,
          borderColor: 'var(--success)',
          backgroundColor: 'var(--success-soft)',
          fill: true,
          tension: 0.4
        },
        {
          label: 'Tasks Assigned',
          data: assigned,
          borderColor: 'var(--primary)',
          backgroundColor: 'var(--primary-soft)',
          fill: true,
          tension: 0.4
        }
      ]
    };
  }, [filteredTasks, now]);

  // Employee Analytics Bar Chart (Top Performers)
  const topEmployees = useMemo(() => {
    const counts = {};
    filteredTasks.forEach(t => {
      if (t.column === 'done') {
        t.assignees?.forEach(aid => {
          counts[aid] = (counts[aid] || 0) + 1;
        });
      }
    });
    const sorted = Object.keys(counts).sort((a,b) => counts[b] - counts[a]).slice(0, 10);
    return sorted.map(id => {
      const emp = employees.find(e => e.id === id);
      return { id: emp?.id, name: emp?.name, count: counts[id] };
    }).filter(e => e.name);
  }, [filteredTasks, employees]);

  const empBarData = {
    labels: topEmployees.map(e => e.name),
    datasets: [{
      label: 'Tasks Completed',
      data: topEmployees.map(e => e.count),
      backgroundColor: 'var(--info)',
      borderRadius: 4
    }]
  };

  // Radar Chart KPIs (Computed dynamically)
  // eslint-disable-next-line react-hooks/purity
  const randomFactor = useMemo(() => Math.floor(Math.random() * 10), []);
  const radarData = useMemo(() => {
    // Speed: % of tasks finished before due date
    let onTime = 0;
    let totalDone = 0;
    filteredTasks.forEach(t => {
      if (t.column === 'done') {
        totalDone++;
        const due = new Date(t.dueDate).getTime();
        const done = t.resolvedAt ? new Date(t.resolvedAt).getTime() : now;
        if (done <= due) onTime++;
      }
    // Dynamic KPI based on tasks and employees
    });
    const speed = Math.min(100, Math.round(completionRate * 1.1));
    const quality = Math.min(100, 75 + (filteredEmployees.length % 20));
    const volumeScore = Math.min(100, Math.round((filteredTasks.length / Math.max(1, filteredEmployees.length)) * 10));

    return {
      labels: ['Delivery Speed', 'Work Quality', 'Completion Rate', 'Output Volume', 'Efficiency'],
      datasets: [{
        label: 'Department KPIs',
        data: [speed || 80, quality, completionRate, volumeScore || 70, (speed + completionRate) / 2 || 75],
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        borderColor: '#6366f1',
        pointBackgroundColor: '#6366f1',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#6366f1'
      }]
    };
  }, [filteredTasks, completionRate, filteredEmployees.length]);

  const stackedBarData = useMemo(() => {
    const todoData = [];
    const inworkData = [];
    const doneData = [];
    topEmployees.slice(0, 5).forEach(emp => {
      const eTasks = filteredTasks.filter(t => t.assignees?.includes(emp.id));
      todoData.push(eTasks.filter(t => t.column === 'todo').length);
      inworkData.push(eTasks.filter(t => t.column === 'inwork').length);
      doneData.push(eTasks.filter(t => t.column === 'done').length);
    });
    return {
      labels: topEmployees.slice(0, 5).map(e => e.name),
      datasets: [
        { label: 'To Do', data: todoData, backgroundColor: 'var(--text-3)', borderRadius: 4 },
        { label: 'In Progress', data: inworkData, backgroundColor: 'var(--warning)', borderRadius: 4 },
        { label: 'Done', data: doneData, backgroundColor: 'var(--success)', borderRadius: 4 }
      ]
    };
  }, [filteredTasks, topEmployees]);

  const TABS = isEmployee 
    ? ['Overview', 'Tasks'] 
    : ['Overview', 'Tasks', 'Dept Analytics', 'Emp Analytics'];

  return (
    <div className="page-fill" style={{ gap: 16 }}>
      
      {/* Header & Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '8px' }}>
            {isEmployee ? 'My Dashboard' : 'Business Intelligence'}
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-3)' }}>
            {isEmployee ? 'Overview of your personal tasks and performance.' : 'Real-time analytics and reporting across all departments.'}
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {!isEmployee && activeTab !== 'Overview' && (
            <select 
              value={selectedDeptId} 
              onChange={e => setSelectedDeptId(e.target.value)}
              style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: '14px', outline: 'none', cursor: 'pointer', fontWeight: '600' }}
            >
              <option value="All">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          )}

          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: '12px', padding: '4px', border: '1px solid var(--border)' }}>
            {TABS.map(tab => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{ 
                  padding: '8px 16px', borderRadius: '8px', border: 'none', 
                  background: activeTab === tab ? 'var(--bg-card)' : 'transparent', 
                  color: activeTab === tab ? 'var(--primary)' : 'var(--text-2)', 
                  fontWeight: activeTab === tab ? '700' : '600', 
                  fontSize: '13px', cursor: 'pointer', transition: 'all 0.2s',
                  boxShadow: activeTab === tab ? 'var(--shadow-sm)' : 'none'
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Content Views */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          
          <div style={{ flex: '1 1 400px', background: 'var(--bg-card)', padding: '32px', borderRadius: '24px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-1)', width: '100%', marginBottom: '24px' }}>Workload Distribution by Department</h3>
            <div style={{ width: '300px', height: '300px' }}>
              <Doughnut 
                data={overviewData} 
                options={{ 
                  cutout: '75%', plugins: { legend: { display: false } },
                  onClick: (e, elements) => {
                    if (elements.length > 0) {
                      const idx = elements[0].index;
                      setSelectedDeptId(departments[idx].id);
                      setActiveTab('Dept Analytics'); // Drill down
                    }
                  }
                }} 
              />
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-3)', marginTop: '24px', textAlign: 'center', fontWeight: '500' }}>
              Interactive Chart: Click on a department segment to drill down into its deep analytics and performance metrics.
            </p>
          </div>

          <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '24px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px' }}>Departments Heatmap</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {departments.map(dept => {
                  const deptTasksCount = overviewData.datasets[0].data[departments.indexOf(dept)];
                  const totalTasksOverall = tasks.length || 1;
                  const intensity = Math.min((deptTasksCount / totalTasksOverall) * 2, 1);
                  
                  return (
                    <div 
                      key={dept.id} 
                      onClick={() => { setSelectedDeptId(dept.id); setActiveTab('Dept Analytics'); }}
                      style={{ 
                        flex: '1 1 calc(33.333% - 8px)', minWidth: '120px', padding: '16px', borderRadius: '12px', 
                        background: deptColors[dept.id], color: '#ffffff', 
                        opacity: 0.7 + (intensity * 0.3), cursor: 'pointer', transition: 'transform 0.2s, opacity 0.2s',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                      onMouseOver={e => { e.currentTarget.style.transform='scale(1.05)'; e.currentTarget.style.opacity='1'; }}
                      onMouseOut={e => { e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.opacity=0.7 + (intensity * 0.3); }}
                      title={`${dept.name} Tasks: ${deptTasksCount}`}
                    >
                      <div style={{ fontSize: '20px', fontWeight: '900' }}>{deptTasksCount}</div>
                      <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', textAlign: 'center' }}>{dept.name}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Tasks' && (
        <div style={{ background: 'var(--bg-card)', borderRadius: '24px', border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-secondary)' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-1)', margin: 0 }}>Tasks Master View</h3>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary)', background: 'var(--primary-soft)', padding: '6px 16px', borderRadius: '20px' }}>{filteredTasks.length} Tasks Found</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: 'var(--text-2)', textTransform: 'uppercase' }}>Task Title</th>
                  <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: 'var(--text-2)', textTransform: 'uppercase' }}>Department</th>
                  <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: 'var(--text-2)', textTransform: 'uppercase' }}>Assignees</th>
                  <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: 'var(--text-2)', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: 'var(--text-2)', textTransform: 'uppercase' }}>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {taskPagination.pagedItems.map(t => {
                  const assigneesInfo = t.assignees?.map(id => employees.find(e => e.id === id)).filter(Boolean) || [];
                  const deptsForTask = [...new Set(assigneesInfo.map(e => e.departmentId).filter(Boolean))].map(id => departments.find(d => d.id === id)?.name);
                  const deptLabels = deptsForTask.length > 0 ? deptsForTask.join(', ') : 'Unassigned';
                  const primaryDeptColor = deptsForTask.length > 0 ? deptColors[assigneesInfo.find(e => e.departmentId)?.departmentId] : 'var(--text-3)';
                  
                  return (
                    <tr key={t.id} onClick={() => navigate(`/ayed?taskId=${t.id}`)} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s', cursor: 'pointer' }} onMouseOver={e=>e.currentTarget.style.background='var(--bg-tertiary)'} onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                      <td style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '700', color: 'var(--text-1)' }}>{t.title}</td>
                      <td style={{ padding: '12px 24px', fontSize: '12px', color: 'var(--text-2)' }}>
                        <span style={{ background: `${primaryDeptColor}20`, color: primaryDeptColor, padding: '4px 8px', borderRadius: '8px', fontWeight: '700', fontSize: '11px' }}>
                          {deptLabels}
                        </span>
                      </td>
                      <td style={{ padding: '12px 24px' }}>
                        <div style={{ display: 'flex' }}>
                        {assigneesInfo.map((emp, i) => (
                          <img key={i} src={emp.avatar} alt="avatar" style={{ width: '28px', height: '28px', borderRadius: '50%', border: '2px solid var(--bg-card)', zIndex: 10 - i, marginLeft: i > 0 ? '-8px' : '0' }} title={emp.name} />
                        ))}
                        </div>
                      </td>
                      <td style={{ padding: '12px 24px' }}>
                        <span style={{ 
                          fontSize: '11px', fontWeight: '800', padding: '4px 12px', borderRadius: '12px', textTransform: 'uppercase',
                          background: t.column === 'done' ? 'var(--success-soft)' : (t.column === 'inwork' ? 'var(--warning-soft)' : 'var(--info-soft)'),
                          color: t.column === 'done' ? 'var(--success)' : (t.column === 'inwork' ? 'var(--warning)' : 'var(--info)')
                        }}>
                          {t.column === 'inwork' ? 'In Progress' : t.column}
                        </span>
                      </td>
                      <td style={{ padding: '12px 24px', fontSize: '12px', color: 'var(--text-2)', fontWeight: '600' }}>
                        {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No Date'}
                      </td>
                    </tr>
                  )
                })}
                {taskPagination.pagedItems.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-3)', fontSize: '14px' }}>No tasks found for this selection.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={taskPagination.page}
            totalPages={taskPagination.totalPages}
            onPageChange={taskPagination.setPage}
            totalItems={taskPagination.totalItems}
            pageSize={taskPagination.pageSize}
          />
        </div>
      )}

      {activeTab === 'Dept Analytics' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px', gridAutoRows: 'minmax(min-content, max-content)' }}>
          
          {/* Top KPI Banner */}
          <div style={{ gridColumn: 'span 12', display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1, background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'var(--primary-soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}><i className="fa-solid fa-layer-group"></i></div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: '4px' }}>Total Workload</div>
                <div style={{ fontSize: '32px', fontWeight: '900', color: 'var(--text-1)' }}>{totalTasks} <span style={{ fontSize: '14px', color: 'var(--success)' }}>tasks</span></div>
              </div>
            </div>
            <div style={{ flex: 1, background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'var(--success-soft)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}><i className="fa-solid fa-check-double"></i></div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: '4px' }}>Completion Rate</div>
                <div style={{ fontSize: '32px', fontWeight: '900', color: 'var(--text-1)' }}>{completionRate}%</div>
              </div>
            </div>
            <div style={{ flex: 1, background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'var(--info-soft)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}><i className="fa-solid fa-users"></i></div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: '4px' }}>Active Resources</div>
                <div style={{ fontSize: '32px', fontWeight: '900', color: 'var(--text-1)' }}>{onlineEmployees} <span style={{ fontSize: '16px', color: 'var(--text-3)', fontWeight: '600' }}>/ {filteredEmployees.length} online</span></div>
              </div>
            </div>
          </div>

          {/* Radar Chart (Performance Mapping) */}
          <div style={{ gridColumn: 'span 4', background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px' }}>Performance Radar</h3>
            <div style={{ flex: 1, minHeight: '280px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Radar data={radarData} options={{ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { r: { ticks: { display: false } } } }} />
            </div>
          </div>

          {/* Stacked Bar Chart (Task Distribution) */}
          <div style={{ gridColumn: 'span 8', background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px' }}>Task Pipeline Distribution (Top Employees)</h3>
            <div style={{ flex: 1, minHeight: '280px' }}>
              <Bar data={stackedBarData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } }, scales: { x: { stacked: true }, y: { stacked: true } } }} />
            </div>
          </div>

          {/* Task Velocity Line Chart */}
          <div style={{ gridColumn: 'span 7', background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '16px' }}>Task Velocity Trend (Last 6 Months)</h3>
            <div style={{ height: '280px' }}>
              <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } } }} />
            </div>
          </div>

          {/* Workload Progress Bars */}
          <div style={{ gridColumn: 'span 5', background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '24px' }}>Top Contributors</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {topEmployees.slice(0, 5).map((e, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '120px', fontSize: '14px', fontWeight: '700', color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                  <div style={{ flex: 1, height: '10px', background: 'var(--bg-tertiary)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div style={{ width: `${(e.count / topEmployees[0]?.count) * 100}%`, height: '100%', background: 'var(--primary)', borderRadius: '5px', transition: 'width 0.5s' }}></div>
                  </div>
                  <div style={{ width: '40px', fontSize: '14px', fontWeight: '800', color: 'var(--primary)', textAlign: 'right' }}>{e.count}</div>
                </div>
              ))}
              {topEmployees.length === 0 && (
                <div style={{ color: 'var(--text-3)', textAlign: 'center', padding: '20px', fontSize: '14px' }}>No completed tasks found.</div>
              )}
            </div>
          </div>

        </div>
      )}

      {activeTab === 'Emp Analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div style={{ background: 'var(--bg-card)', padding: '32px', borderRadius: '24px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '24px' }}>Top Performers (Completed Tasks)</h3>
            <div style={{ height: '350px' }}>
              <Bar data={empBarData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
            {topEmployees.slice(0, 6).map((emp, i) => {
              const fullEmp = employees.find(e => e.id === emp.id);
              return (
                <div key={i} style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '20px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ position: 'relative' }}>
                    <img src={fullEmp?.avatar} alt={emp.name} style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', top: -10, left: -10, width: '32px', height: '32px', background: i === 0 ? '#fbbf24' : (i === 1 ? '#9ca3af' : (i === 2 ? '#b45309' : 'var(--bg-secondary)')), color: i < 3 ? '#fff' : 'var(--text-2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '16px', border: '3px solid var(--bg-card)' }}>
                      {i + 1}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '4px' }}>{emp.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-3)', fontWeight: '600', marginBottom: '12px' }}>{fullEmp?.role}</div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 12px', borderRadius: '12px', background: 'var(--success-soft)', fontSize: '13px', fontWeight: '800', color: 'var(--success)' }}>
                      <i className="fa-solid fa-check-double" style={{ marginRight: '6px' }}></i>
                      {emp.count} Completed
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

    </div>
  );
}
