import { useState, useEffect } from 'react';
import { getAdminSettings, updateAdminSettings } from '../services/settingsService';

export default function SettingsPage() {
  const [form, setForm] = useState({
    easypaisaNumber: '',
    easypaisaName: '',
    whatsappNumber: '',
    deliveryCharges: 299,
    announcementText: '',
    returnPolicyText: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await getAdminSettings();
        if (data) {
          setForm({
            easypaisaNumber: data.easypaisaNumber || '',
            easypaisaName: data.easypaisaName || '',
            whatsappNumber: data.whatsappNumber || '',
            deliveryCharges: data.deliveryCharges ?? 299,
            announcementText: data.announcementText || '',
            returnPolicyText: data.returnPolicyText || '',
          });
        }
      } catch (err) {
        setAlert({
          type: 'danger',
          message: err.response?.data?.message || 'Failed to load store settings.',
        });
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  };

  const isValidPhoneOrPlaceholder = (value, allowPlaceholder = false) => {
    const trimmed = String(value || '').trim();
    if (!trimmed) return true;
    if (allowPlaceholder && /^03xx-xxxxxxx$/i.test(trimmed)) return true;
    const digits = trimmed.replace(/[\s-]/g, '');
    return /^\d{11}$/.test(digits);
  };

  const validate = () => {
    const errors = {};
    if (!isValidPhoneOrPlaceholder(form.easypaisaNumber, true)) {
      errors.easypaisaNumber = 'Enter an 11-digit number (e.g. 03001234567) or placeholder 03XX-XXXXXXX.';
    }
    if (!isValidPhoneOrPlaceholder(form.whatsappNumber, false)) {
      errors.whatsappNumber = 'WhatsApp number must be 11 digits (e.g. 03001234567).';
    }

    const rawCharges = String(form.deliveryCharges ?? '').trim();
    const charges = Number(rawCharges);
    if (rawCharges === '') {
      errors.deliveryCharges = 'Delivery charges are required.';
    } else if (Number.isNaN(charges) || charges < 0) {
      errors.deliveryCharges = 'Delivery charges must be 0 or greater.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', message: '' });

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const charges = Number(form.deliveryCharges);
    setSaving(true);
    try {
      const updated = await updateAdminSettings({
        ...form,
        deliveryCharges: charges,
      });
      setForm({
        easypaisaNumber: updated.easypaisaNumber || '',
        easypaisaName: updated.easypaisaName || '',
        whatsappNumber: updated.whatsappNumber || '',
        deliveryCharges: updated.deliveryCharges ?? 299,
        announcementText: updated.announcementText || '',
        returnPolicyText: updated.returnPolicyText || '',
      });
      setAlert({ type: 'success', message: 'Store settings saved successfully.' });
    } catch (err) {
      setAlert({
        type: 'danger',
        message:
          err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to save store settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-fluid px-0 w-100" style={{ maxWidth: '820px' }}>
      <div className="mb-4">
        <h2 className="hb-serif h4 fw-bold mb-1">Store Settings</h2>
        <p className="text-muted small mb-0">
          Configure EasyPaisa details, WhatsApp contact, delivery charges, and customer-facing store copy.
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

      <div className="hb-card p-3 p-sm-4">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading settings...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h3 className="hb-serif h6 fw-bold mb-3">Payment &amp; Contact</h3>
            <div className="row g-3 mb-4">
              <div className="col-12 col-sm-6">
                <label htmlFor="set-ep-num" className="form-label small fw-semibold">
                  EasyPaisa Account Number
                </label>
                <input
                  id="set-ep-num"
                  type="text"
                  className={`form-control hb-input ${
                    fieldErrors.easypaisaNumber ? 'is-invalid' : ''
                  }`}
                  placeholder="03XX-XXXXXXX"
                  value={form.easypaisaNumber}
                  onChange={(e) => handleChange('easypaisaNumber', e.target.value)}
                />
                {fieldErrors.easypaisaNumber && (
                  <div className="text-danger small mt-1">{fieldErrors.easypaisaNumber}</div>
                )}
              </div>

              <div className="col-12 col-sm-6">
                <label htmlFor="set-ep-name" className="form-label small fw-semibold">
                  EasyPaisa Account Name
                </label>
                <input
                  id="set-ep-name"
                  type="text"
                  className="form-control hb-input"
                  placeholder="Account Name"
                  value={form.easypaisaName}
                  onChange={(e) => handleChange('easypaisaName', e.target.value)}
                />
              </div>

              <div className="col-12 col-sm-6">
                <label htmlFor="set-wa" className="form-label small fw-semibold">
                  WhatsApp Support Number
                </label>
                <input
                  id="set-wa"
                  type="text"
                  className={`form-control hb-input ${
                    fieldErrors.whatsappNumber ? 'is-invalid' : ''
                  }`}
                  placeholder="03XX-XXXXXXX"
                  value={form.whatsappNumber}
                  onChange={(e) => handleChange('whatsappNumber', e.target.value)}
                />
                {fieldErrors.whatsappNumber && (
                  <div className="text-danger small mt-1">{fieldErrors.whatsappNumber}</div>
                )}
              </div>

              <div className="col-12 col-sm-6">
                <label htmlFor="set-del" className="form-label small fw-semibold">
                  Delivery Charges (PKR) <span className="text-danger">*</span>
                </label>
                <input
                  id="set-del"
                  type="number"
                  step="1"
                  className={`form-control hb-input ${
                    fieldErrors.deliveryCharges ? 'is-invalid' : ''
                  }`}
                  value={form.deliveryCharges}
                  onChange={(e) => handleChange('deliveryCharges', e.target.value)}
                />
                {fieldErrors.deliveryCharges && (
                  <div className="text-danger small mt-1">{fieldErrors.deliveryCharges}</div>
                )}
              </div>
            </div>

            <hr style={{ borderColor: 'var(--hb-border)' }} />

            <h3 className="hb-serif h6 fw-bold mb-3 mt-4">Storefront Copy</h3>
            <div className="mb-3">
              <label htmlFor="set-ann" className="form-label small fw-semibold">
                Top Announcement Bar Text
              </label>
              <input
                id="set-ann"
                type="text"
                className="form-control hb-input"
                placeholder="e.g. Free Express Shipping on Orders Above PKR 5,000!"
                value={form.announcementText}
                onChange={(e) => handleChange('announcementText', e.target.value)}
              />
            </div>

            <div className="mb-4">
              <label htmlFor="set-ret" className="form-label small fw-semibold">
                Return &amp; Exchange Policy Text (Footer)
              </label>
              <textarea
                id="set-ret"
                rows={4}
                className="form-control hb-input"
                placeholder="Describe your return & exchange policy shown in the storefront footer..."
                value={form.returnPolicyText}
                onChange={(e) => handleChange('returnPolicyText', e.target.value)}
              />
            </div>

            <div className="d-grid d-sm-inline-block">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-hb-primary rounded-pill px-4 py-2"
              >
                {saving ? 'Saving Settings...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
