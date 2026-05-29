/**
 * PermissionGate — renders children only if the user has the required permission.
 *
 * Usage:
 *   <PermissionGate action="create_task">
 *     <AddTaskButton />
 *   </PermissionGate>
 *
 *   <PermissionGate action="delete_task" fallback={<span>No access</span>}>
 *     <DeleteButton />
 *   </PermissionGate>
 *
 *   <PermissionGate minRole="admin">
 *     <AdminPanel />
 *   </PermissionGate>
 */

import { usePermissions } from '../../context/PermissionsContext';

export default function PermissionGate({ action, minRole, fallback = null, children }) {
  const { can, isAtLeast } = usePermissions();

  const allowed = action
    ? can(action)
    : minRole
    ? isAtLeast(minRole)
    : true;

  if (!allowed) return fallback;
  return children;
}
