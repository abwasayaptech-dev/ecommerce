import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAdminOrders } from '../services/orderService';
import { getAdminProducts } from '../services/productService';
import { getAdminCategories } from '../services/categoryService';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeProducts: 0,
    totalProducts: 0,
    categoriesCount: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError('');
      try {
        const [ordersRes, productsRes, categoriesRes] = await Promise.allSettled([
          getAdminOrders(),
          getAdminProducts(),
          getAdminCategories(),
        ]);

        const failed = [];
        if (ordersRes.status === 'rejected') failed.push('orders');
        if (productsRes.status === 'rejected') failed.push('products');
        if (categoriesRes.status === 'rejected') failed.push('categories');
        if (failed.length > 0) {
          setError(`Failed to load live stats for: ${failed.join(', ')}.`);
        }

        const orders =
          ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)
            ? ordersRes.value
            : [];
        const products =
          productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)
            ? productsRes.value
            : [];
        const categories =
          categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value)
            ? categoriesRes.value
            : [];

        const activeProducts = products.filter((p) => p.isActive).length;
        const revenue = orders
          .filter((o) => o.orderStatus !== 'Returned')
          .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

        setStats({
          totalOrders: orders.length,
          activeProducts,
          totalProducts: products.length,
          categoriesCount: categories.length,
          totalRevenue: revenue,
        });
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const statCards = [
    {
      title: 'Total Orders',
      value: loading ? '...' : String(stats.totalOrders),
      subtitle: 'All customer orders',
      icon: 'bi-receipt',
      to: '/orders',
    },
    {
      title: 'Active Products',
      value: loading ? '...' : String(stats.activeProducts),
      subtitle: `${stats.totalProducts} total in catalog`,
      icon: 'bi-bag-heart',
      to: '/products',
    },
    {
      title: 'Categories',
      value: loading ? '...' : String(stats.categoriesCount),
      subtitle: 'Storefront collections',
      icon: 'bi-tags',
      to: '/categories',
    },
    {
      title: 'Total Revenue',
      value: loading ? '...' : `PKR ${stats.totalRevenue.toLocaleString()}`,
      subtitle: 'Excludes returned orders',
      icon: 'bi-cash-coin',
      to: '/orders',
    },
  ];

  return (
    <div className="container-fluid px-0">
      {/* Welcome Banner */}
      <div className="hb-card p-3 p-sm-4 mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <span className="hb-brand-badge mb-2">
              <i className="bi bi-sparkles" />
              Boutique Overview
            </span>
            <h2 className="hb-serif h4 fw-bold mb-1">
              Welcome back, {user?.name || 'Admin'}
            </h2>
            <p className="text-muted small mb-0">
              Manage your Hello Barbies collections, products, media uploads, and live catalog from one place.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/products/new" className="btn btn-hb-primary btn-sm rounded-pill px-3 py-2">
              <i className="bi bi-plus-lg me-1" />
              Add Product
            </Link>
            <Link to="/categories" className="btn btn-hb-outline btn-sm rounded-pill px-3 py-2">
              <i className="bi bi-tags me-1" />
              Categories
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning alert-dismissible fade show rounded-3 small" role="alert">
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError('')}
            aria-label="Close"
          />
        </div>
      )}

      {/* Live Stat Cards */}
      <div className="row g-3 mb-4">
        {statCards.map((stat) => (
          <div key={stat.title} className="col-12 col-sm-6 col-xl-3">
            <Link to={stat.to} className="text-decoration-none text-reset">
              <div className="hb-card p-3 h-100 d-flex align-items-center gap-3">
                <div className="hb-stat-icon flex-shrink-0">
                  <i className={`bi ${stat.icon}`} />
                </div>
                <div className="min-w-0">
                  <div className="text-muted small fw-medium">{stat.title}</div>
                  <div className="hb-serif fs-4 fw-bold lh-sm my-1">{stat.value}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {stat.subtitle}
                  </div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Quick Info */}
      <div className="hb-card p-3 p-sm-4">
        <h3 className="hb-serif h6 fw-bold mb-2">All Admin Modules Live</h3>
        <p className="text-muted small mb-0">
          Manage <strong>Categories</strong>, <strong>Products</strong> (with Cloudinary media), <strong>Orders</strong>, <strong>Store Settings</strong>, and <strong>Phone Blacklist</strong> directly from the sidebar.
        </p>
      </div>
    </div>
  );
}
