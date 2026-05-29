import { useState, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import Pagination from '../components/ui/Pagination';
import { usePagination } from '../hooks/usePagination';

const PAGE_SIZE = 10;

const PRIORITY_META = {
  Critical: { color: '#ef4444', bg: 'rgba(239,68,68,.12)', icon: 'fa-fire', label: 'Critical' },
  High:     { color: '#f97316', bg: 'rgba(249,115,22,.12)', icon: 'fa-arrow-up', label: 'High' },
  Medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,.12)', icon: 'fa-minus', label: 'Medium' },
  Low:      { color: '#10b981', bg: 'rgba(16,185,129,.12)', icon: 'fa-arrow-down', label: 'Low' },
};

const STATUS_META = {
  'Open':        { color: '#ef4444', bg: 'rgba(239,68,68,.12)', icon: 'fa-circle-dot' },
  'In Progress': { color: '#f59e0b', bg: 'rgba(245,158,11,.12)', icon: 'fa-spinner' },
  'Closed':      { color: '#10b981', bg: 'rgba(16,185,129,.12)', icon: 'fa-circle-check' },
};

const CATEGORIES = ['All', 'Technical', 'Hardware', 'Software', 'Network', 'Access'];
const PRIORITIES = ['All', 'Critical', 'High', 'Medium', 'Low'];
const STATUSES = ['All', 'Open', 'In Progress', 'Closed'];

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.Medium;
  return (
    <span className="tk-priority-badge" style={{ color: meta.color, background: meta.bg }}>
      <i className={`fa-solid ${meta.icon}`} />
      {meta.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META['Open'];
  return (
    <span className="tk-status-badge" style={{ color: meta.color, background: meta.bg }}>
      <i className={`fa-solid ${meta.icon}`} />
      {status}
    </span>
  );
}

function CategoryChip({ category }) {
  return <span className="tk-category-chip">{category}</span>;
}

/* ─── Create / Edit Modal ─────────────────── */
function TicketModal({ ticket, assets, employees, onClose, onSave }) {
  const [form, setForm] = useState({
    title: ticket?.title || '',
    description: ticket?.description || '',
    category: ticket?.category || 'Technical',
    priority: ticket?.priority || 'Medium',
    assetId: ticket?.assetId || '',
    assigneeId: ticket?.assigneeId || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    await onSave({
      ...form,
      assetId: form.assetId || null,
      assigneeId: form.assigneeId || null,
    });
    setSaving(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box--md" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="modal-title">
            <i className={`fa-solid ${ticket ? 'fa-pen-to-square' : 'fa-plus-circle'}`} />
            {ticket ? 'Edit Ticket' : 'New Support Ticket'}
          </h2>
          <button type="button" className="modal-close" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title <span style={{ color: 'var(--danger)' }}>*</span></label>
            <input
              className="form-input"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Brief description of the issue..."
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              rows={4}
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Detailed steps to reproduce or additional context..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={form.category} onChange={e => set('category', e.target.value)}>
                {['Technical', 'Hardware', 'Software', 'Network', 'Access'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-input" value={form.priority} onChange={e => set('priority', e.target.value)}>
                {['Low', 'Medium', 'High', 'Critical'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Asset (optional)</label>
              <select className="form-input" value={form.assetId} onChange={e => set('assetId', e.target.value)}>
                <option value="">— No asset —</option>
                {assets.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({a.computerName || a.type})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee (optional)</label>
              <select className="form-input" value={form.assigneeId} onChange={e => set('assigneeId', e.target.value)}>
                <option value="">— Unassigned —</option>
                {employees.map(e => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || !form.title.trim()}>
              {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Saving...</> : (ticket ? 'Save Changes' : 'Create Ticket')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Right Drawer ─────────────────────────── */
function TicketDrawer({ ticket, assets, employees, currentUser, onClose, onUpdate, onDelete, onComment }) {
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const textareaRef = useRef(null);

  const asset = assets.find(a => a.id === ticket.assetId);
  const assignee = employees.find(e => e.id === ticket.assigneeId);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    setPosting(true);
    await onComment(ticket.id, commentText.trim());
    setCommentText('');
    setPosting(false);
  };

  const getAuthorName = (authorId) => {
    const emp = employees.find(e => e.id === authorId);
    return emp?.name || 'Unknown';
  };

  return (
    <div className="tk-drawer-overlay" onClick={onClose}>
      <aside className="tk-drawer" onClick={e => e.stopPropagation()}>

        {/* Drawer Header */}
        <div className="tk-drawer__header">
          <div>
            <span className="tk-drawer__id">#{ticket.id.slice(-6).toUpperCase()}</span>
            <CategoryChip category={ticket.category} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-danger-soft btn-sm"
              onClick={() => setShowDeleteConfirm(true)}
              title="Delete ticket"
            >
              <i className="fa-solid fa-trash" />
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        </div>

        <div className="tk-drawer__body">
          {/* Title */}
          <h2 className="tk-drawer__title">{ticket.title}</h2>
          <p className="tk-drawer__desc">{ticket.description || 'No description provided.'}</p>

          {/* Fields Grid */}
          <div className="tk-drawer__fields">
            <div className="tk-drawer__field">
              <span className="tk-drawer__field-label">Status</span>
              <select
                className="select-compact"
                value={ticket.status}
                onChange={e => onUpdate(ticket.id, { status: e.target.value })}
              >
                {['Open', 'In Progress', 'Closed'].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="tk-drawer__field">
              <span className="tk-drawer__field-label">Priority</span>
              <select
                className="select-compact"
                value={ticket.priority}
                onChange={e => onUpdate(ticket.id, { priority: e.target.value })}
              >
                {['Low', 'Medium', 'High', 'Critical'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="tk-drawer__field">
              <span className="tk-drawer__field-label">Assignee</span>
              <select
                className="select-compact"
                value={ticket.assigneeId || ''}
                onChange={e => onUpdate(ticket.id, { assigneeId: e.target.value || null })}
              >
                <option value="">— Unassigned —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>

            <div className="tk-drawer__field">
              <span className="tk-drawer__field-label">Asset</span>
              <span className="tk-drawer__field-val">
                {asset ? <><i className="fa-solid fa-laptop" style={{ marginRight: 6 }} />{asset.name}</> : '—'}
              </span>
            </div>

            <div className="tk-drawer__field">
              <span className="tk-drawer__field-label">Opened</span>
              <span className="tk-drawer__field-val">{timeAgo(ticket.dateCreated)}</span>
            </div>

            {ticket.resolvedAt && (
              <div className="tk-drawer__field">
                <span className="tk-drawer__field-label">Resolved</span>
                <span className="tk-drawer__field-val" style={{ color: 'var(--success)' }}>
                  {timeAgo(ticket.resolvedAt)}
                </span>
              </div>
            )}
          </div>

          {/* Status + Priority badges */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {assignee && (
              <span className="tk-assignee-pill">
                <img src={assignee.avatar} alt="" />
                {assignee.name}
              </span>
            )}
          </div>

          {/* Activity Timeline / Comments */}
          <div className="tk-comments">
            <div className="tk-comments__head">
              <i className="fa-solid fa-comments" />
              Activity & Comments
              <span className="tk-comments__count">{(ticket.comments || []).length}</span>
            </div>

            <div className="tk-comments__list">
              {/* Created event */}
              <div className="tk-timeline-event">
                <i className="fa-solid fa-circle-plus tk-timeline-event__icon" style={{ color: 'var(--primary)' }} />
                <span>Ticket opened · <em>{timeAgo(ticket.dateCreated)}</em></span>
              </div>

              {/* Comments */}
              {(ticket.comments || []).map(c => (
                <div key={c.id} className="tk-comment">
                  <div className="tk-comment__avatar">
                    {(() => {
                      const author = employees.find(e => e.id === c.authorId);
                      return author?.avatar
                        ? <img src={author.avatar} alt="" />
                        : <span>{getAuthorName(c.authorId).charAt(0)}</span>;
                    })()}
                  </div>
                  <div className="tk-comment__body">
                    <div className="tk-comment__meta">
                      <strong>{getAuthorName(c.authorId)}</strong>
                      <span>{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="tk-comment__text">{c.text}</p>
                  </div>
                </div>
              ))}

              {ticket.resolvedAt && (
                <div className="tk-timeline-event">
                  <i className="fa-solid fa-circle-check tk-timeline-event__icon" style={{ color: 'var(--success)' }} />
                  <span>Ticket closed · <em>{timeAgo(ticket.resolvedAt)}</em></span>
                </div>
              )}
            </div>

            {/* Add Comment */}
            <div className="tk-comment-input">
              <div className="tk-comment__avatar">
                {currentUser?.avatar
                  ? <img src={currentUser.avatar} alt="" />
                  : <span>{currentUser?.name?.charAt(0)}</span>
                }
              </div>
              <div style={{ flex: 1 }}>
                <textarea
                  ref={textareaRef}
                  className="form-input"
                  rows={2}
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleComment(); }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleComment}
                    disabled={posting || !commentText.trim()}
                  >
                    {posting ? <i className="fa-solid fa-spinner fa-spin" /> : <><i className="fa-solid fa-paper-plane" /> Comment</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirm */}
        {showDeleteConfirm && (
          <div className="tk-delete-confirm">
            <p>Delete this ticket permanently?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => { onDelete(ticket.id); onClose(); }}>
                <i className="fa-solid fa-trash" /> Delete
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ─── Main Tickets Page ────────────────────── */
export default function Tickets() {
  const { tickets, assets, employees, currentUser, updateTicket, addTicket, deleteTicket, addTicketComment } = useApp();

  const [filterStatus, setFilterStatus]     = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [search, setSearch]                 = useState('');
  const [viewMode, setViewMode]             = useState('table'); // 'table' | 'cards'
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const selectedTicket = selectedTicketId ? tickets.find(t => t.id === selectedTicketId) || null : null;
  const [showCreateModal, setShowCreateModal] = useState(false);

  /* Stats */
  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    inProgress: tickets.filter(t => t.status === 'In Progress').length,
    closed: tickets.filter(t => t.status === 'Closed').length,
    critical: tickets.filter(t => t.priority === 'Critical' && t.status !== 'Closed').length,
  }), [tickets]);

  /* Filtered list */
  const filtered = useMemo(() => {
    let list = [...tickets].sort((a, b) => new Date(b.dateCreated) - new Date(a.dateCreated));
    if (filterStatus !== 'All')   list = list.filter(t => t.status === filterStatus);
    if (filterPriority !== 'All') list = list.filter(t => t.priority === filterPriority);
    if (filterCategory !== 'All') list = list.filter(t => t.category === filterCategory);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [tickets, filterStatus, filterPriority, filterCategory, search]);

  const { page, setPage, totalPages, pagedItems, totalItems } = usePagination(filtered, PAGE_SIZE);

  const handleCreate = async (data) => {
    await addTicket(data);
    setShowCreateModal(false);
  };

  const handleUpdate = (id, updates) => {
    updateTicket(id, updates);
  };

  const handleDelete = (id) => {
    deleteTicket(id);
    setSelectedTicketId(null);
  };

  const handleComment = async (ticketId, text) => {
    await addTicketComment(ticketId, text);
  };

  const getAssignee = (assigneeId) => employees.find(e => e.id === assigneeId);
  const getAsset = (assetId) => assets.find(a => a.id === assetId);

  return (
    <div className="page-fill">

      {/* ── Stats Bar ── */}
      <div className="tk-stats-bar">
        <div className="tk-stat-card tk-stat-card--total">
          <i className="fa-solid fa-ticket" />
          <div>
            <div className="tk-stat-card__num">{stats.total}</div>
            <div className="tk-stat-card__label">Total Tickets</div>
          </div>
        </div>
        <div className="tk-stat-card tk-stat-card--open" onClick={() => setFilterStatus('Open')} style={{ cursor: 'pointer' }}>
          <i className="fa-solid fa-circle-dot" />
          <div>
            <div className="tk-stat-card__num">{stats.open}</div>
            <div className="tk-stat-card__label">Open</div>
          </div>
        </div>
        <div className="tk-stat-card tk-stat-card--inprogress" onClick={() => setFilterStatus('In Progress')} style={{ cursor: 'pointer' }}>
          <i className="fa-solid fa-spinner" />
          <div>
            <div className="tk-stat-card__num">{stats.inProgress}</div>
            <div className="tk-stat-card__label">In Progress</div>
          </div>
        </div>
        <div className="tk-stat-card tk-stat-card--closed" onClick={() => setFilterStatus('Closed')} style={{ cursor: 'pointer' }}>
          <i className="fa-solid fa-circle-check" />
          <div>
            <div className="tk-stat-card__num">{stats.closed}</div>
            <div className="tk-stat-card__label">Closed</div>
          </div>
        </div>
        {stats.critical > 0 && (
          <div className="tk-stat-card tk-stat-card--critical" onClick={() => { setFilterPriority('Critical'); setFilterStatus('All'); }} style={{ cursor: 'pointer' }}>
            <i className="fa-solid fa-fire" />
            <div>
              <div className="tk-stat-card__num">{stats.critical}</div>
              <div className="tk-stat-card__label">Critical Open</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="page-toolbar">
        <div>
          <h1 className="page-title">IT Support Tickets</h1>
          <p className="page-subtitle">{totalItems} of {tickets.length} tickets</p>
        </div>

        <div className="tk-toolbar-right">
          {/* Search */}
          <div className="tk-search-wrap">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              type="search"
              placeholder="Search tickets..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="tk-search-input"
            />
          </div>

          {/* Filters */}
          <select className="select-compact" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            {STATUSES.map(s => <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>)}
          </select>

          <select className="select-compact" value={filterPriority} onChange={e => { setFilterPriority(e.target.value); setPage(1); }}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>)}
          </select>

          <select className="select-compact" value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
          </select>

          {/* View toggle */}
          <div className="tk-view-toggle">
            <button
              type="button"
              className={`tk-view-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
            >
              <i className="fa-solid fa-list" />
            </button>
            <button
              type="button"
              className={`tk-view-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
              title="Card view"
            >
              <i className="fa-solid fa-grip" />
            </button>
          </div>

          {/* Reset filters */}
          {(filterStatus !== 'All' || filterPriority !== 'All' || filterCategory !== 'All' || search) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setFilterStatus('All'); setFilterPriority('All'); setFilterCategory('All'); setSearch(''); }}
            >
              <i className="fa-solid fa-xmark" /> Clear
            </button>
          )}

          <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <i className="fa-solid fa-plus" /> New Ticket
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      {pagedItems.length === 0 ? (
        <div className="empty-state">
          <i className="fa-solid fa-ticket" style={{ fontSize: 48, color: 'var(--text-3)', marginBottom: 16 }} />
          <h3>No tickets found</h3>
          <p style={{ color: 'var(--text-3)', marginTop: 8 }}>Try adjusting your filters or create a new ticket</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowCreateModal(true)}>
            <i className="fa-solid fa-plus" /> Create Ticket
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* ─── TABLE VIEW ─── */
        <div className="page-fill__scroll">
          <div className="table-wrap">
            <table className="data-table tk-table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Asset</th>
                  <th>Opened</th>
                  <th style={{ width: 80 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedItems.map(ticket => {
                  const assignee = getAssignee(ticket.assigneeId);
                  const asset = getAsset(ticket.assetId);
                  return (
                    <tr
                      key={ticket.id}
                      className="tk-table__row"
                      onClick={() => setSelectedTicketId(ticket.id)}
                    >
                      <td>
                        <span className="tk-id-badge">#{ticket.id.slice(-5).toUpperCase()}</span>
                      </td>
                      <td>
                        <div className="tk-table__title">{ticket.title}</div>
                        <div className="tk-table__desc">{ticket.description?.substring(0, 60)}{ticket.description?.length > 60 ? '…' : ''}</div>
                      </td>
                      <td><CategoryChip category={ticket.category} /></td>
                      <td><PriorityBadge priority={ticket.priority} /></td>
                      <td><StatusBadge status={ticket.status} /></td>
                      <td>
                        {assignee ? (
                          <div className="tk-table__assignee">
                            <img src={assignee.avatar} alt="" />
                            <span>{assignee.name.split(' ')[0]}</span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-3)', fontSize: 12 }}>—</span>
                        )}
                      </td>
                      <td>
                        {asset
                          ? <span style={{ fontSize: 12, color: 'var(--text-2)' }}><i className="fa-solid fa-laptop" style={{ marginRight: 4 }} />{asset.name}</span>
                          : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>—</span>
                        }
                      </td>
                      <td><span style={{ fontSize: 12, color: 'var(--text-3)' }}>{timeAgo(ticket.dateCreated)}</span></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn-icon-sm"
                            title="View ticket"
                            onClick={() => setSelectedTicketId(ticket.id)}
                          >
                            <i className="fa-solid fa-eye" />
                          </button>
                          <button
                            type="button"
                            className="btn-icon-sm btn-icon-sm--danger"
                            title="Delete"
                            onClick={() => handleDelete(ticket.id)}
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
        </div>
      ) : (
        /* ─── CARD VIEW ─── */
        <div className="page-fill__scroll">
          <div className="tk-cards-grid">
            {pagedItems.map(ticket => {
              const assignee = getAssignee(ticket.assigneeId);
              const asset = getAsset(ticket.assetId);
              const pm = PRIORITY_META[ticket.priority] || PRIORITY_META.Medium;
              return (
                <article
                  key={ticket.id}
                  className="tk-card"
                  style={{ borderTop: `3px solid ${pm.color}` }}
                  onClick={() => setSelectedTicketId(ticket.id)}
                >
                  <div className="tk-card__top">
                    <span className="tk-id-badge">#{ticket.id.slice(-5).toUpperCase()}</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <CategoryChip category={ticket.category} />
                    </div>
                  </div>

                  <h3 className="tk-card__title">{ticket.title}</h3>
                  <p className="tk-card__desc">{ticket.description?.substring(0, 90)}{ticket.description?.length > 90 ? '…' : ''}</p>

                  <div className="tk-card__badges">
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                  </div>

                  <div className="tk-card__footer">
                    <div className="tk-card__meta">
                      {assignee
                        ? <div className="tk-table__assignee"><img src={assignee.avatar} alt="" /><span>{assignee.name.split(' ')[0]}</span></div>
                        : <span style={{ color: 'var(--text-3)', fontSize: 12 }}><i className="fa-solid fa-user-slash" /> Unassigned</span>
                      }
                      {asset && <span style={{ fontSize: 11, color: 'var(--text-3)' }}><i className="fa-solid fa-laptop" style={{ marginRight: 4 }} />{asset.name}</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {(ticket.comments?.length > 0) && (
                        <span style={{ fontSize: 11, color: 'var(--text-3)' }}>
                          <i className="fa-regular fa-comment" style={{ marginRight: 3 }} />
                          {ticket.comments.length}
                        </span>
                      )}
                      <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{timeAgo(ticket.dateCreated)}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
        </div>
      )}

      {/* ── Right Drawer ── */}
      {selectedTicket && (
        <TicketDrawer
          ticket={selectedTicket}
          assets={assets}
          employees={employees}
          currentUser={currentUser}
          onClose={() => setSelectedTicketId(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onComment={handleComment}
        />
      )}

      {/* ── Create Modal ── */}
      {showCreateModal && (
        <TicketModal
          assets={assets}
          employees={employees}
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreate}
        />
      )}
    </div>
  );
}
