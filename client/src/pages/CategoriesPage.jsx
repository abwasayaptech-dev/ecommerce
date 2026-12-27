import { useState, useEffect, useMemo } from 'react';
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../services/categoryService';
import { getAdminProducts } from '../services/productService';
import { uploadMedia, deleteMedia } from '../services/uploadService';
import ConfirmModal from '../components/ConfirmModal';

const INITIAL_FORM = {
  name: '',
  order: 0,
  image: '',
  imagePublicId: '',
  isActive: true,
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Add/Edit modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catsData, prodsData] = await Promise.all([
        getAdminCategories(),
        getAdminProducts(),
      ]);
      setCategories(Array.isArray(catsData) ? catsData : []);
      setProducts(Array.isArray(prodsData) ? prodsData : []);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to load categories.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const productCountMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const catId = typeof p.category === 'object' ? p.category?._id : p.category;
      if (catId) {
        map[catId] = (map[catId] || 0) + 1;
      }
    });
    return map;
  }, [products]);

  const openAddModal = () => {
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setShowFormModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || '',
      order: category.order ?? 0,
      image: category.image || '',
      imagePublicId: category.imagePublicId || '',
      isActive: category.isActive ?? true,
    });
    setFieldErrors({});
    setShowFormModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setAlert({ type: '', message: '' });
    try {
      const res = await uploadMedia({ images: [file] });
      const uploaded = res.images?.[0];
      if (uploaded?.url) {
        setForm((prev) => ({
          ...prev,
          image: uploaded.url,
          imagePublicId: uploaded.publicId || '',
        }));
      }
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Image upload failed.',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = async () => {
    const removedPublicId = form.imagePublicId;
    const isSavedImage =
      Boolean(editingCategory) &&
      (form.image === editingCategory.image ||
        (removedPublicId && removedPublicId === editingCategory.imagePublicId));

    setForm((prev) => ({ ...prev, image: '', imagePublicId: '' }));

    // Delete freshly uploaded unsaved image immediately; saved image is deleted by backend on Update Category
    if (!isSavedImage && removedPublicId) {
      try {
        await deleteMedia(removedPublicId, 'image');
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  const validate = () => {
    const errors = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      errors.name = 'Category name is required.';
    } else if (trimmedName.length < 2) {
      errors.name = 'Category name must be at least 2 characters.';
    }

    if (form.order !== '' && form.order !== null && form.order !== undefined) {
      const orderNum = Number(form.order);
      if (Number.isNaN(orderNum) || orderNum < 0) {
        errors.order = 'Display order must be a number 0 or greater.';
      }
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

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      order: form.order === '' ? 0 : Number(form.order),
      image: form.image || null,
      imagePublicId: form.image ? form.imagePublicId || '' : null,
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingCategory) {
        const updated = await updateCategory(editingCategory._id, payload);
        setCategories((prev) =>
          prev.map((c) => (c._id === updated._id ? updated : c))
        );
        setAlert({ type: 'success', message: `Category "${updated.name}" updated.` });
      } else {
        const created = await createCategory(payload);
        setCategories((prev) => [created, ...prev]);
        setAlert({ type: 'success', message: `Category "${created.name}" created.` });
      }
      setShowFormModal(false);
    } catch (err) {
      setAlert({
        type: 'danger',
        message:
          err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to save category.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (category) => {
    try {
      const updated = await updateCategory(category._id, {
        isActive: !category.isActive,
      });
      setCategories((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c))
      );
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to update category status.',
      });
    }
  };

  const handleRequestDelete = (category) => {
    const count = productCountMap[category._id] || 0;
    if (count > 0) {
      setAlert({
        type: 'warning',
        message: `Cannot delete "${category.name}" because ${count} product${
          count === 1 ? '' : 's'
        } are assigned to it. Reassign or delete those products first.`,
      });
      return;
    }
    setDeleteTarget(category);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget._id);
      setCategories((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setAlert({
        type: 'success',
        message: `Category "${deleteTarget.name}" deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to delete category.',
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
          <h2 className="hb-serif h4 fw-bold mb-1">Categories</h2>
          <p className="text-muted small mb-0">
            Organize your boutique collections and display order.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-hb-primary rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
          onClick={openAddModal}
        >
          <i className="bi bi-plus-lg" />
          <span>Add Category</span>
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

      {/* Categories Table */}
      <div className="hb-card overflow-hidden">
        {loading ? (
          <div className="p-5 text-center">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="p-5 text-center">
            <div className="hb-stat-icon mx-auto mb-3">
              <i className="bi bi-tags" />
            </div>
            <h3 className="hb-serif h5 fw-bold mb-1">No Categories Yet</h3>
            <p className="text-muted small mb-3">
              Create your first collection category to start adding products.
            </p>
            <button
              type="button"
              className="btn btn-hb-primary btn-sm rounded-pill px-4"
              onClick={openAddModal}
            >
              Add Category
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: 'var(--hb-blush-50)' }}>
                <tr className="small text-muted text-uppercase">
                  <th className="ps-4 py-3">Category</th>
                  <th className="py-3">Slug</th>
                  <th className="py-3 text-center">Order</th>
                  <th className="py-3 text-center">Products</th>
                  <th className="py-3 text-center">Active</th>
                  <th className="pe-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const productCount = productCountMap[cat._id] || 0;
                  return (
                    <tr key={cat._id}>
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center gap-3">
                          {cat.image ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="rounded-3 object-fit-cover border"
                              style={{ width: '46px', height: '46px' }}
                            />
                          ) : (
                            <div
                              className="rounded-3 d-flex align-items-center justify-content-center"
                              style={{
                                width: '46px',
                                height: '46px',
                                backgroundColor: 'var(--hb-blush-100)',
                                color: 'var(--hb-accent-hover)',
                              }}
                            >
                              <i className="bi bi-tags" />
                            </div>
                          )}
                          <span className="fw-semibold">{cat.name}</span>
                        </div>
                      </td>
                      <td className="text-muted small">/{cat.slug}</td>
                      <td className="text-center small fw-medium">{cat.order ?? 0}</td>
                      <td className="text-center">
                        <span className="badge rounded-pill text-bg-light border">
                          {productCount}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="form-check form-switch d-inline-block mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={Boolean(cat.isActive)}
                            onChange={() => handleToggleActive(cat)}
                            aria-label={`Toggle ${cat.name} active status`}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </td>
                      <td className="pe-4 text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-hb-outline rounded-pill px-3"
                            onClick={() => openEditModal(cat)}
                          >
                            <i className="bi bi-pencil me-1" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-pill px-3"
                            onClick={() => handleRequestDelete(cat)}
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

      {/* Add / Edit Category Modal */}
      {showFormModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: 'rgba(44, 30, 36, 0.45)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content hb-card border-0 p-2">
              <form onSubmit={handleSubmit} noValidate>
                <div className="modal-header border-0 pb-1">
                  <h5 className="modal-title hb-serif fw-bold">
                    {editingCategory ? 'Edit Category' : 'Add Category'}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowFormModal(false)}
                    disabled={saving}
                    aria-label="Close"
                  />
                </div>

                <div className="modal-body">
                  <div className="mb-3">
                    <label htmlFor="cat-name" className="form-label small fw-semibold">
                      Category Name <span className="text-danger">*</span>
                    </label>
                    <input
                      id="cat-name"
                      type="text"
                      className={`form-control hb-input ${fieldErrors.name ? 'is-invalid' : ''}`}
                      placeholder="e.g. Festive Pret"
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        clearFieldError('name');
                      }}
                    />
                    {fieldErrors.name && (
                      <div className="text-danger small mt-1">{fieldErrors.name}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor="cat-order" className="form-label small fw-semibold">
                      Display Order
                    </label>
                    <input
                      id="cat-order"
                      type="number"
                      className={`form-control hb-input ${fieldErrors.order ? 'is-invalid' : ''}`}
                      value={form.order}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, order: e.target.value }));
                        clearFieldError('order');
                      }}
                    />
                    {fieldErrors.order && (
                      <div className="text-danger small mt-1">{fieldErrors.order}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Category Image (Optional)
                    </label>
                    {form.image ? (
                      <div className="d-flex align-items-center gap-3 p-2 border rounded-3 bg-light">
                        <img
                          src={form.image}
                          alt="Category preview"
                          className="rounded-2 object-fit-cover"
                          style={{ width: '64px', height: '64px' }}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-pill"
                          onClick={handleRemoveImage}
                        >
                          <i className="bi bi-x-circle me-1" />
                          Remove Image
                        </button>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          className="form-control hb-input"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                        />
                        {uploadingImage && (
                          <div className="small text-muted mt-1">
                            <span className="spinner-border spinner-border-sm me-1" />
                            Uploading image to Cloudinary...
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="form-check form-switch">
                    <input
                      id="cat-active"
                      className="form-check-input"
                      type="checkbox"
                      role="switch"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                    />
                    <label className="form-check-label small fw-medium" htmlFor="cat-active">
                      Active (visible on storefront)
                    </label>
                  </div>
                </div>

                <div className="modal-footer border-0 pt-1">
                  <button
                    type="button"
                    className="btn btn-hb-outline btn-sm rounded-pill px-3"
                    onClick={() => setShowFormModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-hb-primary btn-sm rounded-pill px-4"
                    disabled={saving || uploadingImage}
                  >
                    {saving ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
