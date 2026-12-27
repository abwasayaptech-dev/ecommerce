import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { to: '/products', label: 'Products', icon: 'bi-bag-heart' },
  { to: '/categories', label: 'Categories', icon: 'bi-tags' },
  { to: '/hero-slider', label: 'Hero Slider', icon: 'bi-images' },
  { to: '/orders', label: 'Orders', icon: 'bi-receipt' },
  { to: '/settings', label: 'Settings', icon: 'bi-sliders' },
  { to: '/change-password', label: 'Change Password', icon: 'bi-key' },
  { to: '/blacklist', label: 'Blacklist', icon: 'bi-shield-exclamation' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = currentNav ? currentNav.label : 'Admin Panel';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="hb-admin-shell">
      {/* Mobile backdrop */}
      <div
        className={`hb-sidebar-backdrop ${sidebarOpen ? 'show' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={`hb-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="hb-sidebar-brand d-flex align-items-center justify-content-between">
          <div>
            <div className="hb-serif fw-bold fs-5" style={{ color: 'var(--hb-accent-hover)' }}>
              Hello Barbies
            </div>
            <div className="text-muted" style={{ fontSize: '0.75rem', letterSpacing: '0.08em' }}>
              ADMIN STUDIO
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-hb-outline d-lg-none"
            onClick={closeSidebar}
            aria-label="Close navigation"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="p-3 flex-grow-1 overflow-auto">
          <div
            className="text-uppercase text-muted fw-semibold px-2 mb-2"
            style={{ fontSize: '0.7rem', letterSpacing: '0.08em' }}
          >
            Store Management
          </div>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeSidebar}
              className={({ isActive }) => `hb-nav-link ${isActive ? 'active' : ''}`}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-top" style={{ borderColor: 'var(--hb-border)' }}>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-hb-outline w-100 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2"
          >
            <i className="bi bi-box-arrow-right" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="hb-main-area">
        <header className="hb-topbar d-flex align-items-center justify-content-between gap-2 gap-sm-3">
          <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
            <button
              type="button"
              className="btn btn-hb-outline btn-sm d-lg-none flex-shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <div className="min-w-0">
              <h1 className="hb-serif h5 mb-0 fw-semibold text-truncate">{pageTitle}</h1>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <div className="hb-user-pill d-none d-sm-flex align-items-center gap-2">
              <i className="bi bi-person-circle" style={{ color: 'var(--hb-accent)' }} />
              <span className="fw-medium">{user?.name || 'Admin'}</span>
              <span className="text-muted small d-none d-md-inline">({user?.email})</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-sm btn-hb-outline rounded-pill px-3"
              title="Sign Out"
            >
              <i className="bi bi-box-arrow-right me-1" />
              <span className="d-none d-sm-inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="hb-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
