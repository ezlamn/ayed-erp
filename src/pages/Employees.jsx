import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Pagination from '../components/ui/Pagination';
import { usePagination } from '../hooks/usePagination';

const PAGE_SIZE = 10;

export default function Employees() {
  const { employees, updateEmployee } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const allDepartments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.role))).sort(),
    [employees]
  );

  const displayEmployees = useMemo(() => {
    let result = employees;
    if (selectedDept !== 'All') result = result.filter((e) => e.role === selectedDept);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) => e.name.toLowerCase().includes(q) || e.username.toLowerCase().includes(q)
      );
    }
    return result;
  }, [employees, selectedDept, searchQuery]);

  const { page, setPage, totalPages, pagedItems, totalItems } = usePagination(displayEmployees, PAGE_SIZE);

  const handleTransfer = (empId, newDept) => {
    updateEmployee(empId, {
      role: newDept,
      departmentId: `dept_${newDept.replace(/\s+/g, '').toLowerCase()}`,
    });
    setSelectedEmployee((prev) => (prev?.id === empId ? { ...prev, role: newDept } : prev));
  };

  return (
    <div className="page-fill">
      <div className="page-toolbar">
        <div>
          <h1 className="page-title">Staff Directory</h1>
          <p className="page-subtitle">{totalItems} employees</p>
        </div>
        <div className="page-toolbar__actions">
          <div className="search-input-wrap">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              type="search"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="select-compact"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
          >
            <option value="All">All Departments</option>
            {allDepartments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="page-split">
        <div className="page-split__main">
          <div className="table-wrap">
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Shift</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pagedItems.map((emp) => (
                  <tr
                    key={emp.id}
                    className={selectedEmployee?.id === emp.id ? 'is-selected' : ''}
                    onClick={() => setSelectedEmployee(emp)}
                  >
                    <td>
                      <div className="table-user">
                        <img src={emp.avatar} alt="" />
                        <div>
                          <span className="table-user__name">{emp.name}</span>
                          <span className="table-user__meta">{emp.username}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge-soft">{emp.role}</span></td>
                    <td>
                      <span className={`status-pill status-pill--${emp.status === 'online' ? 'online' : 'offline'}`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="text-muted">{emp.shift?.split(' - ')[0] || '—'}</td>
                    <td>
                      <button type="button" className="btn-icon" title="View profile" onClick={(e) => { e.stopPropagation(); setSelectedEmployee(emp); }}>
                        <i className="fa-solid fa-chevron-right" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
        </div>

        {selectedEmployee && (
          <aside className="detail-panel">
            <div className="detail-panel__head">
              <h2>{selectedEmployee.name}</h2>
              <button type="button" className="modal-close" onClick={() => setSelectedEmployee(null)} aria-label="Close">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="detail-panel__body">
              <img src={selectedEmployee.avatar} alt="" className="detail-panel__avatar" />
              <p className="detail-panel__role">{selectedEmployee.role}</p>
              <p className="detail-panel__text">{selectedEmployee.jobDescription}</p>
              <label className="form-label">Transfer department</label>
              <select
                className="select-compact"
                value={selectedEmployee.role}
                onChange={(e) => handleTransfer(selectedEmployee.id, e.target.value)}
              >
                {allDepartments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
