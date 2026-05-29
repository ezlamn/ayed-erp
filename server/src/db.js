export { getDb, persist, resetDb, initSchema } from './store.js';

function getAvatar(name) {
  const initials = (name || '?').split(' ').map(n => n?.[0] || '').join('').substring(0, 2).toUpperCase();
  const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#009688', '#4caf50', '#ff9800', '#ff5722'];
  const bgColor = colors[(name||'').length % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150"><rect width="150" height="150" fill="${bgColor}"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="64" font-weight="bold">${initials}</text></svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

export function parseJson(val, fallback = null) {
  if (val == null || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function rowToEmployee(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    avatar: row.avatar && row.avatar.trim() !== '' ? row.avatar : getAvatar(row.name),
    status: row.status,
    departmentId: row.department_id,
    role: row.role,
    location: row.location,
    attendance: row.attendance,
    shift: row.shift,
    jobDescription: row.job_description,
    socials: parseJson(row.socials, {}),
  };
}

// ── User (auth record with role) ──────────────────────────────────────────────
export function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    employeeId: row.employee_id,
    email: row.email,
    systemRole: row.system_role || 'employee',
    departmentId: row.department_id || null,
    isActive: row.is_active !== false && row.is_active !== 0,
  };
}

export function userToRow(user) {
  return {
    id: user.id,
    employee_id: user.employeeId ?? user.employee_id,
    email: user.email,
    password_hash: user.password_hash,
    system_role: user.systemRole ?? user.system_role ?? 'employee',
    department_id: user.departmentId ?? user.department_id ?? null,
    is_active: (user.isActive !== false && user.isActive !== 0) ? 1 : 0,
  };
}


export function employeeToRow(emp) {
  return {
    id: emp.id,
    username: emp.username,
    name: emp.name,
    avatar: emp.avatar,
    status: emp.status,
    department_id: emp.departmentId ?? emp.department_id,
    role: emp.role,
    location: emp.location,
    attendance: emp.attendance,
    shift: emp.shift,
    job_description: emp.jobDescription ?? emp.job_description ?? '',
    socials: typeof emp.socials === 'string' ? emp.socials : JSON.stringify(emp.socials || {}),
  };
}

export function rowToTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    space: row.space,
    column: row.column_id,
    assignees: parseJson(row.assignees, []),
    priority: !!row.priority,
    startDate: row.start_date,
    dueDate: row.due_date,
    time: row.time_label,
    timeColor: row.time_color,
    month: row.month,
    year: row.year,
    value: row.value,
    subtasks: parseJson(row.subtasks, []),
    attachments: parseJson(row.attachments, []),
    comments: parseJson(row.comments, []),
  };
}

export function taskToRow(task) {
  const t = rowToTask(task);
  return {
    id: t.id,
    title: t.title,
    space: t.space,
    column_id: t.column,
    assignees: JSON.stringify(t.assignees || []),
    priority: t.priority ? 1 : 0,
    start_date: t.startDate,
    due_date: t.dueDate,
    time_label: t.time,
    time_color: t.timeColor,
    month: t.month,
    year: t.year,
    value: t.value ?? 0,
    subtasks: JSON.stringify(t.subtasks || []),
    attachments: JSON.stringify(t.attachments || []),
    comments: JSON.stringify(t.comments || []),
  };
}

export function rowToAsset(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    computerName: row.computer_name,
    processor: row.processor,
    ram: row.ram,
    macEth: row.mac_eth,
    macWifi: row.mac_wifi,
    serialNum: row.serial_num,
    specs: row.specs,
    accessories: parseJson(row.accessories, []),
    assigneeId: row.assignee_id,
    maintenance: !!row.maintenance,
    scrapped: !!row.scrapped,
    expired: !!row.expired,
  };
}

export function assetToRow(asset) {
  const a = rowToAsset(asset);
  return {
    id: a.id,
    type: a.type,
    name: a.name,
    computer_name: a.computerName,
    processor: a.processor,
    ram: a.ram,
    mac_eth: a.macEth,
    mac_wifi: a.macWifi,
    serial_num: a.serialNum,
    specs: a.specs,
    accessories: JSON.stringify(a.accessories || []),
    assignee_id: a.assigneeId,
    maintenance: a.maintenance ? 1 : 0,
    scrapped: a.scrapped ? 1 : 0,
    expired: a.expired ? 1 : 0,
  };
}

export function rowToTicket(row) {
  if (!row) return null;
  return {
    id: row.id,
    assetId: row.asset_id,
    assigneeId: row.assignee_id || null,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    priority: row.priority,
    dateCreated: row.date_created,
    resolvedAt: row.resolved_at || null,
    comments: parseJson(row.comments, []),
  };
}

export function ticketToRow(ticket) {
  // ticket may arrive as a raw row or as a domain object
  const id = ticket.id;
  const assetId = ticket.assetId ?? ticket.asset_id ?? null;
  const assigneeId = ticket.assigneeId ?? ticket.assignee_id ?? null;
  const resolvedAt = ticket.resolvedAt ?? ticket.resolved_at ?? null;
  const comments = ticket.comments;
  return {
    id,
    asset_id: assetId,
    assignee_id: assigneeId,
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    date_created: ticket.dateCreated ?? ticket.date_created,
    resolved_at: resolvedAt,
    comments: typeof comments === 'string' ? comments : JSON.stringify(comments || []),
  };
}

export function rowToChat(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type || 'direct',
    participants: parseJson(row.participants, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastMessage: row.last_message,
  };
}

export function chatToRow(chat) {
  return {
    id: chat.id,
    type: chat.type || 'direct',
    participants: JSON.stringify(chat.participants || []),
    created_at: chat.createdAt || chat.created_at,
    updated_at: chat.updatedAt || chat.updated_at,
    last_message: chat.lastMessage || chat.last_message || null,
  };
}

export function rowToMessage(row) {
  if (!row) return null;
  return {
    id: row.id,
    chatId: row.chat_id,
    senderId: row.sender_id,
    text: row.text,
    createdAt: row.created_at,
    isRead: !!row.is_read,
  };
}

export function messageToRow(msg) {
  return {
    id: msg.id,
    chat_id: msg.chatId || msg.chat_id,
    sender_id: msg.senderId || msg.sender_id,
    text: msg.text,
    created_at: msg.createdAt || msg.created_at,
    is_read: msg.isRead ? 1 : 0,
  };
}
