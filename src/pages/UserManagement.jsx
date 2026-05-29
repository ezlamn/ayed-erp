import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth }        from '../context/AuthContext';
import { useUI }          from '../context/UIContext';
import { usePermissions } from '../context/PermissionsContext';
import { api, ApiError }  from '../api/client';

const ROLES = [
  { value: 'superadmin', label: 'Super Admin', color: '#f43f5e', icon: 'fa-shield-halved', desc: 'Full system access' },
  { value: 'admin',      label: 'Admin',       color: '#8b5cf6', icon: 'fa-user-shield',  desc: 'All access except role management' },
  { value: 'dept_head',  label: 'Dept Head',   color: '#0ea5e9', icon: 'fa-user-tie',     desc: 'Department-level access' },
  { value: 'employee',   label: 'Employee',    color: '#64748b', icon: 'fa-user',          desc: 'Basic employee access' },
];

function RoleBadge({ role }) {
  const cfg = ROLES.find((r) => r.value === role) || ROLES[3];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      background: `${cfg.color}18`, color: cfg.color,
      fontSize: 11, fontWeight: 700,
    }}>
      <i className={`fa-solid ${cfg.icon}`} style={{ fontSize: 10 }} />
      {cfg.label}
    </span>
  );
}

export default function UserManagement() {
  const { currentUser, departments } = useAuth();
  const { showToast }                = useUI();
  const { isSuperAdmin, isAdmin, ROLE_LABELS } = usePermissions();

  const [users,        setUsers]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [roleFilter,   setRoleFilter]   = useState('all');
  const [deptFilter,   setDeptFilter]   = useState('all');
  const [activingId,   setActivingId]   = useState(null);
  const [editingRole,  setEditingRole]  = useState(null);  // userId being edited
  const [newRole,      setNewRole]      = useState('');
  const [resetModal,   setResetModal]   = useState(null);  // { userId, name }
  const [newPassword,  setNewPassword]  = useState('');
  const [saving,       setSaving]       = useState(false);

  // ── Load users ────────────────────────────────────────────────────────────────
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.fetchUsers();
      setUsers(data);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  // ── Filtered list ──────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return users.filter((u) => {
      const q = search.toLowerCase();
      const matchSearch = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
      const matchRole   = roleFilter === 'all' || u.systemRole === roleFilter;
      const matchDept   = deptFilter === 'all' || u.departmentId === deptFilter;
      return matchSearch && matchRole && matchDept;
    });
  }, [users, search, roleFilter, deptFilter]);

  // ── Stats ─────────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const active   = users.filter((u) => u.isActive).length;
    const inactive = users.filter((u) => !u.isActive).length;
    const bRole    = {};
    ROLES.forEach((r) => { bRole[r.value] = users.filter((u) => u.systemRole === r.value).length; });
    return { total: users.length, active, inactive, bRole };
  }, [users]);

  // ── Role change ────────────────────────────────────────────────────────────────
  const handleRoleChange = async (userId) => {
    if (!newRole) return;
    setSaving(true);
    try {
      await api.updateUserRole(userId, newRole);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, systemRole: newRole } : u));
      showToast('Role updated successfully');
      setEditingRole(null);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update role', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── Toggle active ──────────────────────────────────────────────────────────────
  const handleToggleActive = async (userId, currentActive) => {
    setActivingId(userId);
    try {
      await api.updateUserActive(userId, !currentActive);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isActive: !currentActive } : u));
      showToast(`Account ${currentActive ? 'disabled' : 'enabled'}`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update account status', 'error');
    } finally {
      setActivingId(null);
    }
  };

  // ── Reset password ────────────────────────────────────────────────────────────
  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 8) {
      showToast('Password must be at least 8 characters', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.resetUserPassword(resetModal.userId, newPassword);
      showToast(`Password reset for ${resetModal.name}`);
      setResetModal(null);
      setNewPassword('');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to reset password', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!isSuperAdmin && !isAdmin) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 20px', gap: 16 }}>
        <i className="fa-solid fa-lock" style={{ fontSize: 48, color: 'var(--text-3)' }} />
        <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-1)' }}>Access Denied</h2>
        <p style={{ color: 'var(--text-3)', fontSize: 14 }}>You do not have permission to manage users.</p>
      </div>
    );
  }

  return (
    <div className="page-fill" style={{ gap: 20 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-1)', marginBottom: 6, letterSpacing: '-0.5px' }}>
            <i className="fa-solid fa-users-gear" style={{ marginRight: 10, color: 'var(--primary)' }} />
            User Management
          </h1>
          <p style={{ color: 'var(--text-3)', fontSize: 14 }}>
            Manage user accounts, roles, and access permissions across Ayed Academy ERP.
          </p>
        </div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px',
          background: ROLE_LABELS[currentUser?.systemRole]?.bg || 'var(--primary-soft)',
          color: ROLE_LABELS[currentUser?.systemRole]?.color || 'var(--primary)',
          borderRadius: 20, fontSize: 12, fontWeight: 700,
        }}>
          <i className={`fa-solid ${ROLE_LABELS[currentUser?.systemRole]?.icon || 'fa-shield-halved'}`} />
          {ROLE_LABELS[currentUser?.systemRole]?.label || 'Admin'}
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        {[
          { label: 'Total Users', value: stats.total, icon: 'fa-users', color: 'var(--primary)' },
          { label: 'Active',      value: stats.active, icon: 'fa-circle-check', color: 'var(--success)' },
          { label: 'Disabled',   value: stats.inactive, icon: 'fa-circle-xmark', color: 'var(--danger)' },
          ...ROLES.map((r) => ({ label: r.label, value: stats.bRole[r.value] || 0, icon: r.icon, color: r.color })),
        ].map((s, i) => (
          <div key={i} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '14px 18px',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: `${s.color}18`, color: s.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
            }}>
              <i className={`fa-solid ${s.icon}`} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-1)' }}>{s.value}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', fontSize: 13 }} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 14px 10px 36px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'var(--bg-card)',
              color: 'var(--text-1)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
            }}
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: 13, fontFamily: 'inherit', outline: 'none' }}
        >
          <option value="all">All Roles</option>
          {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: 13, fontFamily: 'inherit', outline: 'none' }}
        >
          <option value="all">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      {/* Users Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 14 }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: 24, marginBottom: 12, display: 'block' }} />
            Loading users...
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  {['User', 'Email', 'Department', 'System Role', 'Status', 'Actions'].map((h) => (
                    <th key={h} style={{ padding: '12px 16px', fontSize: 11, fontWeight: 800, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '.5px', textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isSelf = user.id === `u_${currentUser?.id}` || user.employeeId === currentUser?.id;
                  const isEditing = editingRole === user.id;

                  return (
                    <tr
                      key={user.id}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        opacity: user.isActive ? 1 : 0.55,
                        transition: 'background .15s',
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* User */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {user.avatar ? (
                            <img src={user.avatar} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                          ) : (
                            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                              {(user.name || '?')[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-1)' }}>
                              {user.name || user.username}
                              {isSelf && <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--primary)', fontWeight: 700 }}>YOU</span>}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 500 }}>{user.username}</div>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-2)', fontWeight: 500 }}>{user.email}</td>

                      {/* Department */}
                      <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-2)' }}>
                        {user.departmentName || <span style={{ color: 'var(--text-3)' }}>—</span>}
                      </td>

                      {/* Role */}
                      <td style={{ padding: '12px 16px' }}>
                        {isEditing ? (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <select
                              defaultValue={user.systemRole}
                              onChange={(e) => setNewRole(e.target.value)}
                              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--primary)', background: 'var(--bg-card)', color: 'var(--text-1)', fontSize: 12, outline: 'none' }}
                            >
                              {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                            </select>
                            <button
                              onClick={() => handleRoleChange(user.id)}
                              disabled={saving}
                              style={{ padding: '6px 12px', borderRadius: 8, background: 'var(--primary)', color: '#fff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                            >
                              {saving ? '...' : 'Save'}
                            </button>
                            <button
                              onClick={() => setEditingRole(null)}
                              style={{ padding: '6px 12px', borderRadius: 8, background: 'var(--bg-tertiary)', color: 'var(--text-2)', border: '1px solid var(--border)', fontSize: 12, cursor: 'pointer' }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <RoleBadge role={user.systemRole} />
                            {isSuperAdmin && !isSelf && (
                              <button
                                onClick={() => { setEditingRole(user.id); setNewRole(user.systemRole); }}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 12, padding: 4 }}
                                title="Change role"
                              >
                                <i className="fa-solid fa-pen" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                          background: user.isActive ? 'var(--success-soft)' : 'var(--danger-soft)',
                          color: user.isActive ? 'var(--success)' : 'var(--danger)',
                        }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                          {user.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {/* Toggle Active */}
                          {!isSelf && (
                            <button
                              onClick={() => handleToggleActive(user.id, user.isActive)}
                              disabled={activingId === user.id}
                              title={user.isActive ? 'Disable account' : 'Enable account'}
                              style={{
                                padding: '6px 10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12,
                                background: user.isActive ? 'var(--danger-soft)' : 'var(--success-soft)',
                                color: user.isActive ? 'var(--danger)' : 'var(--success)',
                                fontWeight: 700,
                              }}
                            >
                              {activingId === user.id ? (
                                <i className="fa-solid fa-circle-notch fa-spin" />
                              ) : (
                                <i className={`fa-solid ${user.isActive ? 'fa-ban' : 'fa-circle-check'}`} />
                              )}
                            </button>
                          )}

                          {/* Reset Password */}
                          <button
                            onClick={() => { setResetModal({ userId: user.id, name: user.name }); setNewPassword(''); }}
                            title="Reset password"
                            style={{
                              padding: '6px 10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12,
                              background: 'var(--warning-soft)', color: 'var(--warning)', fontWeight: 700,
                            }}
                          >
                            <i className="fa-solid fa-key" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)', fontSize: 14 }}>
                      No users found matching your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset Password Modal */}
      {resetModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 20,
        }}
          onClick={() => setResetModal(null)}
        >
          <div
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 20,
              padding: 32, width: '100%', maxWidth: 400,
              boxShadow: 'var(--shadow-xl)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Reset Password</h3>
            <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 20 }}>
              Set a new password for <strong>{resetModal.name}</strong>
            </p>
            <input
              type="password"
              placeholder="New password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
              autoFocus
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 12,
                border: '1px solid var(--border)', background: 'var(--bg-primary)',
                color: 'var(--text-1)', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button
                onClick={handleResetPassword}
                disabled={saving}
                style={{ flex: 1, padding: '12px 0', borderRadius: 12, background: 'var(--primary)', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}
              >
                {saving ? 'Saving...' : 'Reset Password'}
              </button>
              <button
                onClick={() => setResetModal(null)}
                style={{ padding: '12px 20px', borderRadius: 12, background: 'var(--bg-tertiary)', color: 'var(--text-2)', border: '1px solid var(--border)', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
