export default function ConfirmModal({
  show,
  title = 'Confirm Action',
  message,
  confirmText = 'Delete',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!show) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(44, 30, 36, 0.45)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content hb-card border-0 p-2">
          <div className="modal-header border-0 pb-1">
            <h5 className="modal-title hb-serif fw-bold">{title}</h5>
            <button
              type="button"
              className="btn-close"
              onClick={onCancel}
              disabled={loading}
              aria-label="Close"
            />
          </div>
          <div className="modal-body text-muted small pt-1">{message}</div>
          <div className="modal-footer border-0 pt-2">
            <button
              type="button"
              className="btn btn-hb-outline btn-sm rounded-pill px-3"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-3 ${
                confirmVariant === 'danger' ? 'btn-danger' : 'btn-hb-primary'
              }`}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />
                  Working...
                </>
              ) : (
                confirmText
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
