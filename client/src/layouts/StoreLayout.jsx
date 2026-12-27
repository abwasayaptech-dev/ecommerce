import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function StoreLayout() {
  const { itemCount, settings } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const announcement =
    settings.announcementText?.trim() ||
    'Free Express Shipping on Orders Above PKR 5,000 • Cash on Delivery & EasyPaisa Available';

  return (
    <div className="d-flex flex-column min-vh-100" style={{ backgroundColor: '#ffffff' }}>
      {/* Top Announcement Bar */}
      <div
        className="text-center text-white py-2 px-3 small fw-medium"
        style={{ backgroundColor: 'var(--hb-accent-hover)', fontSize: '0.8rem' }}
      >
        {announcement}
      </div>

      {/* Store Navbar */}
      <header
        className="sticky-top bg-white border-bottom"
        style={{ borderColor: 'var(--hb-border)', zIndex: 1020 }}
      >
        <div className="container py-2 py-lg-3">
          <div className="d-flex align-items-center justify-content-between">
            {/* Mobile Menu Toggle */}
            <button
              type="button"
              className="btn btn-sm btn-hb-outline d-lg-none"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
            >
              <i className={`bi ${menuOpen ? 'bi-x-lg' : 'bi-list'} fs-5`} />
            </button>

            {/* Brand Logo (Pink Cursive) */}
            <Link to="/" className="text-decoration-none">
              <span
                className="hb-cursive fs-1 lh-1"
                style={{ color: 'var(--hb-accent-hover)' }}
              >
                Hello Barbies
              </span>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="d-none d-lg-flex align-items-center gap-4">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `hb-store-navlink ${isActive ? 'active' : ''}`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  `hb-store-navlink ${isActive ? 'active' : ''}`
                }
              >
                Shop
              </NavLink>
              <NavLink
                to="/track-order"
                className={({ isActive }) =>
                  `hb-store-navlink ${isActive ? 'active' : ''}`
                }
              >
                Track Order
              </NavLink>
            </nav>

            {/* Cart Icon */}
            <Link
              to="/cart"
              className="btn btn-hb-outline rounded-pill px-3 py-2 position-relative d-inline-flex align-items-center gap-2"
              aria-label="Shopping Cart"
            >
              <i className="bi bi-bag-heart fs-5" style={{ color: 'var(--hb-accent-hover)' }} />
              <span className="d-none d-sm-inline small fw-semibold">Bag</span>
              {itemCount > 0 && (
                <span
                  className="badge rounded-pill text-white"
                  style={{ backgroundColor: 'var(--hb-accent-hover)' }}
                >
                  {itemCount}
                </span>
              )}
            </Link>
          </div>

          {/* Mobile Nav Dropdown */}
          {menuOpen && (
            <nav className="d-lg-none pt-3 pb-2 border-top mt-2 d-flex flex-column gap-2">
              <NavLink
                to="/"
                end
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `hb-store-navlink py-1 ${isActive ? 'active' : ''}`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/shop"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `hb-store-navlink py-1 ${isActive ? 'active' : ''}`
                }
              >
                Shop
              </NavLink>
              <NavLink
                to="/track-order"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `hb-store-navlink py-1 ${isActive ? 'active' : ''}`
                }
              >
                Track Order
              </NavLink>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow-1">
        <Outlet />
      </main>

      {/* Store Footer */}
      <footer
        className="border-top mt-5 pt-5 pb-4"
        style={{ backgroundColor: 'var(--hb-blush-50)', borderColor: 'var(--hb-border)' }}
      >
        <div className="container">
          <div className="row g-4">
            <div className="col-12 col-md-4">
              <div
                className="hb-cursive fs-2 mb-2"
                style={{ color: 'var(--hb-accent-hover)' }}
              >
                Hello Barbies
              </div>
              <p className="text-muted small mb-2">
                Feminine Pakistani pret, festive wear, and everyday elegance crafted for the modern wardrobe.
              </p>
              <p className="text-muted small mb-0">
                <i className="bi bi-whatsapp me-2 text-success" />
                WhatsApp: <strong>{settings.whatsappNumber || '03XX-XXXXXXX'}</strong>
              </p>
            </div>

            <div className="col-6 col-md-2">
              <h4 className="hb-serif h6 fw-bold mb-3">Quick Links</h4>
              <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
                <li>
                  <Link to="/" className="text-decoration-none text-muted">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/shop" className="text-decoration-none text-muted">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link to="/track-order" className="text-decoration-none text-muted">
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className="text-decoration-none text-muted">
                    Shopping Bag
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-6 col-md-3">
              <h4 className="hb-serif h6 fw-bold mb-3">Payment &amp; Delivery</h4>
              <p className="text-muted small mb-1">
                <strong>Cash on Delivery</strong> nationwide across Pakistan.
              </p>
              <p className="text-muted small mb-1">
                <strong>EasyPaisa:</strong> {settings.easypaisaNumber || '03XX-XXXXXXX'}
              </p>
              <p className="text-muted small mb-0">
                Account: {settings.easypaisaName || 'Hello Barbies'}
              </p>
            </div>

            <div className="col-12 col-md-3">
              <h4 className="hb-serif h6 fw-bold mb-3">Return &amp; Exchange</h4>
              <p className="text-muted small mb-0">
                {settings.returnPolicyText?.trim() ||
                  '7-day easy exchange on unworn items with original tags. Contact us on WhatsApp for assistance.'}
              </p>
            </div>
          </div>

          <hr className="my-4" style={{ borderColor: 'var(--hb-border)' }} />

          <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 small text-muted">
            <span>&copy; {new Date().getFullYear()} Hello Barbies. All rights reserved.</span>
            <span>Nationwide Delivery: PKR {settings.deliveryCharges ?? 299}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
