import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { getDb, persist } from '../store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

import {
  rowToEmployee,
  rowToUser,
  rowToTask,
  rowToAsset,
  rowToTicket,
  taskToRow,
  assetToRow,
  ticketToRow,
  rowToChat,
  chatToRow,
  rowToMessage,
  messageToRow,
} from '../db.js';
import { authMiddleware, signToken, requireRole, requireMinRole } from '../middleware/auth.js';

const router = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────
function getEmployeeById(id) {
  const db = getDb();
  const row = db.employees.find((e) => e.id === id);
  return rowToEmployee(row);
}

/**
 * Returns employee enriched with systemRole and isActive from the users table.
 */
function getEnrichedEmployee(employeeId) {
  const db  = getDb();
  const emp = db.employees.find((e) => e.id === employeeId);
  if (!emp) return null;
  const userRow = db.users.find((u) => u.employee_id === employeeId);
  const employee = rowToEmployee(emp);
  if (userRow) {
    employee.systemRole = userRow.system_role || 'employee';
    employee.isActive   = userRow.is_active !== 0 && userRow.is_active !== false;
    employee.email      = userRow.email;
  }
  return employee;
}

function loadChatsForUser(userId) {
  const db = getDb();
  const userChats = db.chats.filter((c) => {
    const chat = rowToChat(c);
    return chat.participants.includes(userId);
  });
  return userChats.map((c) => {
    const chat = rowToChat(c);
    chat.messages = db.messages
      .filter((m) => m.chat_id === chat.id)
      .map(rowToMessage);
    return chat;
  });
}

// ── Auth routes (no token required) ──────────────────────────────────────────
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalized = email.includes('@')
    ? email.toLowerCase()
    : `${email.toLowerCase()}@ayed.academy`;
  const db = getDb();
  const user = db.users.find((u) => u.email === normalized);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.is_active === 0 || user.is_active === false) {
    return res.status(403).json({ error: 'Your account is disabled. Please contact your administrator.' });
  }

  const employee = getEnrichedEmployee(user.employee_id);
  const token    = signToken({ userId: user.id, employeeId: user.employee_id });
  res.json({ token, user: employee });
});

router.post('/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const normalized = email.toLowerCase();
  const db = getDb();
  if (db.users.some((u) => u.email === normalized)) {
    return res.status(409).json({ error: 'Email already registered. Please log in instead.' });
  }

  const username = normalized.split('@')[0];
  const empId    = `e${Date.now()}`;
  const deptId   = 'dept_general';
  if (!db.departments.some((d) => d.id === deptId)) {
    db.departments.push({ id: deptId, name: 'General' });
  }

  db.employees.push({
    id: empId, username, name: name.trim(), avatar: '',
    status: 'online', department_id: deptId, role: 'Staff', location: 'Office',
    attendance: 'Not Started', shift: '09:00 - 17:00', job_description: '', socials: '{}',
  });
  const userId = `u_${empId}`;
  db.users.push({
    id: userId,
    employee_id: empId,
    email: normalized,
    password_hash: bcrypt.hashSync(password, 10),
    system_role: 'employee',
    department_id: deptId,
    is_active: 1,
  });
  persist();

  const employee = getEnrichedEmployee(empId);
  const token    = signToken({ userId, employeeId: empId });
  res.status(201).json({ token, user: employee });
});

router.get('/auth/me', authMiddleware, (req, res) => {
  const employee = getEnrichedEmployee(req.user.employeeId);
  if (!employee) return res.status(404).json({ error: 'User not found' });
  res.json({ user: employee });
});

// ── All routes below require authentication ───────────────────────────────────
router.use(authMiddleware);

// ── Bootstrap — currentUser (with role) + employees + departments ──────────────
router.get('/bootstrap', (req, res) => {
  const db          = getDb();
  const currentUser = getEnrichedEmployee(req.user.employeeId);
  const employees   = [...db.employees]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(rowToEmployee);
  const departments = [...db.departments]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => ({ id: d.id, name: d.name }));

  res.json({ currentUser, employees, departments });
});

// ── Upload Endpoint ────────────────────────────────────────────────────────────
router.post('/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, name: req.file.originalname, size: req.file.size });
});

// ── Lazy-load endpoints ────────────────────────────────────────────────────────
router.get('/tasks', (_req, res) => {
  const db = getDb();
  res.json(db.tasks.map(rowToTask));
});

router.get('/chats', (req, res) => {
  res.json(loadChatsForUser(req.user.employeeId));
});

router.get('/assets', (_req, res) => {
  const db = getDb();
  res.json(db.assets.map(rowToAsset));
});

router.get('/files', (_req, res) => {
  const db = getDb();
  res.json(
    db.files.map((f) => ({
      id: f.id, name: f.name, type: f.type, size: f.size,
      date: f.date_label, uploaderId: f.uploader_id,
    }))
  );
});

router.get('/notifications', (req, res) => {
  const db = getDb();
  const notifications = db.notifications
    .filter((n) => n.user_id === req.user.employeeId || !n.user_id)
    .map((n) => ({
      id: n.id, title: n.title, message: n.message, time: n.time_label, read: !!n.read,
    }));
  res.json(notifications);
});

router.get('/tickets', (_req, res) => {
  const db = getDb();
  const tickets = [...db.tickets]
    .sort((a, b) => new Date(b.date_created) - new Date(a.date_created))
    .map(rowToTicket);
  res.json(tickets);
});

// ── Users (System Role Management) — superadmin only ─────────────────────────
/**
 * GET /users — list all users with their employee + role info
 * Only superadmin can access this.
 */
router.get('/users', requireRole('superadmin'), (_req, res) => {
  const db = getDb();
  const users = db.users.map((u) => {
    const emp = db.employees.find((e) => e.id === u.employee_id);
    const userObj = rowToUser(u);
    if (emp) {
      userObj.name     = emp.name;
      userObj.avatar   = emp.avatar;
      userObj.role     = emp.role;
      userObj.username = emp.username;
      userObj.departmentName = db.departments.find((d) => d.id === emp.department_id)?.name || null;
    }
    // Never expose password_hash
    return userObj;
  });
  res.json(users);
});

/**
 * PATCH /users/:id/role — change a user's system role
 * Only superadmin can do this.
 */
router.patch('/users/:id/role', requireRole('superadmin'), (req, res) => {
  const { role } = req.body;
  const validRoles = ['superadmin', 'admin', 'dept_head', 'employee'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
  }

  const db  = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Prevent demoting your own superadmin account
  if (user.id === req.user.userId && role !== 'superadmin') {
    return res.status(400).json({ error: 'You cannot change your own superadmin role.' });
  }

  user.system_role = role;
  persist();
  res.json({ id: user.id, systemRole: role });
});

/**
 * PATCH /users/:id/active — enable or disable a user account
 * superadmin or admin can do this.
 */
router.patch('/users/:id/active', requireMinRole('admin'), (req, res) => {
  const { isActive } = req.body;
  const db   = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Prevent disabling yourself
  if (user.id === req.user.userId && !isActive) {
    return res.status(400).json({ error: 'You cannot disable your own account.' });
  }
  // Prevent admin from disabling superadmin
  if (user.system_role === 'superadmin' && req.user.systemRole !== 'superadmin') {
    return res.status(403).json({ error: 'Only superadmin can disable another superadmin.' });
  }

  user.is_active = isActive ? 1 : 0;
  persist();
  res.json({ id: user.id, isActive: !!isActive });
});

/**
 * PATCH /users/:id/password — reset a user's password
 * superadmin can reset anyone; admin can reset employee/dept_head
 */
router.patch('/users/:id/password', requireMinRole('admin'), (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const db   = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const targetLevel = { superadmin: 4, admin: 3, dept_head: 2, employee: 1 }[user.system_role] || 1;
  const myLevel     = { superadmin: 4, admin: 3, dept_head: 2, employee: 1 }[req.user.systemRole] || 0;

  if (targetLevel >= myLevel && user.id !== req.user.userId) {
    return res.status(403).json({ error: 'Insufficient permissions to reset this password.' });
  }

  user.password_hash = bcrypt.hashSync(password, 10);
  persist();
  res.json({ ok: true });
});

/**
 * PATCH /users/:id/dept — assign a user to a department (superadmin/admin)
 */
router.patch('/users/:id/dept', requireMinRole('admin'), (req, res) => {
  const { departmentId } = req.body;
  const db = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (departmentId && !db.departments.find((d) => d.id === departmentId)) {
    return res.status(400).json({ error: 'Department not found' });
  }
  user.department_id = departmentId || null;
  // Also update employee's department
  const emp = db.employees.find((e) => e.id === user.employee_id);
  if (emp) emp.department_id = departmentId || null;
  persist();
  res.json({ id: user.id, departmentId });
});

// ── Employees ─────────────────────────────────────────────────────────────────
router.patch('/employees/:id', (req, res) => {
  const db  = getDb();
  const row = db.employees.find((e) => e.id === req.params.id);
  if (!row) return res.status(404).json({ error: 'Employee not found' });

  // Only superadmin/admin can edit other employees; dept_head can edit own dept; employee can only edit self
  const myRole  = req.user.systemRole;
  const myEmpId = req.user.employeeId;
  const myDept  = req.user.departmentId;
  const isEditingSelf = req.params.id === myEmpId;
  const isSameDept    = myDept && row.department_id === myDept;

  if (!isEditingSelf && myRole === 'employee') {
    return res.status(403).json({ error: 'Employees can only edit their own profile.' });
  }
  if (!isEditingSelf && myRole === 'dept_head' && !isSameDept) {
    return res.status(403).json({ error: 'Department heads can only edit employees in their own department.' });
  }

  const map = {
    name: 'name', status: 'status', avatar: 'avatar', departmentId: 'department_id',
    role: 'role', location: 'location', attendance: 'attendance', shift: 'shift',
    jobDescription: 'job_description',
  };
  Object.entries(map).forEach(([key, col]) => {
    if (req.body[key] !== undefined) row[col] = req.body[key];
  });
  if (req.body.socials !== undefined) row.socials = JSON.stringify(req.body.socials);
  persist();
  res.json(getEnrichedEmployee(req.params.id));
});

router.post('/employees', requireMinRole('admin'), (req, res) => {
  const { name, role, departmentId, avatar } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Employee name is required' });

  const id       = `e${Date.now()}`;
  const username = `user${Date.now()}`;
  getDb().employees.push({
    id, username, name: name.trim(), avatar: avatar || '',
    status: 'offline', department_id: departmentId, role, location: 'Office',
    attendance: 'Not Started', shift: '09:00 - 17:00', job_description: '', socials: '{}',
  });
  persist();
  res.status(201).json(getEmployeeById(id));
});

// ── Departments ────────────────────────────────────────────────────────────────
router.post('/departments', requireMinRole('admin'), (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Department name is required' });

  const id = `d${Date.now()}`;
  getDb().departments.push({ id, name: name.trim() });
  persist();
  res.status(201).json({ id, name: name.trim() });
});

// ── Tasks ─────────────────────────────────────────────────────────────────────
router.post('/tasks', requireMinRole('dept_head'), (req, res) => {
  const data = req.body;
  if (!data.title?.trim()) return res.status(400).json({ error: 'Task title is required' });

  const db      = getDb();
  const newTask = {
    id: `tk${Date.now()}`,
    title: data.title.trim(),
    space: data.space || 'General',
    column_id: data.column || 'todo',
    assignees: JSON.stringify(data.assignees || []),
    priority: data.priority ? 1 : 0,
    start_date: data.startDate || new Date().toISOString().split('T')[0],
    due_date:   data.dueDate  || new Date().toISOString().split('T')[0],
    time_label: data.time  || '10:00 AM',
    time_color: data.timeColor || '#3b82f6',
    month: data.month  || 'Current',
    year:  data.year   || new Date().getFullYear().toString(),
    value: data.value  || 0,
    subtasks:    JSON.stringify(data.subtasks    || []),
    attachments: JSON.stringify(data.attachments || []),
    comments:    JSON.stringify(data.comments    || []),
  };
  db.tasks.push(newTask);
  persist();
  res.status(201).json(rowToTask(newTask));
});

router.patch('/tasks/:id', (req, res) => {
  const db  = getDb();
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });

  // Employees can only update the column (status), subtasks, comments, and attachments of tasks they are assigned to
  const myRole = req.user.systemRole;
  if (myRole === 'employee') {
    const task = rowToTask(db.tasks[idx]);
    const isAssigned = task.assignees?.includes(req.user.employeeId);
    if (!isAssigned) {
      return res.status(403).json({ error: 'You can only update tasks assigned to you.' });
    }
    
    // Whitelist allowed fields for employees
    const allowedUpdates = {};
    if (req.body.column !== undefined) allowedUpdates.column = req.body.column;
    if (req.body.subtasks !== undefined) allowedUpdates.subtasks = req.body.subtasks;
    if (req.body.comments !== undefined) allowedUpdates.comments = req.body.comments;
    if (req.body.attachments !== undefined) allowedUpdates.attachments = req.body.attachments;
    
    const merged = { ...task, ...allowedUpdates };
    db.tasks[idx] = taskToRow(merged);
    persist();
    return res.json(rowToTask(db.tasks[idx]));
  }

  const merged   = { ...rowToTask(db.tasks[idx]), ...req.body };
  db.tasks[idx]  = taskToRow(merged);
  persist();
  res.json(rowToTask(db.tasks[idx]));
});

// ── Assets ────────────────────────────────────────────────────────────────────
router.post('/assets', requireMinRole('admin'), (req, res) => {
  const a   = req.body;
  const id  = `a${Date.now()}`;
  const row = assetToRow({ id, ...a, assigneeId: a.assigneeId || null });
  getDb().assets.push(row);
  persist();
  res.status(201).json(rowToAsset(row));
});

router.patch('/assets/:id', requireMinRole('dept_head'), (req, res) => {
  const db  = getDb();
  const idx = db.assets.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Asset not found' });

  const merged     = { ...rowToAsset(db.assets[idx]), ...req.body };
  db.assets[idx]   = assetToRow(merged);
  persist();
  res.json(rowToAsset(db.assets[idx]));
});

router.delete('/assets/:id', requireMinRole('admin'), (req, res) => {
  const db = getDb();
  db.assets = db.assets.filter((a) => a.id !== req.params.id);
  persist();
  res.json({ ok: true });
});

// ── Chats ─────────────────────────────────────────────────────────────────────
router.post('/chats', (req, res) => {
  const { participants, type } = req.body;
  if (!participants || participants.length === 0) {
    return res.status(400).json({ error: 'Participants are required' });
  }

  const id  = `c${Date.now()}`;
  const row = chatToRow({
    id, type: type || 'direct', participants,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastMessage: null,
  });
  getDb().chats.push(row);
  persist();
  const chat     = rowToChat(row);
  chat.messages  = [];
  res.status(201).json(chat);
});

router.post('/chats/:id/messages', (req, res) => {
  const db      = getDb();
  const chatIdx = db.chats.findIndex((c) => c.id === req.params.id);
  if (chatIdx === -1) return res.status(404).json({ error: 'Chat not found' });

  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Message text is required' });

  const msgId  = `m${Date.now()}`;
  const nowStr = new Date().toISOString();
  const msgRow = messageToRow({
    id: msgId,
    chatId:   req.params.id,
    senderId: req.user.employeeId,
    text:     text.trim(),
    createdAt: nowStr,
    isRead: false,
  });
  db.messages.push(msgRow);

  const chat    = rowToChat(db.chats[chatIdx]);
  chat.lastMessage = text.trim();
  chat.updatedAt   = nowStr;
  db.chats[chatIdx] = chatToRow(chat);

  persist();
  res.status(201).json(rowToMessage(msgRow));
});

// ── Notifications ─────────────────────────────────────────────────────────────
router.post('/notifications', (req, res) => {
  const { title, message, userId } = req.body;
  const id = `n${Date.now()}`;
  getDb().notifications.push({
    id, user_id: userId || req.user.employeeId,
    title, message, time_label: 'Just now', read: 0,
  });
  persist();
  res.status(201).json({ id, title, message, time: 'Just now', read: false });
});

router.patch('/notifications/:id/read', (req, res) => {
  const db = getDb();
  const n  = db.notifications.find((x) => x.id === req.params.id);
  if (n) n.read = 1;
  persist();
  res.json({ ok: true });
});

// ── Tickets ───────────────────────────────────────────────────────────────────
router.get('/tickets/:id', (req, res) => {
  const db  = getDb();
  const row = db.tickets.find((t) => t.id === req.params.id);
  if (!row) return res.status(404).json({ error: 'Ticket not found' });
  res.json(rowToTicket(row));
});

router.post('/tickets', (req, res) => {
  const t = req.body;
  if (!t.title?.trim()) return res.status(400).json({ error: 'Ticket title is required' });

  const id  = `tk${Date.now()}`;
  const row = ticketToRow({
    id,
    assetId:    t.assetId    || null,
    assigneeId: t.assigneeId || null,
    title:       t.title.trim(),
    description: t.description || '',
    category:    t.category || 'Technical',
    status: 'Open',
    priority:    t.priority || 'Medium',
    dateCreated: new Date().toISOString(),
    resolvedAt: null,
    comments: [],
  });
  getDb().tickets.push(row);
  persist();
  res.status(201).json(rowToTicket(row));
});

router.patch('/tickets/:id', requireMinRole('dept_head'), (req, res) => {
  const db  = getDb();
  const idx = db.tickets.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Ticket not found' });

  const current = rowToTicket(db.tickets[idx]);
  const merged  = { ...current, ...req.body };

  if (req.body.status === 'Closed' && current.status !== 'Closed') {
    merged.resolvedAt = new Date().toISOString();
  } else if (req.body.status && req.body.status !== 'Closed') {
    merged.resolvedAt = null;
  }

  db.tickets[idx] = ticketToRow(merged);
  persist();
  res.json(rowToTicket(db.tickets[idx]));
});

router.post('/tickets/:id/comments', (req, res) => {
  const db  = getDb();
  const idx = db.tickets.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Ticket not found' });

  const { text, authorId } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Comment text is required' });

  const ticket  = rowToTicket(db.tickets[idx]);
  const comment = {
    id: `c${Date.now()}`,
    authorId: authorId || req.user.employeeId,
    text:     text.trim(),
    createdAt: new Date().toISOString(),
  };
  ticket.comments  = [...(ticket.comments || []), comment];
  db.tickets[idx]  = ticketToRow(ticket);
  persist();
  res.status(201).json(comment);
});

router.delete('/tickets/:id', requireMinRole('admin'), (req, res) => {
  const db = getDb();
  db.tickets = db.tickets.filter((t) => t.id !== req.params.id);
  persist();
  res.json({ ok: true });
});

export default router;
