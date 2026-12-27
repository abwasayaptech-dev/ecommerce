import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAdminBlacklist,
  addAdminBlacklist,
  removeAdminBlacklist,
} from '../services/blacklistService';
import ConfirmModal from '../components/ConfirmModal';

export default function BlacklistPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Add form state
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [adding, setAdding] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBlacklist = async () => {
    setLoading(true);
    try {
      const data = await getAdminBlacklist();
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to load blacklist.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlacklist();
  }, []);

  const filteredEntries = useMemo(() => {
    const q = search.trim();
    if (!q) return entries;
    const digits = q.replace(/\D/g, '');
    return entries.filter(
      (item) =>
        item.phone?.includes(q) || (digits.length > 0 && item.phone?.includes(digits))
    );
  }, [entries, search]);

  const validate = () => {
    const errors = {};
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) {
      errors.phone = 'Phone number is required.';
    } else if (!/^\d{11}$/.test(cleanPhone)) {
      errors.phone = 'Phone number must be exactly 11 digits (03XXXXXXXXX).';
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      errors.reason = 'Reason is required.';
    } else if (trimmedReason.length < 2) {
      errors.reason = 'Reason must be at least 2 characters.';
    }
    return errors;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const cleanPhone = phone.replace(/\D/g, '');
    setAdding(true);
    try {
      const created = await addAdminBlacklist({
        phone: cleanPhone,
        reason: reason.trim(),
      });
      setEntries((prev) => [
        { ...created, addedBy: created.addedBy || { name: user?.name || 'Admin' } },
        ...prev,
      ]);
      setPhone('');
      setReason('');
      setAlert({
        type: 'success',
        message: `Phone number ${cleanPhone} added to blacklist.`,
      });
    } catch (err) {
      setAlert({
        type: 'danger',
        message:
          err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to add phone number to blacklist.',
      });
    } finally {
      setAdding(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeAdminBlacklist(deleteTarget._id);
      setEntries((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setAlert({
        type: 'success',
        message: `Phone number ${deleteTarget.phone} removed from blacklist.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to remove blacklist entry.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="container-fluid px-0">
      <div className="mb-4">
        <h2 className="hb-serif h4 fw-bold mb-1">Phone Blacklist</h2>
        <p className="text-muted small mb-0">
          Block phone numbers restricted from placing orders on the storefront.
        </p>
      </div>

      {alert.message && (
        <div
          className={`alert alert-${alert.type} alert-dismissible fade show rounded-3 small`}
          role="alert"
        >
          {alert.message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert({ type: '', message: '' })}
            aria-label="Close"
          />
        </div>
      )}

      {/* Add Blacklist Number Form */}
      <div className="hb-card p-3 p-sm-4 mb-4">
        <h3 className="hb-serif h6 fw-bold mb-3">Block a Phone Number</h3>
        <form onSubmit={handleAdd} noValidate className="row g-3 align-items-start">
          <div className="col-12 col-md-4">
            <label htmlFor="bl-phone" className="form-label small fw-semibold">
              Phone Number (11 digits) <span className="text-danger">*</span>
            </label>
            <input
              id="bl-phone"
              type="tel"
              maxLength={14}
              className={`form-control hb-input ${fieldErrors.phone ? 'is-invalid' : ''}`}
              placeholder="03001234567"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 11));
                clearFieldError('phone');
              }}
            />
            {fieldErrors.phone && (
              <div className="text-danger small mt-1">{fieldErrors.phone}</div>
            )}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="bl-reason" className="form-label small fw-semibold">
              Reason <span className="text-danger">*</span>
            </label>
            <input
              id="bl-reason"
              type="text"
              className={`form-control hb-input ${fieldErrors.reason ? 'is-invalid' : ''}`}
              placeholder="e.g. Repeated fake COD orders / refused parcel"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                clearFieldError('reason');
              }}
            />
            {fieldErrors.reason && (
              <div className="text-danger small mt-1">{fieldErrors.reason}</div>
            )}
          </div>
          <div className="col-12 col-md-2">
            <label className="form-label small fw-semibold d-none d-md-block invisible">
              Submit
            </label>
            <button
              type="submit"
              disabled={adding}
              className="btn btn-hb-primary w-100 rounded-pill py-2"
            >
              {adding ? 'Adding...' : 'Block Number'}
            </button>
          </div>
        </form>
      </div>

      {/* Search */}
      <div className="hb-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-search" />
              </span>
              <input
                type="text"
                className="form-control border-start-0 hb-input"
                placeholder="Search blacklisted phone number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-6 text-md-end text-muted small">
            {filteredEntries.length} blocked number{filteredEntries.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Blacklist Table */}
      <div className="hb-card overflow-hidden">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading blacklist...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-5 text-center">
            <div className="hb-stat-icon mx-auto mb-3">
              <i className="bi bi-shield-check" />
            </div>
            <h3 className="hb-serif h5 fw-bold mb-1">
              {entries.length === 0 ? 'No Blacklisted Numbers' : 'No Matching Numbers'}
            </h3>
            <p className="text-muted small mb-0">
              {entries.length === 0
                ? 'Blocked phone numbers will appear here.'
                : 'Try searching with a different phone number.'}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: 'var(--hb-blush-50)' }}>
                <tr className="small text-muted text-uppercase">
                  <th className="ps-4 py-3">Phone</th>
                  <th className="py-3">Reason</th>
                  <th className="py-3">Added By</th>
                  <th className="py-3">Date Added</th>
                  <th className="pe-4 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => (
                  <tr key={entry._id}>
                    <td className="ps-4 py-3 fw-semibold">{entry.phone}</td>
                    <td className="small text-muted">{entry.reason || '—'}</td>
                    <td className="small">
                      {typeof entry.addedBy === 'object'
                        ? entry.addedBy?.name || entry.addedBy?.email || 'Admin'
                        : 'Admin'}
                    </td>
                    <td className="small text-muted">{formatDate(entry.createdAt)}</td>
                    <td className="pe-4 text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-pill px-3"
                        onClick={() => setDeleteTarget(entry)}
                      >
                        <i className="bi bi-trash me-1" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Remove from Blacklist"
        message={`Allow phone number ${deleteTarget?.phone} to place orders again?`}
        confirmText="Remove"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
