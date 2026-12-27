import { useState, useEffect } from 'react';
import {
  getAdminHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
} from '../services/heroSlideService';
import { uploadMedia } from '../services/uploadService';
import ConfirmModal from '../components/ConfirmModal';

const INITIAL_FORM = {
  image: '',
  publicId: '',
  title: '',
  subtitle: '',
  buttonText: '',
  buttonLink: '/shop',
  order: 0,
  isActive: true,
};

export default function HeroSliderPage() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Add/Edit modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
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

  const loadSlides = async () => {
    setLoading(true);
    try {
      const data = await getAdminHeroSlides();
      setSlides(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to load hero slides.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlides();
  }, []);

  const openAddModal = () => {
    setEditingSlide(null);
    setForm({ ...INITIAL_FORM, order: slides.length });
    setFieldErrors({});
    setShowFormModal(true);
  };

  const openEditModal = (slide) => {
    setEditingSlide(slide);
    setForm({
      image: slide.image || '',
      publicId: slide.publicId || '',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      buttonText: slide.buttonText || '',
      buttonLink: slide.buttonLink || '/shop',
      order: slide.order ?? 0,
      isActive: slide.isActive ?? true,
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
          publicId: uploaded.publicId || '',
        }));
        clearFieldError('image');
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

  const validate = () => {
    const errors = {};
    if (!form.image.trim()) {
      errors.image = 'Please upload a slide image.';
    }

    const link = form.buttonLink.trim();
    if (link && !link.startsWith('/') && !link.toLowerCase().startsWith('http')) {
      errors.buttonLink = 'Button link must start with "/" or "http" (e.g. /shop or https://...).';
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
      image: form.image.trim(),
      publicId: form.publicId || '',
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      buttonText: form.buttonText.trim(),
      buttonLink: form.buttonLink.trim() || '/shop',
      order: Number(form.order) || 0,
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingSlide) {
        const updatedList = await updateHeroSlide(editingSlide._id, payload);
        setSlides(Array.isArray(updatedList) ? updatedList : []);
        setAlert({ type: 'success', message: 'Hero slide updated.' });
      } else {
        const updatedList = await createHeroSlide(payload);
        setSlides(Array.isArray(updatedList) ? updatedList : []);
        setAlert({ type: 'success', message: 'Hero slide added.' });
      }
      setShowFormModal(false);
    } catch (err) {
      setAlert({
        type: 'danger',
        message:
          err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          'Failed to save hero slide.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (slide) => {
    try {
      const updatedList = await updateHeroSlide(slide._id, {
        isActive: !slide.isActive,
      });
      setSlides(Array.isArray(updatedList) ? updatedList : []);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to update slide status.',
      });
    }
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const reordered = [...slides];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setSlides(reordered);

    try {
      const updatedList = await reorderHeroSlides(reordered.map((s) => s._id));
      setSlides(Array.isArray(updatedList) ? updatedList : reordered);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to reorder slides.',
      });
      loadSlides();
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const updatedList = await deleteHeroSlide(deleteTarget._id);
      setSlides(Array.isArray(updatedList) ? updatedList : []);
      setAlert({ type: 'success', message: 'Hero slide deleted.' });
      setDeleteTarget(null);
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err.response?.data?.message || 'Failed to delete hero slide.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container-fluid px-0 pb-4 hb-hero-slider-page">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="hb-serif h4 fw-bold mb-1">Hero Slider</h2>
          <p className="text-muted small mb-0">
            Manage homepage banner slides (recommended 3–5 active slides, 16:9 or wide landscape images).
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn btn-hb-primary rounded-pill px-4 d-inline-flex align-items-center gap-2"
        >
          <i className="bi bi-plus-lg" />
          <span>Add Slide</span>
        </button>
      </div>

      {/* Alert */}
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

      {/* Slides List */}
      {loading ? (
        <div className="hb-card p-5 text-center">
          <div className="spinner-border hb-spinner mb-2" role="status" />
          <p className="text-muted small mb-0">Loading hero slides...</p>
        </div>
      ) : slides.length === 0 ? (
        <div className="hb-card p-5 text-center">
          <i
            className="bi bi-images display-4 d-block mb-3"
            style={{ color: 'var(--hb-accent)' }}
          />
          <h3 className="hb-serif h5 fw-bold mb-2">No Hero Slides Yet</h3>
          <p className="text-muted small mb-4">
            Add 3–5 slides to replace the default homepage banner with an auto-sliding showcase.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="btn btn-hb-primary rounded-pill px-4"
          >
            <i className="bi bi-plus-lg me-2" />
            Add First Slide
          </button>
        </div>
      ) : (
        <div className="hb-card p-3 p-md-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h3 className="hb-serif h6 fw-bold mb-0">
              Configured Slides ({slides.length})
            </h3>
            <span className="text-muted small">
              Use arrows to reorder &bull; Scroll to view all
            </span>
          </div>
          <div className="hb-slides-list d-flex flex-column gap-3 pe-1">
          {slides.map((slide, idx) => (
            <div
              key={slide._id}
              className="border rounded-3 p-3 bg-white"
              style={{ borderColor: 'var(--hb-border)' }}
            >
              <div className="row g-3 align-items-center">
                {/* Reorder Controls */}
                <div className="col-auto d-flex flex-column align-items-center gap-1">
                  <button
                    type="button"
                    className="btn btn-sm btn-hb-outline p-1"
                    style={{ width: '30px', height: '30px' }}
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    title="Move up"
                  >
                    <i className="bi bi-arrow-up" />
                  </button>
                  <span className="badge rounded-pill text-dark bg-light border">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-hb-outline p-1"
                    style={{ width: '30px', height: '30px' }}
                    disabled={idx === slides.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    title="Move down"
                  >
                    <i className="bi bi-arrow-down" />
                  </button>
                </div>

                {/* Image Thumbnail */}
                <div className="col-12 col-sm-4 col-md-3">
                  <div
                    className="rounded-3 overflow-hidden border"
                    style={{
                      height: '105px',
                      borderColor: 'var(--hb-border)',
                      backgroundColor: 'var(--hb-blush-50)',
                    }}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title || `Slide ${idx + 1}`}
                      className="w-100 h-100 object-fit-cover"
                    />
                  </div>
                </div>

                {/* Slide Details */}
                <div className="col-12 col-md min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <h3 className="hb-serif h6 fw-bold mb-0">
                      {slide.title || <span className="text-muted fst-italic">No heading</span>}
                    </h3>
                    <span
                      className={`badge rounded-pill ${
                        slide.isActive ? 'text-bg-success' : 'text-bg-secondary'
                      }`}
                    >
                      {slide.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  {slide.subtitle && (
                    <p className="text-muted small mb-1 text-break" style={{ maxWidth: '520px' }}>
                      {slide.subtitle}
                    </p>
                  )}
                  {slide.buttonText && (
                    <div className="small text-muted text-break">
                      <i className="bi bi-link-45deg me-1" />
                      Button: <strong>{slide.buttonText}</strong> &rarr;{' '}
                      <code>{slide.buttonLink || '/shop'}</code>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="col-12 col-md-auto d-flex flex-wrap gap-2 justify-content-md-end">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slide)}
                    className="btn btn-sm btn-hb-outline rounded-pill px-3"
                  >
                    <i className={`bi ${slide.isActive ? 'bi-eye-slash' : 'bi-eye'} me-1`} />
                    {slide.isActive ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(slide)}
                    className="btn btn-sm btn-hb-outline rounded-pill px-3"
                  >
                    <i className="bi bi-pencil me-1" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(slide)}
                    className="btn btn-sm btn-outline-danger rounded-pill px-3"
                  >
                    <i className="bi bi-trash me-1" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* Add / Edit Slide Modal */}
      {showFormModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(44, 30, 36, 0.45)', overflowY: 'auto' }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable my-3 mx-2 mx-sm-auto">
            <div
              className="modal-content border-0 rounded-4 overflow-hidden d-flex flex-column"
              style={{ maxHeight: 'calc(100dvh - 2rem)' }}
            >
              <form
                onSubmit={handleSubmit}
                noValidate
                className="d-flex flex-column flex-grow-1 overflow-hidden"
                style={{ minHeight: 0 }}
              >
                <div
                  className="modal-header border-bottom flex-shrink-0"
                  style={{ borderColor: 'var(--hb-border)', backgroundColor: 'var(--hb-blush-50)' }}
                >
                  <h5 className="modal-title hb-serif fw-bold">
                    {editingSlide ? 'Edit Hero Slide' : 'Add Hero Slide'}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowFormModal(false)}
                    aria-label="Close"
                  />
                </div>

                <div
                  className="modal-body p-4 flex-grow-1"
                  style={{ overflowY: 'auto', minHeight: 0, WebkitOverflowScrolling: 'touch' }}
                >
                  {/* Image Upload */}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Slide Image <span className="text-danger">*</span>
                    </label>
                    <div className="d-flex flex-wrap align-items-center gap-3">
                      <label className="btn btn-hb-outline rounded-pill px-3 mb-0">
                        {uploadingImage ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-cloud-upload me-2" />
                            Upload via Cloudinary
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          disabled={uploadingImage}
                          onChange={handleImageUpload}
                        />
                      </label>
                      <span className="text-muted small">
                        Recommended: 1600×650px landscape image
                      </span>
                    </div>

                    {form.image && (
                      <div
                        className="mt-3 rounded-3 overflow-hidden border position-relative"
                        style={{ height: '180px', borderColor: 'var(--hb-border)' }}
                      >
                        <img
                          src={form.image}
                          alt="Slide preview"
                          className="w-100 h-100 object-fit-cover"
                        />
                      </div>
                    )}
                    {fieldErrors.image && (
                      <div className="text-danger small mt-2">{fieldErrors.image}</div>
                    )}
                  </div>

                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label small fw-semibold">
                        Heading / Title (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control hb-input"
                        placeholder="e.g. Eid Festive Edit '26"
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-semibold">
                        Subtitle / Description (Optional)
                      </label>
                      <textarea
                        rows={2}
                        className="form-control hb-input"
                        placeholder="e.g. Embroidered lawn & luxury pret crafted in blush tones."
                        value={form.subtitle}
                        onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">
                        Button Text (Optional)
                      </label>
                      <input
                        type="text"
                        className="form-control hb-input"
                        placeholder="e.g. Shop Collection"
                        value={form.buttonText}
                        onChange={(e) => setForm((p) => ({ ...p, buttonText: e.target.value }))}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold">
                        Button Link
                      </label>
                      <input
                        type="text"
                        className={`form-control hb-input ${
                          fieldErrors.buttonLink ? 'is-invalid' : ''
                        }`}
                        placeholder="/shop"
                        value={form.buttonLink}
                        onChange={(e) => {
                          setForm((p) => ({ ...p, buttonLink: e.target.value }));
                          clearFieldError('buttonLink');
                        }}
                      />
                      {fieldErrors.buttonLink && (
                        <div className="text-danger small mt-1">{fieldErrors.buttonLink}</div>
                      )}
                    </div>

                    <div className="col-6 col-md-4">
                      <label className="form-label small fw-semibold">Display Order</label>
                      <input
                        type="number"
                        className="form-control hb-input"
                        value={form.order}
                        onChange={(e) => setForm((p) => ({ ...p, order: e.target.value }))}
                      />
                    </div>

                    <div className="col-6 col-md-8 d-flex align-items-end">
                      <div className="form-check form-switch mb-2">
                        <input
                          id="slideActiveSwitch"
                          type="checkbox"
                          className="form-check-input"
                          checked={form.isActive}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, isActive: e.target.checked }))
                          }
                        />
                        <label htmlFor="slideActiveSwitch" className="form-check-label small fw-semibold">
                          Active (visible on Home page)
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="modal-footer border-top flex-shrink-0"
                  style={{ borderColor: 'var(--hb-border)' }}
                >
                  <button
                    type="button"
                    className="btn btn-hb-outline rounded-pill px-4"
                    onClick={() => setShowFormModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingImage}
                    className="btn btn-hb-primary rounded-pill px-4"
                  >
                    {saving ? 'Saving...' : editingSlide ? 'Save Changes' : 'Add Slide'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Hero Slide"
        message="Are you sure you want to delete this hero slide? This will also remove the image from Cloudinary."
        confirmText={deleting ? 'Deleting...' : 'Delete'}
        confirmVariant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
