import { useState } from 'react';
import { useUI } from '../../context/UIContext';

const TOAST_CONFIG = {
  success: { icon: 'fa-circle-check',       label: 'Success' },
  error:   { icon: 'fa-circle-xmark',       label: 'Error'   },
  warning: { icon: 'fa-triangle-exclamation',label: 'Warning' },
  info:    { icon: 'fa-circle-info',         label: 'Info'    },
};

function ToastItem({ toast, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = TOAST_CONFIG[toast.type] ?? TOAST_CONFIG.success;

  return (
    <div
      className={`toast toast--${toast.type ?? 'success'}`}
      role="alert"
      aria-live="polite"
    >
      <i className={`fa-solid ${cfg.icon} toast-icon`} aria-hidden="true" />

      <div className="toast-content">
        <span className="toast-message">{toast.message}</span>

        {/* Show expandable details for errors */}
        {toast.details && (
          <button
            type="button"
            className="toast-details-toggle"
            onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
          >
            {expanded ? 'Hide details' : 'Show details'}
            <i className={`fa-solid fa-chevron-${expanded ? 'up' : 'down'}`} style={{ marginLeft: 4, fontSize: 10 }} />
          </button>
        )}

        {expanded && toast.details && (
          <pre className="toast-details">{
            typeof toast.details === 'string'
              ? toast.details
              : JSON.stringify(toast.details, null, 2)
          }</pre>
        )}
      </div>

      <button
        type="button"
        className="toast-close"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  );
}

export default function Toast() {
  const { toasts, dismissToast } = useUI();
  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
