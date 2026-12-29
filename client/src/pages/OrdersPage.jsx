import { useState, useEffect, useMemo } from 'react';
import { getAdminOrders, updateAdminOrder } from '../services/orderService';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Returned'];

const STATUS_BADGE = {
  Pending: 'text-bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Confirmed: 'text-bg-info-subtle text-info-emphasis border border-info-subtle',
  Dispatched: 'text-bg-primary-subtle text-primary-emphasis border border-primary-subtle',
  Delivered: 'text-bg-success-subtle text-success border border-success-subtle',
  Returned: 'text-bg-danger-subtle text-danger border border-danger-subtle',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Selected order modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editStatus, setEditStatus] = useState('Pending');
  const [editPaymentStatus, setEditPaymentStatus] = useState('Pending');
  const [editCourier, setEditCourier] = useState('');
  const [editTracking, setEditTracking] = useState('');
  const [saving, setSaving] = useState(false);
  const [modalAlert, setModalAlert] = useState({ type: '', message: '' });

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await getAdminOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to load orders.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const idQuery = q.replace(/^#/, '');
    const phoneQuery = q.replace(/\D/g, '');
    return orders.filter((order) => {
      const matchesStatus = !statusFilter || order.orderStatus === statusFilter;
      const matchesSearch =
        !q ||
        order._id?.toLowerCase().includes(idQuery) ||
        order.customerName?.toLowerCase().includes(q) ||
        order.phone?.toLowerCase().includes(q) ||
        (phoneQuery.length > 0 && order.phone?.includes(phoneQuery));
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, search]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setEditStatus(order.orderStatus || 'Pending');
    setEditPaymentStatus(order.paymentStatus || 'Pending');
    setEditCourier(order.courierName || '');
    setEditTracking(order.trackingNumber || '');
    setModalAlert({ type: '', message: '' });
  };

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setSaving(true);
    setAlert({ type: '', message: '' });
    setModalAlert({ type: '', message: '' });
    try {
      const updated = await updateAdminOrder(selectedOrder._id, {
        orderStatus: editStatus,
        paymentStatus: editPaymentStatus,
        courierName: editCourier.trim(),
        trackingNumber: editTracking.trim(),
      });

      setOrders((prev) =>
        prev.map((o) => (o._id === updated._id ? updated : o))
      );
      setSelectedOrder(updated);
      const successMsg = `Order #${updated._id.slice(-6).toUpperCase()} updated (${updated.orderStatus}, Payment: ${updated.paymentStatus}).`;
      setModalAlert({ type: 'success', message: successMsg });
      setAlert({ type: 'success', message: successMsg });
    } catch (err) {
      const errorMsg =
        err.response?.data?.errors?.[0]?.message ||
        err.response?.data?.message ||
        'Failed to update order.';
      setModalAlert({ type: 'danger', message: errorMsg });
      setAlert({ type: 'danger', message: errorMsg });
    } finally {
      setSaving(false);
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
      {/* Header */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="hb-serif h4 fw-bold mb-1">Orders</h2>
          <p className="text-muted small mb-0">
            Review customer COD &amp; EasyPaisa orders, update fulfillment status, and add tracking numbers.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-hb-outline btn-sm rounded-pill px-3"
          onClick={loadOrders}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-1" />
          Refresh
        </button>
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

      {/* Search & Status Filter */}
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
                placeholder="Search by customer name, phone, or Order ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select
              className="form-select hb-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by order status"
            >
              <option value="">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-2 text-md-end text-muted small">
            {filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="hb-card overflow-hidden">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-5 text-center">
            <div className="hb-stat-icon mx-auto mb-3">
              <i className="bi bi-receipt" />
            </div>
            <h3 className="hb-serif h5 fw-bold mb-1">
              {orders.length === 0 ? 'No Orders Yet' : 'No Matching Orders'}
            </h3>
            <p className="text-muted small mb-0">
              {orders.length === 0
                ? 'Customer orders placed on the storefront will appear here.'
                : 'Try adjusting your search or status filter.'}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: 'var(--hb-blush-50)' }}>
                <tr className="small text-muted text-uppercase">
                  <th className="ps-4 py-3">Order ID</th>
                  <th className="py-3">Customer</th>
                  <th className="py-3">Phone</th>
                  <th className="py-3 text-center">Items</th>
                  <th className="py-3">Total</th>
                  <th className="py-3">Payment</th>
                  <th className="py-3 text-center">Status</th>
                  <th className="py-3">Date</th>
                  <th className="pe-4 py-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const itemsCount = Array.isArray(order.items)
                    ? order.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0)
                    : 0;

                  return (
                    <tr
                      key={order._id}
                      onClick={() => openOrderModal(order)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="ps-4 py-3 small fw-semibold">
                        #{order._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="small fw-medium">{order.customerName}</td>
                      <td className="small text-muted">{order.phone}</td>
                      <td className="small text-center">{itemsCount}</td>
                      <td className="small fw-semibold">
                        PKR {Number(order.total).toLocaleString()}
                      </td>
                      <td className="small">
                        <span className="fw-medium">{order.paymentMethod}</span>
                        <span
                          className={`ms-1 badge rounded-pill ${
                            order.paymentStatus === 'Paid'
                              ? 'text-bg-success-subtle text-success'
                              : 'text-bg-light text-muted border'
                          }`}
                          style={{ fontSize: '0.68rem' }}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="text-center">
                        <span
                          className={`badge rounded-pill ${
                            STATUS_BADGE[order.orderStatus] || 'text-bg-light border'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="small text-muted">{formatDate(order.createdAt)}</td>
                      <td className="pe-4 text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-hb-outline rounded-pill px-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            openOrderModal(order);
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details & Status Update Modal */}
      {selectedOrder && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: 'rgba(44, 30, 36, 0.45)' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content hb-card border-0 p-2">
              <div className="modal-header border-0 pb-1">
                <div>
                  <h5 className="modal-title hb-serif fw-bold">
                    Order #{selectedOrder._id.slice(-6).toUpperCase()}
                  </h5>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    Full ID: {selectedOrder._id} &bull; {formatDate(selectedOrder.createdAt)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close"
                />
              </div>

              <div className="modal-body">
                {modalAlert.message && (
                  <div
                    className={`alert alert-${modalAlert.type} alert-dismissible fade show rounded-3 small`}
                    role="alert"
                  >
                    {modalAlert.message}
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setModalAlert({ type: '', message: '' })}
                      aria-label="Close"
                    />
                  </div>
                )}

                {/* Customer & Shipping Info */}
                <div
                  className="p-3 rounded-3 mb-3 small"
                  style={{
                    backgroundColor: 'var(--hb-blush-50)',
                    border: '1px solid var(--hb-border)',
                  }}
                >
                  <div className="row g-2">
                    <div className="col-12 col-sm-6">
                      <span className="text-muted d-block">Customer</span>
                      <span className="fw-semibold">
                        {selectedOrder.customerName} ({selectedOrder.phone})
                      </span>
                    </div>
                    <div className="col-12 col-sm-6">
                      <span className="text-muted d-block">City &amp; Area</span>
                      <span className="fw-semibold">
                        {selectedOrder.city}, {selectedOrder.area}
                      </span>
                    </div>
                    <div className="col-12">
                      <span className="text-muted d-block">Street Address</span>
                      <span>{selectedOrder.address}</span>
                      {selectedOrder.landmark && (
                        <span className="text-muted"> (Near Famous Place: {selectedOrder.landmark})</span>
                      )}
                    </div>
                    {selectedOrder.notes && (
                      <div className="col-12">
                        <span className="text-muted d-block">Customer Notes</span>
                        <span>{selectedOrder.notes}</span>
                      </div>
                    )}
                    {selectedOrder.paymentMethod === 'EasyPaisa' && (
                      <div className="col-12">
                        <span className="text-muted d-block">EasyPaisa TID</span>
                        <span className="fw-semibold">
                          {selectedOrder.easypaisaTid || 'Not provided'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Items */}
                <h6 className="hb-serif fw-bold mb-2">Order Items</h6>
                <div className="table-responsive mb-3">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr className="small text-muted">
                        <th>Product</th>
                        <th>Size</th>
                        <th>Color</th>
                        <th className="text-center">Qty</th>
                        <th className="text-end">Price</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items?.map((item, idx) => (
                        <tr key={idx} className="small">
                          <td className="fw-medium">{item.productName}</td>
                          <td>{item.size}</td>
                          <td>
                            {item.color?.name ? (
                              <span className="d-inline-flex align-items-center gap-1">
                                {item.color.hex && (
                                  <span
                                    className="rounded-circle border d-inline-block"
                                    style={{
                                      width: '12px',
                                      height: '12px',
                                      backgroundColor: item.color.hex,
                                      borderColor: 'rgba(0,0,0,0.2)',
                                    }}
                                  />
                                )}
                                <span>{item.color.name}</span>
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className="text-center">{item.quantity}</td>
                          <td className="text-end">PKR {Number(item.price).toLocaleString()}</td>
                          <td className="text-end fw-semibold">
                            PKR {(item.price * item.quantity).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="d-flex flex-column align-items-end small mb-4">
                  <div>
                    Subtotal:{' '}
                    <strong>PKR {Number(selectedOrder.subtotal).toLocaleString()}</strong>
                  </div>
                  <div>
                    Delivery:{' '}
                    <strong>PKR {Number(selectedOrder.deliveryCharges).toLocaleString()}</strong>
                  </div>
                  <div className="fs-6 mt-1" style={{ color: 'var(--hb-accent-hover)' }}>
                    Total: <strong>PKR {Number(selectedOrder.total).toLocaleString()}</strong>
                  </div>
                </div>

                {/* Update Status Form */}
                <form
                  onSubmit={handleSaveOrder}
                  className="border-top pt-3"
                  style={{ borderColor: 'var(--hb-border)' }}
                >
                  <h6 className="hb-serif fw-bold mb-3">Update Order Status &amp; Tracking</h6>
                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold">Order Status</label>
                      <select
                        className="form-select form-select-sm hb-input"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold">
                        Payment Status
                        {selectedOrder.paymentMethod === 'EasyPaisa' && (
                          <span className="text-muted fw-normal"> (EasyPaisa)</span>
                        )}
                      </label>
                      <select
                        className="form-select form-select-sm hb-input"
                        value={editPaymentStatus}
                        onChange={(e) => setEditPaymentStatus(e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                      </select>
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold">
                        Courier Name (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm hb-input"
                        placeholder="e.g. TCS, Leopards, Trax"
                        value={editCourier}
                        onChange={(e) => setEditCourier(e.target.value)}
                      />
                    </div>

                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-semibold">
                        Tracking Number (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm hb-input"
                        placeholder="e.g. 789456123"
                        value={editTracking}
                        onChange={(e) => setEditTracking(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="d-flex justify-content-end gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-hb-outline btn-sm rounded-pill px-3"
                      onClick={() => setSelectedOrder(null)}
                      disabled={saving}
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="btn btn-hb-primary btn-sm rounded-pill px-4"
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
