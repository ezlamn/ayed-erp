/**
 * PermissionsContext
 *
 * Provides role-based access control helpers to the entire React tree.
 * Reads `currentUser.systemRole` from AuthContext.
 *
 * Roles (highest → lowest):
 *   superadmin > admin > dept_head > employee
 */

import { createContext, useContext, useMemo } from 'react';
import { useAuth } from './AuthContext';

const PermissionsContext = createContext(null);

// ── Role levels ───────────────────────────────────────────────────────────────
const ROLE_LEVEL = { superadmin: 4, admin: 3, dept_head: 2, employee: 1 };

// ── Permission rules ─────────────────────────────────────────────────────────
// Each key maps to the MINIMUM role level required.
const RULES = {
  // Pages / Navigation
  view_dashboard:     1, // everyone (shows personal stats for employees)
  view_workflow:      2, // dept_head+ (Dept head sees only their department)
  view_employees:     2, // dept_head+
  view_assets:        2, // dept_head+
  view_admin_panel:   3, // admin+
  view_user_mgmt:     4, // superadmin only


  // Task permissions
  create_task:        2, // dept_head+
  edit_task:          2, // dept_head+
  delete_task:        3, // admin+
  update_task_status: 1, // any authenticated user (for assigned tasks)

  // Employee mutations
  add_employee:       3, // admin+
  edit_employee:      2, // dept_head+ (own dept only — server enforces)
  delete_employee:    3, // admin+

  // Asset mutations
  add_asset:          3, // admin+
  edit_asset:         2, // dept_head+
  delete_asset:       3, // admin+

  // Ticket mutations
  edit_ticket:        2, // dept_head+
  delete_ticket:      3, // admin+
  add_ticket_comment: 1, // any user

  // Department mutations
  add_department:     3, // admin+

  // User management (RBAC admin panel)
  change_user_role:   4, // superadmin only
  toggle_user_active: 3, // admin+
  reset_user_password:3, // admin+
};

export function PermissionsProvider({ children }) {
  const { currentUser } = useAuth();

  const value = useMemo(() => {
    const role       = currentUser?.systemRole || 'employee';
    const myLevel    = ROLE_LEVEL[role]        || 1;
    const myDeptId   = currentUser?.departmentId || null;
    const myEmpId    = currentUser?.id           || null;

    /** can(action) — returns true if the user is allowed */
    function can(action) {
      const required = RULES[action];
      if (required === undefined) return true; // unknown rule → allow (fail open)
      return myLevel >= required;
    }

    /** canAccessRoute(path) — whether the user can see this nav item */
    function canAccessRoute(path) {
      switch (path) {
        case '/admin':     return can('view_dashboard');
        case '/workflow':  return can('view_workflow');
        case '/employees': return can('view_employees');
        case '/assets':    return can('view_assets');
        case '/users':     return can('view_user_mgmt');
        case '/activity':  return can('view_dashboard');
        default:           return true;
      }
    }

    /** isAtLeast(role) — returns true if the user's level >= given role */
    function isAtLeast(minRole) {
      return myLevel >= (ROLE_LEVEL[minRole] || 1);
    }

    /**
     * filterByDept(items, getItemDeptId)
     * For dept_head: returns only items belonging to their department.
     * For admin+: returns all items.
     */
    function filterByDept(items, getItemDeptId) {
      if (myLevel >= 3) return items; // admin+ sees everything
      if (!myDeptId)    return items;
      return items.filter((item) => getItemDeptId(item) === myDeptId);
    }

    /**
     * filterMyTasks(tasks, employees)
     * For employee: returns only tasks assigned to them.
     * For dept_head: returns tasks where any assignee is in their dept.
     * For admin+: returns all tasks.
     */
    function filterMyTasks(tasks, employees) {
      if (myLevel >= 3) return tasks; // admin+ sees all
      if (myLevel === 2 && myDeptId) {
        // dept_head: tasks assigned to anyone in their department
        const deptEmpIds = new Set(
          employees.filter((e) => e.departmentId === myDeptId).map((e) => e.id)
        );
        return tasks.filter((t) => t.assignees?.some((id) => deptEmpIds.has(id)));
      }
      // employee: only my tasks
      return tasks.filter((t) => t.assignees?.includes(myEmpId));
    }

    return {
      // Core state
      userRole:   role,
      myLevel,
      myDeptId,
      myEmpId,
      isSuperAdmin: role === 'superadmin',
      isAdmin:      myLevel >= 3,
      isDeptHead:   myLevel >= 2,
      isEmployee:   role  === 'employee',

      // Helpers
      can,
      canAccessRoute,
      isAtLeast,
      filterByDept,
      filterMyTasks,

      // Role display info
      ROLE_LABELS: {
        superadmin: { label: 'Super Admin', color: '#f43f5e', bg: 'rgba(244,63,94,.12)', icon: 'fa-shield-halved' },
        admin:      { label: 'Admin',       color: '#8b5cf6', bg: 'rgba(139,92,246,.12)', icon: 'fa-user-shield' },
        dept_head:  { label: 'Dept Head',   color: '#0ea5e9', bg: 'rgba(14,165,233,.12)', icon: 'fa-user-tie' },
        employee:   { label: 'Employee',    color: '#64748b', bg: 'rgba(100,116,139,.12)', icon: 'fa-user' },
      },
    };
  }, [currentUser]);

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePermissions = () => {
  const ctx = useContext(PermissionsContext);
  if (!ctx) throw new Error('usePermissions must be used within PermissionsProvider');
  return ctx;
};
