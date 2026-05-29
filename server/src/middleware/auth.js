/* global process */
import jwt from 'jsonwebtoken';
import { getDb } from '../store.js';

const JWT_SECRET = process.env.JWT_SECRET || 'ayed-erp-dev-secret-change-in-production';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET);
    // Enrich req.user with the live system_role from DB (so role changes take effect immediately)
    const db   = getDb();
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    if (user.is_active === 0 || user.is_active === false) {
      return res.status(403).json({ error: 'Account is disabled. Please contact your administrator.' });
    }
    req.user = {
      ...decoded,
      systemRole:   user.system_role || 'employee',
      departmentId: user.department_id || null,
      isActive:     user.is_active !== 0 && user.is_active !== false,
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * requireRole(...roles) — middleware that enforces at least one of the given roles.
 *
 * Role hierarchy (highest → lowest):
 *   superadmin > admin > dept_head > employee
 *
 * Usage:
 *   router.delete('/employees/:id', requireRole('superadmin', 'admin'), handler)
 */
const ROLE_LEVEL = { superadmin: 4, admin: 3, dept_head: 2, employee: 1 };

export function requireRole(...roles) {
  const allowedLevels = new Set(roles.map((r) => ROLE_LEVEL[r]).filter(Boolean));
  return (req, res, next) => {
    const level = ROLE_LEVEL[req.user?.systemRole] || 0;
    if ([...allowedLevels].some((l) => level >= l)) return next();
    return res.status(403).json({
      error: 'You do not have permission to perform this action.',
      required: roles,
      yours: req.user?.systemRole || 'none',
    });
  };
}

/**
 * requireMinRole(role) — shorthand: user must be at least this role level.
 * e.g. requireMinRole('dept_head') allows dept_head, admin, and superadmin.
 */
export function requireMinRole(minRole) {
  const minLevel = ROLE_LEVEL[minRole] || 1;
  return (req, res, next) => {
    const level = ROLE_LEVEL[req.user?.systemRole] || 0;
    if (level >= minLevel) return next();
    return res.status(403).json({
      error: 'You do not have permission to perform this action.',
      required: `at least ${minRole}`,
      yours: req.user?.systemRole || 'none',
    });
  };
}
