import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trackPublicOrders } from '../services/publicService';

const STATUS_BADGE = {
  Pending: 'text-bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Confirmed: 'text-bg-info-subtle text-info-emphasis border border-info-subtle',
  Dispatched: 'text-bg-primary-subtle text-primary-emphasis border border-primary-subtle',
  Delivered: 'text-bg-success-subtle text-success border border-success-subtle',
  Returned: 'text-bg-danger-subtle text-danger border border-danger-subtle',
};

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('query') || '';

  const [query, setQuery] = useState(initialQuery);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [searched, setSearched] = useState(false);

  const runSearch = async (searchText) => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      setFieldError('Please enter your Order ID or 11-digit phone number.');
      return;
    }

    setFieldError('');
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const data = await trackPublicOrders(trimmed);
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setOrders([]);
      setError(err.response?.data?.message || 'No matching order found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="container py-4 py-lg-5" style={{ maxWidth: '760px' }}>
      <div className="text-center mb-4">
        <h1 className="hb-serif h2 fw-bold mb-1">Track Your Order</h1>
        <p className="text-muted small mb-0">
          Enter your 11-digit mobile number (e.g. 03001234567) or your Order ID.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="hb-card p-3 p-md-4 mb-4">
        <div className="input-group">
          <input
            type="text"
            className={`form-control hb-input ${fieldError ? 'is-invalid' : ''}`}
            placeholder="03001234567 or Order ID..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (fieldError) setFieldError('');
            }}
          />
          <button
            type="submit"
            disabled={loading}
            className="btn btn-hb-primary px-4"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </div>
        {fieldError && (
          <div className="text-danger small mt-1">{fieldError}</div>
        )}
      </form>

      {error && (
        <div className="alert alert-warning rounded-3 small text-center" role="alert">
          {error}
        </div>
      )}

      {!loading && searched && orders.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => (
            <div key={order._id} className="hb-card p-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <div className="small text-muted">Order ID</div>
                  <div className="fw-bold small">{order._id}</div>
                </div>
                <span
                  className={`badge rounded-pill px-3 py-2 ${
                    STATUS_BADGE[order.orderStatus] || 'text-bg-light border'
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>

              <div className="row g-2 small mb-3">
                <div className="col-6 col-sm-4">
                  <span className="text-muted d-block">Customer</span>
                  <span className="fw-medium">{order.customerName}</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="text-muted d-block">City</span>
                  <span className="fw-medium">{order.city}</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="text-muted d-block">Payment</span>
                  <span className="fw-medium">
                    {order.paymentMethod} ({order.paymentStatus})
                  </span>
                </div>
              </div>

              {order.trackingNumber && (
                <div
                  className="p-2 px-3 rounded-3 small mb-3"
                  style={{ backgroundColor: 'var(--hb-blush-50)' }}
                >
                  <strong>Courier:</strong> {order.courierName || 'Assigned'} &bull;{' '}
                  <strong>Tracking #:</strong> {order.trackingNumber}
                </div>
              )}

              <div className="border-top pt-3" style={{ borderColor: 'var(--hb-border)' }}>
                {order.items?.map((item, idx) => (
                  <div key={idx} className="d-flex justify-content-between small mb-1">
                    <span className="d-inline-flex flex-wrap align-items-center gap-1">
                      <span>{item.productName}</span>
                      <span className="text-muted">
                        (Size {item.size}
                        {item.color?.name ? `, ${item.color.name}` : ''})
                      </span>
                      {item.color?.name && item.color?.hex && (
                        <span
                          className="rounded-circle border d-inline-block"
                          style={{
                            width: '10px',
                            height: '10px',
                            backgroundColor: item.color.hex,
                            borderColor: 'rgba(0,0,0,0.2)',
                          }}
                        />
                      )}
                      <span>&times; {item.quantity}</span>
                    </span>
                    <span className="fw-medium">
                      PKR {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
                <div className="d-flex justify-content-between fw-bold small pt-2 mt-2 border-top" style={{ borderColor: 'var(--hb-border)' }}>
                  <span>Total (incl. delivery)</span>
                  <span style={{ color: 'var(--hb-accent-hover)' }}>
                    PKR {Number(order.total).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
