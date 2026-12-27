export default function PlaceholderPage({ title, description, icon }) {
  return (
    <div className="hb-card p-5 text-center mx-auto" style={{ maxWidth: '640px' }}>
      <div className="hb-stat-icon mx-auto mb-3" style={{ width: '58px', height: '58px', fontSize: '1.5rem' }}>
        <i className={`bi ${icon}`} />
      </div>
      <h2 className="hb-serif h4 fw-bold mb-2">{title}</h2>
      <p className="text-muted small mb-3">{description}</p>
      <span className="hb-brand-badge">Coming in Phase 3</span>
    </div>
  );
}
