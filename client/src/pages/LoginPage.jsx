import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const from = location.state?.from?.pathname || '/dashboard';

  if (!loading && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      const apiMessage =
        err.response?.data?.errors?.[0]?.message ||
        err.response?.data?.message ||
        err.message ||
        'Unable to sign in. Please check your credentials.';
      setError(apiMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hb-login-wrapper d-flex align-items-center justify-content-center p-3 p-sm-4">
      <div className="hb-login-card p-4 p-sm-5">
        <div className="text-center mb-4">
          <span className="hb-brand-badge mb-3">
            <i className="bi bi-stars" />
            Admin Portal
          </span>
          <h1 className="hb-serif fw-bold h2 mb-1" style={{ color: 'var(--hb-accent-hover)' }}>
            Hello Barbies
          </h1>
          <p className="text-muted small mb-0">
            Sign in to manage your boutique collections, orders, and store settings.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger py-2 px-3 small d-flex align-items-center gap-2 rounded-3" role="alert">
            <i className="bi bi-exclamation-circle-fill flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="admin-email" className="form-label small fw-semibold">
              Email Address <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-envelope" />
              </span>
              <input
                id="admin-email"
                type="email"
                className={`form-control border-start-0 hb-input ${
                  fieldErrors.email ? 'is-invalid' : ''
                }`}
                placeholder="admin@hellobarbies.pk"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                autoComplete="email"
              />
            </div>
            {fieldErrors.email && (
              <div className="text-danger small mt-1">{fieldErrors.email}</div>
            )}
          </div>

          <div className="mb-4">
            <label htmlFor="admin-password" className="form-label small fw-semibold">
              Password <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-lock" />
              </span>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                className={`form-control border-start-0 border-end-0 hb-input ${
                  fieldErrors.password ? 'is-invalid' : ''
                }`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="input-group-text bg-white border-start-0 text-muted"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
            {fieldErrors.password && (
              <div className="text-danger small mt-1">{fieldErrors.password}</div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-hb-primary w-100 py-2 rounded-3 d-flex align-items-center justify-content-center gap-2"
          >
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <i className="bi bi-arrow-right" />
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-4 pt-3 border-top" style={{ borderColor: 'var(--hb-border)' }}>
          <p className="text-muted mb-0" style={{ fontSize: '0.78rem' }}>
            Protected Admin Area &bull; Hello Barbies Boutique
          </p>
        </div>
      </div>
    </div>
  );
}
