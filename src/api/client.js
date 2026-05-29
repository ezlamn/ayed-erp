// VITE_API_URL should be set in Vercel to your Render backend URL (e.g. https://your-render-app.onrender.com/api)
// In local development, it defaults to '/api' which Vite proxies to localhost:3001
const API_BASE = import.meta.env.VITE_API_URL || '/api';
// ── ApiError ──────────────────────────────────────────────────────────────────
// Structured error class that carries the real server error message,
// HTTP status code, and an error category code for easier handling.
export class ApiError extends Error {
  constructor(message, status = 0, code = 'UNKNOWN', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status  = status;   // HTTP status (401, 404, 500 …)
    this.code    = code;     // 'NETWORK' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'VALIDATION' | 'SERVER' | 'UNKNOWN'
    this.details = details;  // optional extra info from the server
  }
}

function classifyStatus(status) {
  if (status === 0)   return 'NETWORK';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMIT';
  if (status === 400 || status === 422) return 'VALIDATION';
  if (status >= 500)  return 'SERVER';
  return 'UNKNOWN';
}

// ── Token storage (sessionStorage — cleared on browser close for security) ────
function getToken() {
  return sessionStorage.getItem('erp_token');
}

export function setToken(token) {
  if (token) sessionStorage.setItem('erp_token', token);
  else       sessionStorage.removeItem('erp_token');
}

// ── Core request ──────────────────────────────────────────────────────────────
async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the server. Make sure the API is running (npm run dev:all).',
      0,
      'NETWORK'
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message  = data.error || data.message || res.statusText || 'Request failed';
    const details  = data.details || null;
    const code     = classifyStatus(res.status);
    throw new ApiError(message, res.status, code, details);
  }

  return data;
}

// ── Health check ──────────────────────────────────────────────────────────────
export async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── API methods ───────────────────────────────────────────────────────────────
export const api = {
  // Auth
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),

  me: () => request('/auth/me'),

  // Bootstrap — lightweight: returns only currentUser + employees + departments
  bootstrap: () => request('/bootstrap'),

  // ── Lazy-loaded resource endpoints ─────────────────────────────────────────
  fetchTasks:         () => request('/tasks'),
  fetchChats:         () => request('/chats'),
  fetchAssets:        () => request('/assets'),
  fetchFiles:         () => request('/files'),
  fetchNotifications: () => request('/notifications'),
  fetchTickets:       () => request('/tickets'),

  // ── Employees & Departments ─────────────────────────────────────────────────
  updateEmployee: (id, updates) =>
    request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

  addEmployee: (data) =>
    request('/employees', { method: 'POST', body: JSON.stringify(data) }),

  addDepartment: (name) =>
    request('/departments', { method: 'POST', body: JSON.stringify({ name }) }),

  // ── Tasks ───────────────────────────────────────────────────────────────────
  addTask: (data) =>
    request('/tasks', { method: 'POST', body: JSON.stringify(data) }),

  updateTask: (id, updates) =>
    request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

  // ── Assets ──────────────────────────────────────────────────────────────────
  addAsset: (data) =>
    request('/assets', { method: 'POST', body: JSON.stringify(data) }),

  updateAsset: (id, updates) =>
    request(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

  deleteAsset: (id) =>
    request(`/assets/${id}`, { method: 'DELETE' }),

  // ── Chats ────────────────────────────────────────────────────────────────────
  sendMessage: (chatId, data) =>
    request(`/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify(data) }),

  createChat: (participants, type = 'direct') =>
    request('/chats', { method: 'POST', body: JSON.stringify({ participants, type }) }),

  // ── Notifications ────────────────────────────────────────────────────────────
  addNotification: (data) =>
    request('/notifications', { method: 'POST', body: JSON.stringify(data) }),

  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: 'PATCH' }),

  // ── Tickets ──────────────────────────────────────────────────────────────────
  addTicket: (data) =>
    request('/tickets', { method: 'POST', body: JSON.stringify(data) }),

  updateTicket: (id, updates) =>
    request(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),

  deleteTicket: (id) =>
    request(`/tickets/${id}`, { method: 'DELETE' }),

  addTicketComment: (ticketId, text, authorId) =>
    request(`/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text, authorId }),
    }),

  // ── User Management (superadmin only) ────────────────────────────────────────
  fetchUsers: () => request('/users'),

  updateUserRole: (userId, role) =>
    request(`/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),

  updateUserActive: (userId, isActive) =>
    request(`/users/${userId}/active`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),

  resetUserPassword: (userId, password) =>
    request(`/users/${userId}/password`, { method: 'PATCH', body: JSON.stringify({ password }) }),

  updateUserDept: (userId, departmentId) =>
    request(`/users/${userId}/dept`, { method: 'PATCH', body: JSON.stringify({ departmentId }) }),
};

