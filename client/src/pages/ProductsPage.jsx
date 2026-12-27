import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getAdminProducts, deleteProduct } from '../services/productService';
import { getAdminCategories } from '../services/categoryService';
import ConfirmModal from '../components/ConfirmModal';

export default function ProductsPage() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [alert, setAlert] = useState(() =>
    location.state?.message
      ? { type: 'success', message: location.state.message }
      : { type: '', message: '' }
  );

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [prodsData, catsData] = await Promise.all([
          getAdminProducts(),
          getAdminCategories(),
        ]);
        setProducts(Array.isArray(prodsData) ? prodsData : []);
        setCategories(Array.isArray(catsData) ? catsData : []);
      } catch (err) {
        setAlert({
          type: 'danger',
          message: err.response?.data?.message || 'Failed to load products.',
        });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const catId =
        typeof product.category === 'object' ? product.category?._id : product.category;
      const matchesCategory = !selectedCategory || catId === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        product.name?.toLowerCase().includes(q) ||
        (Array.isArray(product.tags) &&
          product.tags.some((t) => t.toLowerCase().includes(q)));
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const getStockSummary = (sizes) => {
    if (!Array.isArray(sizes) || sizes.length === 0) {
      return { total: 0, label: 'No sizes' };
    }
    const total = sizes.reduce((sum, s) => sum + (Number(s.stock) || 0), 0);
    const sizeNames = sizes.map((s) => s.size).filter(Boolean).join(', ');
    return { total, label: sizeNames || '—' };
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget._id);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setAlert({
        type: 'success',
        message: `Product "${deleteTarget.name}" and its Cloudinary media were deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to delete product.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container-fluid px-0">
      {/* Header */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="hb-serif h4 fw-bold mb-1">Products</h2>
          <p className="text-muted small mb-0">
            Manage your dresses, pricing, stock by size, and Cloudinary media.
          </p>
        </div>
        <Link
          to="/products/new"
          className="btn btn-hb-primary rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
        >
          <i className="bi bi-plus-lg" />
          <span>Add Product</span>
        </Link>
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

      {/* Search & Filter */}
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
                placeholder="Search products by name or tag..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select
              className="form-select hb-input"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-2 text-md-end text-muted small">
            {filteredProducts.length} item{filteredProducts.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="hb-card overflow-hidden">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-5 text-center">
            <div className="hb-stat-icon mx-auto mb-3">
              <i className="bi bi-bag-heart" />
            </div>
            <h3 className="hb-serif h5 fw-bold mb-1">
              {products.length === 0 ? 'No Products Yet' : 'No Matching Products'}
            </h3>
            <p className="text-muted small mb-3">
              {products.length === 0
                ? 'Add your first product with photos, sizes, and pricing.'
                : 'Try adjusting your search or category filter.'}
            </p>
            {products.length === 0 && (
              <Link
                to="/products/new"
                className="btn btn-hb-primary btn-sm rounded-pill px-4"
              >
                Add Product
              </Link>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: 'var(--hb-blush-50)' }}>
                <tr className="small text-muted text-uppercase">
                  <th className="ps-4 py-3">Product</th>
                  <th className="py-3">Category</th>
                  <th className="py-3">Price</th>
                  <th className="py-3">Stock</th>
                  <th className="py-3 text-center">Status</th>
                  <th className="pe-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const thumb = product.images?.[0]?.url;
                  const stock = getStockSummary(product.sizes);
                  const hasSale =
                    product.salePrice !== null &&
                    product.salePrice !== undefined &&
                    product.salePrice < product.price;

                  return (
                    <tr key={product._id}>
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={product.name}
                              className="rounded-3 object-fit-cover border flex-shrink-0"
                              style={{ width: '50px', height: '50px' }}
                            />
                          ) : (
                            <div
                              className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                              style={{
                                width: '50px',
                                height: '50px',
                                backgroundColor: 'var(--hb-blush-100)',
                                color: 'var(--hb-accent-hover)',
                              }}
                            >
                              <i className="bi bi-image" />
                            </div>
                          )}
                          <div>
                            <div className="fw-semibold d-flex align-items-center gap-2">
                              <span>{product.name}</span>
                              {product.isFeatured && (
                                <span
                                  className="badge rounded-pill"
                                  style={{
                                    backgroundColor: 'var(--hb-blush-100)',
                                    color: 'var(--hb-accent-hover)',
                                    fontSize: '0.68rem',
                                  }}
                                >
                                  Featured
                                </span>
                              )}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                              {product.images?.length || 0} photo
                              {product.images?.length === 1 ? '' : 's'}
                              {product.video?.url ? ' • Video' : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="small">
                        {product.category?.name || (
                          <span className="text-muted">Uncategorized</span>
                        )}
                      </td>

                      <td className="small">
                        {hasSale ? (
                          <div>
                            <span className="fw-semibold text-danger">
                              PKR {Number(product.salePrice).toLocaleString()}
                            </span>
                            <div className="text-muted text-decoration-line-through" style={{ fontSize: '0.75rem' }}>
                              PKR {Number(product.price).toLocaleString()}
                            </div>
                          </div>
                        ) : (
                          <span className="fw-semibold">
                            PKR {Number(product.price).toLocaleString()}
                          </span>
                        )}
                      </td>

                      <td className="small">
                        <div className="fw-medium">{stock.total} total</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {stock.label}
                        </div>
                      </td>

                      <td className="text-center">
                        <span
                          className={`badge rounded-pill ${
                            product.isActive
                              ? 'text-bg-success-subtle text-success border border-success-subtle'
                              : 'text-bg-secondary-subtle text-secondary border'
                          }`}
                        >
                          {product.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="pe-4 text-end">
                        <div className="d-inline-flex gap-2">
                          <Link
                            to={`/products/${product._id}/edit`}
                            className="btn btn-sm btn-hb-outline rounded-pill px-3"
                          >
                            <i className="bi bi-pencil me-1" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-pill px-3"
                            onClick={() => setDeleteTarget(product)}
                          >
                            <i className="bi bi-trash me-1" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This will also remove its uploaded images and video from Cloudinary.`}
        confirmText="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
