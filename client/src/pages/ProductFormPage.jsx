import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getAdminCategories } from '../services/categoryService';
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../services/productService';
import { uploadMedia, deleteMedia } from '../services/uploadService';
import ConfirmModal from '../components/ConfirmModal';

const SIZE_SUGGESTIONS = ['S', 'M', 'L', 'XL', 'Free Size'];
const COLOR_PRESETS = [
  { name: 'Pink', hex: '#ff69b4' },
  { name: 'Blush', hex: '#f9a8d4' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Maroon', hex: '#7f1d1d' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Green', hex: '#10b981' },
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Beige', hex: '#e7d3b7' },
  { name: 'Purple', hex: '#9333ea' },
];
const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [category, setCategory] = useState('');
  const [sizes, setSizes] = useState([{ size: 'S', stock: 10 }]);
  const [colors, setColors] = useState([]);
  const [images, setImages] = useState([]);
  const [video, setVideo] = useState({ url: '', publicId: '' });
  const [sizeChartType, setSizeChartType] = useState('text');
  const [sizeChartContent, setSizeChartContent] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [tagsInput, setTagsInput] = useState('');

  // Upload states
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingSizeChart, setUploadingSizeChart] = useState(false);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true);
      try {
        const [catsData, prodsData] = await Promise.all([
          getAdminCategories(),
          isEdit ? getAdminProducts() : Promise.resolve([]),
        ]);

        const catsList = Array.isArray(catsData) ? catsData : [];
        setCategories(catsList);

        if (isEdit) {
          const existing = (Array.isArray(prodsData) ? prodsData : []).find(
            (p) => p._id === id
          );
          if (!existing) {
            setError('Product not found.');
          } else {
            setName(existing.name || '');
            setDescription(existing.description || '');
            setPrice(existing.price ?? '');
            setSalePrice(
              existing.salePrice !== null && existing.salePrice !== undefined
                ? existing.salePrice
                : ''
            );
            setCategory(
              typeof existing.category === 'object'
                ? existing.category?._id || ''
                : existing.category || ''
            );
            setSizes(
              Array.isArray(existing.sizes) && existing.sizes.length > 0
                ? existing.sizes.map((s) => ({ size: s.size, stock: s.stock ?? 0 }))
                : []
            );
            setColors(
              Array.isArray(existing.colors)
                ? existing.colors
                    .filter((c) => c?.name && c?.hex)
                    .map((c) => ({ name: c.name, hex: c.hex }))
                : []
            );
            setImages(Array.isArray(existing.images) ? existing.images : []);
            setVideo(
              existing.video?.url
                ? { url: existing.video.url, publicId: existing.video.publicId || '' }
                : { url: '', publicId: '' }
            );
            setSizeChartType(existing.sizeChart?.type || 'text');
            setSizeChartContent(existing.sizeChart?.content || '');
            setIsFeatured(Boolean(existing.isFeatured));
            setIsActive(existing.isActive !== undefined ? Boolean(existing.isActive) : true);
            setTagsInput(Array.isArray(existing.tags) ? existing.tags.join(', ') : '');
          }
        } else if (catsList.length > 0) {
          setCategory(catsList[0]._id);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load form data.');
      } finally {
        setLoading(false);
      }
    };

    loadInitial();
  }, [id, isEdit]);

  // Size row handlers
  const addSizeRow = (preset = '') => {
    setSizes((prev) => [...prev, { size: preset, stock: 0 }]);
    clearFieldError('sizes');
  };

  const updateSizeRow = (index, field, value) => {
    setSizes((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      )
    );
    clearFieldError('sizes');
  };

  const removeSizeRow = (index) => {
    setSizes((prev) => prev.filter((_, idx) => idx !== index));
    clearFieldError('sizes');
  };

  // Color row handlers
  const addColorRow = (preset = { name: '', hex: '#ff69b4' }) => {
    setColors((prev) => {
      if (
        preset.name &&
        prev.some((c) => c.name.trim().toLowerCase() === preset.name.toLowerCase())
      ) {
        return prev;
      }
      return [...prev, { name: preset.name, hex: preset.hex }];
    });
    clearFieldError('colors');
  };

  const updateColorRow = (index, field, value) => {
    setColors((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      )
    );
    clearFieldError('colors');
  };

  const removeColorRow = (index) => {
    setColors((prev) => prev.filter((_, idx) => idx !== index));
    clearFieldError('colors');
  };

  // Multi-image upload
  const handleImagesUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImages(true);
    setError('');
    try {
      const res = await uploadMedia({ images: files });
      if (Array.isArray(res.images) && res.images.length > 0) {
        setImages((prev) => [...prev, ...res.images]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload images.');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = async (img) => {
    setImages((prev) => prev.filter((item) => item.publicId !== img.publicId));
    if (img.publicId) {
      try {
        await deleteMedia(img.publicId, 'image');
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  // Single video upload
  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVideo(true);
    setError('');
    try {
      const res = await uploadMedia({ video: file });
      if (res.video?.url) {
        setVideo(res.video);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload video.');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleRemoveVideo = async () => {
    const currentPublicId = video.publicId;
    setVideo({ url: '', publicId: '' });
    if (currentPublicId) {
      try {
        await deleteMedia(currentPublicId, 'video');
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  // Size chart image upload
  const handleSizeChartImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingSizeChart(true);
    setError('');
    try {
      const res = await uploadMedia({ images: [file] });
      const uploadedUrl = res.images?.[0]?.url;
      if (uploadedUrl) {
        setSizeChartContent(uploadedUrl);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload size chart image.');
    } finally {
      setUploadingSizeChart(false);
      e.target.value = '';
    }
  };

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'Product name is required.';
    }

    const numericPrice = Number(price);
    if (price === '' || String(price).trim() === '') {
      errors.price = 'Price is required.';
    } else if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      errors.price = 'Price must be a positive number greater than 0.';
    }

    if (salePrice !== '' && String(salePrice).trim() !== '') {
      const numericSale = Number(salePrice);
      if (Number.isNaN(numericSale) || numericSale < 0) {
        errors.salePrice = 'Sale price must be 0 or greater.';
      } else if (!errors.price && numericSale > numericPrice) {
        errors.salePrice = 'Sale price cannot be greater than regular price.';
      }
    }

    if (!category) {
      errors.category = 'Please select a category.';
    }

    if (sizes.length === 0) {
      errors.sizes = 'Add at least one size with stock quantity.';
    } else {
      const seen = new Set();
      for (let i = 0; i < sizes.length; i += 1) {
        const sizeName = (sizes[i].size || '').trim();
        const stockRaw = sizes[i].stock;
        const stockNum = Number(stockRaw);

        if (!sizeName) {
          errors.sizes = `Size name is required for row #${i + 1}.`;
          break;
        }
        const key = sizeName.toLowerCase();
        if (seen.has(key)) {
          errors.sizes = `Duplicate size "${sizeName}" found. Each size must be unique.`;
          break;
        }
        seen.add(key);

        if (stockRaw === '' || stockRaw === null || stockRaw === undefined || Number.isNaN(stockNum) || stockNum < 0) {
          errors.sizes = `Stock for size "${sizeName}" must be a non-negative number.`;
          break;
        }
      }
    }

    if (colors.length > 0) {
      const seenColors = new Set();
      for (let i = 0; i < colors.length; i += 1) {
        const colorName = (colors[i].name || '').trim();
        const colorHex = (colors[i].hex || '').trim();
        if (!colorName) {
          errors.colors = `Color name is required for color #${i + 1}.`;
          break;
        }
        const key = colorName.toLowerCase();
        if (seenColors.has(key)) {
          errors.colors = `Duplicate color "${colorName}" found. Each color name must be unique.`;
          break;
        }
        seenColors.add(key);

        if (!HEX_COLOR_REGEX.test(colorHex)) {
          errors.colors = `Enter a valid hex code (e.g. #ff69b4) for "${colorName}".`;
          break;
        }
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const cleanedSizes = sizes.map((s) => ({
      size: s.size.trim(),
      stock: Number(s.stock),
    }));

    const cleanedColors = colors.map((c) => ({
      name: c.name.trim(),
      hex: c.hex.trim(),
    }));

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      salePrice: salePrice !== '' && String(salePrice).trim() !== '' ? Number(salePrice) : null,
      category,
      sizes: cleanedSizes,
      colors: cleanedColors,
      images,
      video,
      sizeChart: {
        type: sizeChartType,
        content: sizeChartContent.trim(),
      },
      isFeatured,
      isActive,
      tags: parsedTags,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await updateProduct(id, payload);
        navigate('/products', {
          state: { message: `Product "${payload.name}" updated successfully.` },
        });
      } else {
        await createProduct(payload);
        navigate('/products', {
          state: { message: `Product "${payload.name}" created successfully.` },
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to save product.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteProduct(id);
      navigate('/products', {
        state: { message: `Product "${name}" and its media were deleted.` },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product.');
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="hb-card p-5 text-center">
        <div className="spinner-border hb-spinner mb-2" role="status" />
        <p className="text-muted small mb-0">Loading product form...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0">
      {/* Header */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <div>
          <Link to="/products" className="text-decoration-none small text-muted d-inline-block mb-1">
            <i className="bi bi-arrow-left me-1" />
            Back to Products
          </Link>
          <h2 className="hb-serif h4 fw-bold mb-0">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h2>
        </div>

        {isEdit && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm rounded-pill px-3"
            onClick={() => setShowDeleteModal(true)}
          >
            <i className="bi bi-trash me-1" />
            Delete Product
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-danger rounded-3 small d-flex align-items-center gap-2" role="alert">
          <i className="bi bi-exclamation-circle-fill" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-4">
          {/* Left Column: Core Details, Sizes, Media */}
          <div className="col-12 col-lg-8">
            {/* Basic Info */}
            <div className="hb-card p-3 p-sm-4 mb-4">
              <h3 className="hb-serif h6 fw-bold mb-3">Basic Information</h3>

              <div className="mb-3">
                <label htmlFor="prod-name" className="form-label small fw-semibold">
                  Product Name <span className="text-danger">*</span>
                </label>
                <input
                  id="prod-name"
                  type="text"
                  className={`form-control hb-input ${fieldErrors.name ? 'is-invalid' : ''}`}
                  placeholder="e.g. Blush Embroidered Lawn 3-Piece"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                />
                {fieldErrors.name && (
                  <div className="text-danger small mt-1">{fieldErrors.name}</div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="prod-desc" className="form-label small fw-semibold">
                  Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={4}
                  className="form-control hb-input"
                  placeholder="Fabric details, embroidery notes, care instructions..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label htmlFor="prod-price" className="form-label small fw-semibold">
                    Price (PKR) <span className="text-danger">*</span>
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="1"
                    className={`form-control hb-input ${fieldErrors.price ? 'is-invalid' : ''}`}
                    placeholder="4500"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      clearFieldError('price');
                      clearFieldError('salePrice');
                    }}
                  />
                  {fieldErrors.price && (
                    <div className="text-danger small mt-1">{fieldErrors.price}</div>
                  )}
                </div>
                <div className="col-12 col-sm-6">
                  <label htmlFor="prod-sale-price" className="form-label small fw-semibold">
                    Sale Price (PKR, Optional)
                  </label>
                  <input
                    id="prod-sale-price"
                    type="number"
                    step="1"
                    className={`form-control hb-input ${fieldErrors.salePrice ? 'is-invalid' : ''}`}
                    placeholder="3890"
                    value={salePrice}
                    onChange={(e) => {
                      setSalePrice(e.target.value);
                      clearFieldError('salePrice');
                    }}
                  />
                  {fieldErrors.salePrice && (
                    <div className="text-danger small mt-1">{fieldErrors.salePrice}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Sizes & Stock */}
            <div className="hb-card p-3 p-sm-4 mb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h3 className="hb-serif h6 fw-bold mb-0">
                  Sizes &amp; Stock <span className="text-danger">*</span>
                </h3>
                <div className="d-flex flex-wrap gap-1">
                  {SIZE_SUGGESTIONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="btn btn-sm btn-hb-outline rounded-pill py-0 px-2"
                      style={{ fontSize: '0.75rem' }}
                      onClick={() => addSizeRow(preset)}
                    >
                      + {preset}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-sm btn-hb-primary rounded-pill py-0 px-3"
                    style={{ fontSize: '0.75rem' }}
                    onClick={() => addSizeRow('')}
                  >
                    + Custom
                  </button>
                </div>
              </div>

              {sizes.length === 0 ? (
                <p className="text-muted small mb-0">
                  No sizes added yet. Click a preset above to add sizes and stock quantities.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {sizes.map((row, idx) => (
                    <div key={idx} className="row g-2 align-items-center">
                      <div className="col-6 col-sm-5">
                        <input
                          type="text"
                          className="form-control form-control-sm hb-input"
                          placeholder="Size (e.g. M)"
                          value={row.size}
                          onChange={(e) => updateSizeRow(idx, 'size', e.target.value)}
                        />
                      </div>
                      <div className="col-4 col-sm-5">
                        <input
                          type="number"
                          className="form-control form-control-sm hb-input"
                          placeholder="Stock"
                          value={row.stock}
                          onChange={(e) => updateSizeRow(idx, 'stock', e.target.value)}
                        />
                      </div>
                      <div className="col-2 text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-circle"
                          onClick={() => removeSizeRow(idx)}
                          aria-label="Remove size"
                        >
                          <i className="bi bi-x" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {fieldErrors.sizes && (
                <div className="text-danger small mt-2">{fieldErrors.sizes}</div>
              )}
            </div>

            {/* Dress Colors (Optional) */}
            <div className="hb-card p-3 p-sm-4 mb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <h3 className="hb-serif h6 fw-bold mb-0">
                  Dress Colors <span className="text-muted fw-normal">(Optional)</span>
                </h3>
                <button
                  type="button"
                  className="btn btn-sm btn-hb-primary rounded-pill py-0 px-3"
                  style={{ fontSize: '0.75rem' }}
                  onClick={() => addColorRow({ name: '', hex: '#ff69b4' })}
                >
                  + Add Color
                </button>
              </div>
              <p className="text-muted small mb-3">
                Quick-add color swatches below or add custom color names &amp; hex codes. Customers can optionally pick a color without affecting size stock.
              </p>

              <div className="d-flex flex-wrap gap-1 mb-3">
                {COLOR_PRESETS.map((preset) => {
                  const alreadyAdded = colors.some(
                    (c) => c.name.trim().toLowerCase() === preset.name.toLowerCase()
                  );
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      disabled={alreadyAdded}
                      className={`btn btn-sm rounded-pill py-0 px-2 d-inline-flex align-items-center gap-1 ${
                        alreadyAdded ? 'btn-hb-outline opacity-50' : 'btn-hb-outline'
                      }`}
                      style={{ fontSize: '0.75rem' }}
                      onClick={() => addColorRow(preset)}
                    >
                      <span
                        className="rounded-circle border d-inline-block"
                        style={{
                          width: '10px',
                          height: '10px',
                          backgroundColor: preset.hex,
                          borderColor: 'rgba(0,0,0,0.2)',
                        }}
                      />
                      <span>+ {preset.name}</span>
                    </button>
                  );
                })}
              </div>

              {colors.length === 0 ? (
                <p className="text-muted small mb-0">
                  No colors added. Color selector will be hidden on the product page.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {colors.map((row, idx) => {
                    const safePickerHex = HEX_COLOR_REGEX.test((row.hex || '').trim())
                      ? row.hex.trim().length === 4
                        ? `#${row.hex.trim()[1]}${row.hex.trim()[1]}${row.hex.trim()[2]}${row.hex.trim()[2]}${row.hex.trim()[3]}${row.hex.trim()[3]}`
                        : row.hex.trim()
                      : '#ff69b4';
                    return (
                      <div key={idx} className="row g-2 align-items-center">
                        <div className="col-2 col-sm-1">
                          <input
                            type="color"
                            className="form-control form-control-color w-100 p-1"
                            style={{ height: '32px', cursor: 'pointer' }}
                            value={safePickerHex}
                            onChange={(e) => updateColorRow(idx, 'hex', e.target.value)}
                            title="Pick color"
                            aria-label={`Color picker for color ${idx + 1}`}
                          />
                        </div>
                        <div className="col-4 col-sm-5">
                          <input
                            type="text"
                            className="form-control form-control-sm hb-input"
                            placeholder="Color name (e.g. Pink)"
                            value={row.name}
                            onChange={(e) => updateColorRow(idx, 'name', e.target.value)}
                          />
                        </div>
                        <div className="col-4 col-sm-4">
                          <input
                            type="text"
                            className="form-control form-control-sm hb-input font-monospace"
                            placeholder="#ff69b4"
                            value={row.hex}
                            onChange={(e) => updateColorRow(idx, 'hex', e.target.value)}
                          />
                        </div>
                        <div className="col-2 text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            onClick={() => removeColorRow(idx)}
                            aria-label="Remove color"
                          >
                            <i className="bi bi-x" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {fieldErrors.colors && (
                <div className="text-danger small mt-2">{fieldErrors.colors}</div>
              )}
            </div>

            {/* Media: Images & Video */}
            <div className="hb-card p-4 mb-4">
              <h3 className="hb-serif h6 fw-bold mb-3">Product Media (Cloudinary)</h3>

              {/* Images */}
              <div className="mb-4">
                <label className="form-label small fw-semibold">
                  Product Images (up to 8 per upload)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="form-control hb-input"
                  onChange={handleImagesUpload}
                  disabled={uploadingImages}
                />
                {uploadingImages && (
                  <div className="small text-muted mt-2">
                    <span className="spinner-border spinner-border-sm me-2" />
                    Uploading images to Cloudinary...
                  </div>
                )}

                {images.length > 0 && (
                  <div className="row g-2 mt-2">
                    {images.map((img, idx) => (
                      <div key={img.publicId || idx} className="col-4 col-sm-3 col-md-2">
                        <div className="position-relative border rounded-3 overflow-hidden">
                          <img
                            src={img.url}
                            alt={`Product ${idx + 1}`}
                            className="w-100 object-fit-cover"
                            style={{ height: '90px' }}
                          />
                          <button
                            type="button"
                            className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 p-0 d-flex align-items-center justify-content-center rounded-circle"
                            style={{ width: '22px', height: '22px' }}
                            onClick={() => handleRemoveImage(img)}
                            aria-label="Remove image"
                          >
                            <i className="bi bi-x small" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video */}
              <div>
                <label className="form-label small fw-semibold">
                  Product Video (Optional, single file)
                </label>
                {video.url ? (
                  <div className="border rounded-3 p-3 bg-light">
                    <video
                      src={video.url}
                      controls
                      className="w-100 rounded-2 mb-2"
                      style={{ maxHeight: '240px' }}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-pill"
                      onClick={handleRemoveVideo}
                    >
                      <i className="bi bi-trash me-1" />
                      Remove Video
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="video/*"
                      className="form-control hb-input"
                      onChange={handleVideoUpload}
                      disabled={uploadingVideo}
                    />
                    {uploadingVideo && (
                      <div className="small text-muted mt-2">
                        <span className="spinner-border spinner-border-sm me-2" />
                        Uploading video to Cloudinary...
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Size Chart */}
            <div className="hb-card p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h3 className="hb-serif h6 fw-bold mb-0">Size Chart (Optional)</h3>
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    className={`btn ${
                      sizeChartType === 'text' ? 'btn-hb-primary' : 'btn-hb-outline'
                    }`}
                    onClick={() => {
                      setSizeChartType('text');
                      setSizeChartContent('');
                    }}
                  >
                    Text
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      sizeChartType === 'image' ? 'btn-hb-primary' : 'btn-hb-outline'
                    }`}
                    onClick={() => {
                      setSizeChartType('image');
                      setSizeChartContent('');
                    }}
                  >
                    Image
                  </button>
                </div>
              </div>

              {sizeChartType === 'text' ? (
                <textarea
                  rows={3}
                  className="form-control hb-input"
                  placeholder="e.g. S: Chest 19, Length 38 | M: Chest 20.5, Length 39..."
                  value={sizeChartContent}
                  onChange={(e) => setSizeChartContent(e.target.value)}
                />
              ) : sizeChartContent ? (
                <div className="border rounded-3 p-2 bg-light d-flex align-items-center gap-3">
                  <img
                    src={sizeChartContent}
                    alt="Size chart"
                    className="rounded-2 object-fit-cover"
                    style={{ width: '90px', height: '90px' }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger rounded-pill"
                    onClick={() => setSizeChartContent('')}
                  >
                    Remove Size Chart Image
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-control hb-input"
                    onChange={handleSizeChartImageUpload}
                    disabled={uploadingSizeChart}
                  />
                  {uploadingSizeChart && (
                    <div className="small text-muted mt-2">
                      <span className="spinner-border spinner-border-sm me-2" />
                      Uploading size chart...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Organization & Visibility */}
          <div className="col-12 col-lg-4">
            <div className="hb-card p-4 mb-4">
              <h3 className="hb-serif h6 fw-bold mb-3">Organization</h3>

              <div className="mb-3">
                <label htmlFor="prod-category" className="form-label small fw-semibold">
                  Category <span className="text-danger">*</span>
                </label>
                <select
                  id="prod-category"
                  className={`form-select hb-input ${fieldErrors.category ? 'is-invalid' : ''}`}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    clearFieldError('category');
                  }}
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <div className="text-danger small mt-1">{fieldErrors.category}</div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="prod-tags" className="form-label small fw-semibold">
                  Tags (comma separated)
                </label>
                <input
                  id="prod-tags"
                  type="text"
                  className="form-control hb-input"
                  placeholder="lawn, summer, festive, 3-piece"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>

              <hr style={{ borderColor: 'var(--hb-border)' }} />

              <div className="form-check form-switch mb-3">
                <input
                  id="prod-active"
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <label className="form-check-label small fw-medium" htmlFor="prod-active">
                  Active (visible in store)
                </label>
              </div>

              <div className="form-check form-switch">
                <input
                  id="prod-featured"
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <label className="form-check-label small fw-medium" htmlFor="prod-featured">
                  Featured Product
                </label>
              </div>
            </div>

            <div className="hb-card p-4">
              <button
                type="submit"
                disabled={saving || uploadingImages || uploadingVideo || uploadingSizeChart}
                className="btn btn-hb-primary w-100 py-2 rounded-3 mb-2"
              >
                {saving
                  ? 'Saving Product...'
                  : isEdit
                  ? 'Update Product'
                  : 'Create Product'}
              </button>
              <Link
                to="/products"
                className="btn btn-hb-outline w-100 py-2 rounded-3"
              >
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </form>

      <ConfirmModal
        show={showDeleteModal}
        title="Delete Product"
        message={`Are you sure you want to delete "${name}"? Its images and video will also be removed from Cloudinary.`}
        confirmText="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
