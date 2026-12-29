import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function OrderSuccessPage() {
  const location = useLocation();
  const { settings } = useCart();
  const order = location.state?.order;

  if (!order) {
    return (
      <div className="container py-5">
        <div className="hb-card p-5 text-center mx-auto" style={{ maxWidth: '540px' }}>
          <h1 className="hb-serif h4 fw-bold mb-2">Order Confirmation</h1>
          <p className="text-muted small mb-4">
            If you just placed an order, you can track its status anytime using your phone number or Order ID.
          </p>
          <div className="d-flex justify-content-center gap-2">
            <Link to="/track-order" className="btn btn-hb-primary rounded-pill px-4">
              Track Order
            </Link>
            <Link to="/shop" className="btn btn-hb-outline rounded-pill px-4">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Format Pakistani WhatsApp number for wa.me link
  const formatWhatsAppNumber = (raw) => {
    const digits = (raw || '').replace(/\D/g, '');
    if (digits.startsWith('03')) {
      return `92${digits.slice(1)}`;
    }
    return digits || '923000000000';
  };

  const itemsText = (order.items || [])
    .map(
      (i) =>
        `- ${i.productName} (Size: ${i.size}${
          i.color?.name ? `, Color: ${i.color.name}` : ''
        }) x${i.quantity}`
    )
    .join('\n');

  const whatsappMessage = encodeURIComponent(
    `Assalam-o-Alaikum Hello Barbies!\nI would like to confirm my order:\nOrder ID: ${order._id}\nName: ${order.customerName}\nPhone: ${order.phone}\nCity: ${order.city}\nPayment: ${order.paymentMethod}\nTotal: PKR ${Number(order.total).toLocaleString()}\n\nItems:\n${itemsText}`
  );

  const whatsappUrl = `https://wa.me/${formatWhatsAppNumber(
    settings.whatsappNumber
  )}?text=${whatsappMessage}`;

  return (
    <div className="container py-5">
      <div className="hb-card p-4 p-md-5 mx-auto" style={{ maxWidth: '640px' }}>
        <div className="text-center mb-4">
          <div
            className="hb-stat-icon mx-auto mb-3"
            style={{ width: '64px', height: '64px', fontSize: '1.75rem' }}
          >
            <i className="bi bi-check2-circle" />
          </div>
          <h1 className="hb-serif h3 fw-bold mb-1">Thank You for Your Order!</h1>
          <p className="text-muted small mb-2">
            Your order has been received and is currently <strong>{order.orderStatus}</strong>.
          </p>
          <div
            className="d-inline-block px-3 py-1 rounded-pill small fw-semibold"
            style={{
              backgroundColor: 'var(--hb-blush-100)',
              color: 'var(--hb-accent-hover)',
            }}
          >
            Order ID: {order._id}
          </div>
        </div>

        <div
          className="p-3 rounded-3 mb-4 small"
          style={{ backgroundColor: 'var(--hb-blush-50)', border: '1px solid var(--hb-border)' }}
        >
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Customer</span>
            <span className="fw-semibold">{order.customerName} ({order.phone})</span>
          </div>
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Delivery City</span>
            <span className="fw-semibold">{order.city}</span>
          </div>
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Payment Method</span>
            <span className="fw-semibold">{order.paymentMethod}</span>
          </div>
          <div className="d-flex justify-content-between pt-2 mt-2 border-top" style={{ borderColor: 'var(--hb-border)' }}>
            <span className="fw-bold">Total Amount</span>
            <span className="fw-bold" style={{ color: 'var(--hb-accent-hover)' }}>
              PKR {Number(order.total).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-success rounded-pill px-4 py-2 d-inline-flex align-items-center justify-content-center gap-2"
          >
            <i className="bi bi-whatsapp" />
            <span>Confirm on WhatsApp</span>
          </a>
          <Link
            to={`/track-order?query=${order._id}`}
            className="btn btn-hb-primary rounded-pill px-4 py-2"
          >
            Track Order
          </Link>
          <Link to="/shop" className="btn btn-hb-outline rounded-pill px-4 py-2">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
