export function BootScreen({ message, children }) {
  return (
    <div className="boot-screen">
      {message && <i className="fa-solid fa-spinner fa-spin boot-screen__icon" />}
      <p className="boot-screen__text">{message}</p>
      {children}
    </div>
  );
}

export function ConnectionErrorScreen({ onRetry, onOffline }) {
  return (
    <div className="boot-screen">
      <i className="fa-solid fa-plug-circle-xmark boot-screen__icon boot-screen__icon--error" />
      <h1 className="boot-screen__title">Cannot connect to server</h1>
      <p className="boot-screen__text">
        Start the API and frontend together:
      </p>
      <code className="boot-screen__code">npm run dev:all</code>
      <p className="boot-screen__hint">Demo login: ceo01@ayed.academy / Ayed123!</p>
      <div className="boot-screen__actions">
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          <i className="fa-solid fa-rotate-right" /> Retry
        </button>
        {onOffline && (
          <button type="button" className="btn btn-secondary" onClick={onOffline}>
            Continue to login
          </button>
        )}
      </div>
    </div>
  );
}
