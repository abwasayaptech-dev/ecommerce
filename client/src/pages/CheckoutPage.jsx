import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { createPublicOrder, getPublicProductById } from '../services/publicService';

const getAvailableStock = (item) => {
  if (item.maxStock === undefined || item.maxStock === null || item.maxStock === '') {
    return 0;
  }
  const parsed = Number(item.maxStock);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

export default function CheckoutPage() {
  const { items, subtotal, deliveryCharges, total, settings, syncStock, clearCart } = useCart();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [easypaisaTid, setEasypaisaTid] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const productIdsKey = Array.from(new Set(items.map((item) => item.productId)))
    .sort()
    .join(',');

  useEffect(() => {
    if (!productIdsKey) return;
    let active = true;
    const ids = productIdsKey.split(',');

    const checkLiveStock = async () => {
      setCheckingStock(true);
      const productMap = {};

      await Promise.all(
        ids.map(async (productId) => {
          try {
            const product = await getPublicProductById(productId);
            productMap[productId] = product;
          } catch (err) {
            if (err.response?.status === 404) {
              productMap[productId] = null;
            }
          }
        })
      );

      if (!active) return;
      if (Object.keys(productMap).length > 0) {
        syncStock(productMap);
      }
      setCheckingStock(false);
    };

    checkLiveStock();
    return () => {
      active = false;
    };
  }, [productIdsKey, syncStock]);

  const hasStockIssue = items.some((item) => {
    const stock = getAvailableStock(item);
    const combinedQty = items
      .filter((entry) => entry.productId === item.productId && entry.size === item.size)
      .reduce((sum, entry) => sum + (Number(entry.quantity) || 0), 0);
    return stock <= 0 || combinedQty > stock;
  });

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  if (items.length === 0) {
    return (
      <div className="container py-5">
        <div className="hb-card p-5 text-center mx-auto" style={{ maxWidth: '520px' }}>
          <h1 className="hb-serif h4 fw-bold mb-2">No Items to Checkout</h1>
          <p className="text-muted small mb-4">
            Your shopping bag is currently empty. Add items before checking out.
          </p>
          <Link to="/shop" className="btn btn-hb-primary rounded-pill px-4 py-2">
            Browse Shop
          </Link>
        </div>
      </div>
    );
  }

  const validate = () => {
    const errors = {};
    if (!customerName.trim()) {
      errors.customerName = 'Full name is required.';
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) {
      errors.phone = 'Mobile number is required.';
    } else if (!/^\d{11}$/.test(cleanPhone)) {
      errors.phone = 'Please enter a valid 11-digit mobile number (e.g. 03001234567).';
    }

    if (!city.trim()) {
      errors.city = 'City is required.';
    }

    if (!area.trim()) {
      errors.area = 'Area / Sector is required.';
    }

    const trimmedAddress = address.trim();
    if (!trimmedAddress) {
      errors.address = 'Full street address is required.';
    } else if (trimmedAddress.length < 10) {
      errors.address = 'Please enter a complete address (at least 10 characters).';
    }

    const trimmedLandmark = landmark.trim();
    if (!trimmedLandmark) {
      errors.landmark = 'Near famous place is required.';
    } else if (trimmedLandmark.length < 3) {
      errors.landmark = 'Please enter at least 3 characters for near famous place.';
    }

    if (paymentMethod === 'EasyPaisa' && !easypaisaTid.trim()) {
      errors.easypaisaTid = 'Please enter your EasyPaisa Transaction ID (TID).';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (hasStockIssue) {
      setError(
        'Some items in your bag exceed current available stock. Please update your shopping bag before placing the order.'
      );
      return;
    }

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const cleanPhone = phone.replace(/\D/g, '');

    const payload = {
      customerName: customerName.trim(),
      phone: cleanPhone,
      city: city.trim(),
      area: area.trim(),
      address: address.trim(),
      landmark: landmark.trim(),
      paymentMethod,
      easypaisaTid: paymentMethod === 'EasyPaisa' ? easypaisaTid.trim() : '',
      notes: notes.trim(),
      items: items.map((item) => ({
        product: item.productId,
        size: item.size,
        ...(item.color?.name ? { color: { name: item.color.name, hex: item.color.hex || '' } } : {}),
        quantity: item.quantity,
      })),
    };

    setSubmitting(true);
    try {
      const createdOrder = await createPublicOrder(payload);
      clearCart();
      navigate('/order-success', {
        replace: true,
        state: { order: createdOrder },
      });
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Unable to place order. Please review your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4 py-lg-5">
      <h1 className="hb-serif h2 fw-bold mb-4">Guest Checkout</h1>

      {hasStockIssue && (
        <div
          className="alert alert-danger rounded-3 small d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4"
          role="alert"
        >
          <span>
            <i className="bi bi-exclamation-triangle-fill me-2" />
            One or more items in your bag exceed available stock. Please adjust your bag to continue.
          </span>
          <Link to="/cart" className="fw-bold text-danger text-decoration-none">
            Adjust Shopping Bag &rarr;
          </Link>
        </div>
      )}

      {error && (
        <div className="alert alert-danger rounded-3 small d-flex align-items-center gap-2 mb-4" role="alert">
          <i className="bi bi-exclamation-circle-fill" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-4">
          {/* Customer Details & Payment */}
          <div className="col-12 col-lg-7">
            <div className="hb-card p-3 p-sm-4 mb-4">
              <h2 className="hb-serif h5 fw-bold mb-3">Delivery Information</h2>

              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label htmlFor="co-name" className="form-label small fw-semibold">
                    Full Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    className={`form-control hb-input ${
                      fieldErrors.customerName ? 'is-invalid' : ''
                    }`}
                    placeholder="Ayesha Khan"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      clearFieldError('customerName');
                    }}
                  />
                  {fieldErrors.customerName && (
                    <div className="text-danger small mt-1">{fieldErrors.customerName}</div>
                  )}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="co-phone" className="form-label small fw-semibold">
                    Mobile Number (11 digits) <span className="text-danger">*</span>
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    className={`form-control hb-input ${
                      fieldErrors.phone ? 'is-invalid' : ''
                    }`}
                    placeholder="03001234567"
                    maxLength={14}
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

                <div className="col-12 col-sm-6">
                  <label htmlFor="co-city" className="form-label small fw-semibold">
                    City <span className="text-danger">*</span>
                  </label>
                  <input
                    id="co-city"
                    type="text"
                    className={`form-control hb-input ${
                      fieldErrors.city ? 'is-invalid' : ''
                    }`}
                    placeholder="Lahore"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      clearFieldError('city');
                    }}
                  />
                  {fieldErrors.city && (
                    <div className="text-danger small mt-1">{fieldErrors.city}</div>
                  )}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="co-area" className="form-label small fw-semibold">
                    Area / Sector <span className="text-danger">*</span>
                  </label>
                  <input
                    id="co-area"
                    type="text"
                    className={`form-control hb-input ${
                      fieldErrors.area ? 'is-invalid' : ''
                    }`}
                    placeholder="DHA Phase 5"
                    value={area}
                    onChange={(e) => {
                      setArea(e.target.value);
                      clearFieldError('area');
                    }}
                  />
                  {fieldErrors.area && (
                    <div className="text-danger small mt-1">{fieldErrors.area}</div>
                  )}
                </div>

                <div className="col-12">
                  <label htmlFor="co-address" className="form-label small fw-semibold">
                    Full Street Address <span className="text-danger">*</span>
                  </label>
                  <textarea
                    id="co-address"
                    rows={2}
                    className={`form-control hb-input ${
                      fieldErrors.address ? 'is-invalid' : ''
                    }`}
                    placeholder="House #, Street #, Block..."
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      clearFieldError('address');
                    }}
                  />
                  {fieldErrors.address && (
                    <div className="text-danger small mt-1">{fieldErrors.address}</div>
                  )}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="co-landmark" className="form-label small fw-semibold">
                    Near Famous Place <span className="text-danger">*</span>
                  </label>
                  <input
                    id="co-landmark"
                    type="text"
                    className={`form-control hb-input ${
                      fieldErrors.landmark ? 'is-invalid' : ''
                    }`}
                    placeholder="e.g. Near Main Market, Badi Masjid, Imtiaz Store"
                    value={landmark}
                    onChange={(e) => {
                      setLandmark(e.target.value);
                      clearFieldError('landmark');
                    }}
                  />
                  {fieldErrors.landmark && (
                    <div className="text-danger small mt-1">{fieldErrors.landmark}</div>
                  )}
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="co-notes" className="form-label small fw-semibold">
                    Order Notes (Optional)
                  </label>
                  <input
                    id="co-notes"
                    type="text"
                    className="form-control hb-input"
                    placeholder="Call before delivery"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="hb-card p-4">
              <h2 className="hb-serif h5 fw-bold mb-3">Payment Method</h2>

              <div className="d-flex flex-column gap-3">
                <label
                  className={`p-3 rounded-3 border d-flex align-items-start gap-3 ${
                    paymentMethod === 'COD' ? 'border-2' : ''
                  }`}
                  style={{
                    cursor: 'pointer',
                    borderColor:
                      paymentMethod === 'COD' ? 'var(--hb-accent)' : 'var(--hb-border)',
                    backgroundColor:
                      paymentMethod === 'COD' ? 'var(--hb-blush-50)' : '#ffffff',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => {
                      setPaymentMethod('COD');
                      clearFieldError('easypaisaTid');
                    }}
                    className="form-check-input mt-1"
                  />
                  <div>
                    <div className="fw-semibold">Cash on Delivery (COD)</div>
                    <div className="small text-muted">
                      Pay in cash when your parcel arrives at your doorstep.
                    </div>
                  </div>
                </label>

                <label
                  className={`p-3 rounded-3 border d-flex align-items-start gap-3 ${
                    paymentMethod === 'EasyPaisa' ? 'border-2' : ''
                  }`}
                  style={{
                    cursor: 'pointer',
                    borderColor:
                      paymentMethod === 'EasyPaisa'
                        ? 'var(--hb-accent)'
                        : 'var(--hb-border)',
                    backgroundColor:
                      paymentMethod === 'EasyPaisa' ? 'var(--hb-blush-50)' : '#ffffff',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="EasyPaisa"
                    checked={paymentMethod === 'EasyPaisa'}
                    onChange={() => setPaymentMethod('EasyPaisa')}
                    className="form-check-input mt-1"
                  />
                  <div className="w-100">
                    <div className="fw-semibold">EasyPaisa (Manual Transfer)</div>
                    <div className="small text-muted mb-2">
                      Send <strong>PKR {total.toLocaleString()}</strong> to EasyPaisa account{' '}
                      <strong>{settings.easypaisaNumber}</strong> ({settings.easypaisaName}), then enter your TID below.
                    </div>

                    {paymentMethod === 'EasyPaisa' && (
                      <div className="mt-2">
                        <input
                          type="text"
                          className={`form-control form-control-sm hb-input mb-1 ${
                            fieldErrors.easypaisaTid ? 'is-invalid' : ''
                          }`}
                          placeholder="Enter EasyPaisa Transaction ID (TID)"
                          value={easypaisaTid}
                          onChange={(e) => {
                            setEasypaisaTid(e.target.value);
                            clearFieldError('easypaisaTid');
                          }}
                        />
                        {fieldErrors.easypaisaTid && (
                          <div className="text-danger small mb-1">
                            {fieldErrors.easypaisaTid}
                          </div>
                        )}
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          You can also share your payment screenshot on WhatsApp ({settings.whatsappNumber}) after placing the order.
                        </div>
                      </div>
                    )}
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="col-12 col-lg-5">
            <div className="hb-card p-4">
              <h2 className="hb-serif h5 fw-bold mb-3">Order Summary</h2>

              <div className="d-flex flex-column gap-2 mb-3">
                {items.map((item) => {
                  const colorName = item.color?.name || '';
                  const colorHex = item.color?.hex || '';
                  return (
                    <div
                      key={`${item.productId}-${item.size}-${colorName.toLowerCase()}`}
                      className="d-flex justify-content-between align-items-center small"
                    >
                      <div>
                        <div className="fw-medium">{item.name}</div>
                        <div
                          className="text-muted d-flex flex-wrap align-items-center gap-1"
                          style={{ fontSize: '0.75rem' }}
                        >
                          <span>Size: {item.size}</span>
                          {colorName && (
                            <span className="d-inline-flex align-items-center gap-1">
                              &bull;
                              {colorHex && (
                                <span
                                  className="rounded-circle border d-inline-block"
                                  style={{
                                    width: '10px',
                                    height: '10px',
                                    backgroundColor: colorHex,
                                    borderColor: 'rgba(0,0,0,0.2)',
                                  }}
                                />
                              )}
                              <span>{colorName}</span>
                            </span>
                          )}
                          <span>&times; {item.quantity}</span>
                        </div>
                      </div>
                      <span className="fw-semibold">
                        PKR {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>

              <hr style={{ borderColor: 'var(--hb-border)' }} />

              <div className="d-flex justify-content-between small mb-2">
                <span className="text-muted">Subtotal</span>
                <span>PKR {subtotal.toLocaleString()}</span>
              </div>
              <div className="d-flex justify-content-between small mb-3">
                <span className="text-muted">Delivery Charges</span>
                <span>PKR {deliveryCharges.toLocaleString()}</span>
              </div>

              <div className="d-flex justify-content-between fw-bold fs-6 mb-4">
                <span>Total Payable</span>
                <span style={{ color: 'var(--hb-accent-hover)' }}>
                  PKR {total.toLocaleString()}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || checkingStock || hasStockIssue}
                className="btn btn-hb-primary w-100 rounded-pill py-2 fw-semibold"
              >
                {submitting
                  ? 'Placing Order...'
                  : checkingStock
                  ? 'Checking Stock...'
                  : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
