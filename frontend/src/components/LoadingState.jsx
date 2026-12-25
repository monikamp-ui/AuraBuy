export function LoadingState({ message = "Loading AuraBuy..." }) {
  return (
    <div className="loading-state">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3 style={{ fontSize: "1.45rem", marginBottom: "8px" }}>{title}</h3>
      {description && (
        <p style={{ color: "var(--text-muted)", maxWidth: 420, margin: "0 auto 22px" }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
