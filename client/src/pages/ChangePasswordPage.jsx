import { useMemo, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 12 characters', test: (pw) => pw.length >= 12 },
  { key: 'upper', label: 'At least 1 uppercase letter (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'At least 1 lowercase letter (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'At least 1 number (0–9)', test: (pw) => /\d/.test(pw) },
  { key: 'symbol', label: 'At least 1 symbol (e.g. !@#$%^&*)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

function getPasswordStrength(password) {
  if (!password) {
    return { score: 0, label: '', colorClass: '', percent: 0 };
  }

  const passedCount = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  const hasExtraLength = password.length >= 16;

  if (passedCount <= 2) {
    return { score: passedCount, label: 'Weak', colorClass: 'bg-danger', percent: 30 };
  }
  if (passedCount < PASSWORD_RULES.length) {
    return { score: passedCount, label: 'Medium', colorClass: 'bg-warning', percent: 65 };
  }
  return {
    score: hasExtraLength ? 6 : 5,
    label: 'Strong',
    colorClass: 'bg-success',
    percent: 100,
  };
}

export default function ChangePasswordPage() {
  const { user, updateToken } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const ruleStatus = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })),
    [newPassword]
  );

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

  const validate = () => {
    const errors = {};

    if (!currentPassword) {
      errors.currentPassword = 'Current password is required.';
    }

    if (!newPassword) {
      errors.newPassword = 'New password is required.';
    } else if (newPassword.length < 12) {
      errors.newPassword = 'New password must be at least 12 characters long.';
    } else if (!/[A-Z]/.test(newPassword)) {
      errors.newPassword = 'New password must contain at least 1 uppercase letter.';
    } else if (!/[a-z]/.test(newPassword)) {
      errors.newPassword = 'New password must contain at least 1 lowercase letter.';
    } else if (!/\d/.test(newPassword)) {
      errors.newPassword = 'New password must contain at least 1 number.';
    } else if (!/[^A-Za-z0-9]/.test(newPassword)) {
      errors.newPassword = 'New password must contain at least 1 symbol.';
    } else if (currentPassword && newPassword === currentPassword) {
      errors.newPassword = 'New password must be different from your current password.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password.';
    } else if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Confirm password must match new password.';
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

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (data?.token) {
        updateToken(data.token);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);

      setAlert({
        type: 'success',
        message:
          data?.message ||
          'Password changed successfully. Use your new password next time you sign in.',
      });
    } catch (err) {
      const apiMessage =
        err.response?.data?.errors?.[0]?.message ||
        err.response?.data?.message ||
        'Failed to change password. Please try again.';
      setAlert({ type: 'danger', message: apiMessage });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-fluid px-0" style={{ maxWidth: '640px' }}>
      <div className="mb-4">
        <h2 className="hb-serif h4 fw-bold mb-1">Change Password</h2>
        <p className="text-muted small mb-0">
          Update the admin password for <strong>{user?.email || 'your account'}</strong>. Other active sessions will be signed out automatically.
        </p>
      </div>

      {alert.message && (
        <div
          className={`alert alert-${alert.type} alert-dismissible fade show rounded-3 small d-flex align-items-center gap-2`}
          role="alert"
        >
          <i
            className={`bi ${
              alert.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-circle-fill'
            } flex-shrink-0`}
          />
          <span>{alert.message}</span>
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert({ type: '', message: '' })}
            aria-label="Close"
          />
        </div>
      )}

      <div className="hb-card p-3 p-sm-4">
        <form onSubmit={handleSubmit} noValidate>
          {/* Current Password */}
          <div className="mb-3">
            <label htmlFor="cp-current" className="form-label small fw-semibold">
              Current Password <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-lock" />
              </span>
              <input
                id="cp-current"
                type={showCurrent ? 'text' : 'password'}
                className={`form-control border-start-0 border-end-0 hb-input ${
                  fieldErrors.currentPassword ? 'is-invalid' : ''
                }`}
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  clearFieldError('currentPassword');
                }}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="input-group-text bg-white border-start-0 text-muted"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              >
                <i className={`bi ${showCurrent ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
            {fieldErrors.currentPassword && (
              <div className="text-danger small mt-1">{fieldErrors.currentPassword}</div>
            )}
          </div>

          <hr className="my-4" style={{ borderColor: 'var(--hb-border)' }} />

          {/* New Password */}
          <div className="mb-3">
            <label htmlFor="cp-new" className="form-label small fw-semibold">
              New Password <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-shield-lock" />
              </span>
              <input
                id="cp-new"
                type={showNew ? 'text' : 'password'}
                className={`form-control border-start-0 border-end-0 hb-input ${
                  fieldErrors.newPassword ? 'is-invalid' : ''
                }`}
                placeholder="Create a strong password (min 12 chars)"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  clearFieldError('newPassword');
                  if (confirmPassword && e.target.value === confirmPassword) {
                    clearFieldError('confirmPassword');
                  }
                }}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="input-group-text bg-white border-start-0 text-muted"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
              >
                <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
            {fieldErrors.newPassword && (
              <div className="text-danger small mt-1">{fieldErrors.newPassword}</div>
            )}

            {/* Password Strength Meter */}
            {newPassword && (
              <div className="mt-2">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="small text-muted">Password strength</span>
                  <span
                    className={`small fw-semibold ${
                      strength.label === 'Strong'
                        ? 'text-success'
                        : strength.label === 'Medium'
                          ? 'text-warning-emphasis'
                          : 'text-danger'
                    }`}
                  >
                    {strength.label}
                  </span>
                </div>
                <div className="progress" style={{ height: '6px', backgroundColor: 'var(--hb-blush-100)' }}>
                  <div
                    className={`progress-bar ${strength.colorClass}`}
                    role="progressbar"
                    style={{ width: `${strength.percent}%`, transition: 'width 0.2s ease' }}
                    aria-valuenow={strength.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>
              </div>
            )}

            {/* Requirements Checklist */}
            <div
              className="mt-3 p-3 rounded-3"
              style={{
                backgroundColor: 'var(--hb-blush-50)',
                border: '1px solid var(--hb-border)',
              }}
            >
              <div className="small fw-semibold mb-2" style={{ color: 'var(--hb-accent-hover)' }}>
                Password Requirements
              </div>
              <ul className="list-unstyled mb-0 d-flex flex-column gap-1 small">
                {ruleStatus.map((rule) => (
                  <li
                    key={rule.key}
                    className={`d-flex align-items-center gap-2 ${
                      rule.passed ? 'text-success' : 'text-muted'
                    }`}
                  >
                    <i className={`bi ${rule.passed ? 'bi-check-circle-fill' : 'bi-circle'}`} />
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Confirm New Password */}
          <div className="mb-4">
            <label htmlFor="cp-confirm" className="form-label small fw-semibold">
              Confirm New Password <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-check2-square" />
              </span>
              <input
                id="cp-confirm"
                type={showConfirm ? 'text' : 'password'}
                className={`form-control border-start-0 border-end-0 hb-input ${
                  fieldErrors.confirmPassword ? 'is-invalid' : ''
                }`}
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError('confirmPassword');
                }}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="input-group-text bg-white border-start-0 text-muted"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <div className="text-danger small mt-1">{fieldErrors.confirmPassword}</div>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-hb-outline rounded-pill px-4"
              disabled={submitting}
              onClick={() => {
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setFieldErrors({});
                setAlert({ type: '', message: '' });
              }}
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-hb-primary rounded-pill px-4 d-inline-flex align-items-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <i className="bi bi-key" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
