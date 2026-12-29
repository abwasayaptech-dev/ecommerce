import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getPublicProductById, getPublicProducts } from '../services/publicService';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { items: cartItems, addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      setActiveImageIndex(0);
      setSelectedSize('');
      setSelectedColor(null);
      setQuantity(1);
      setAddedFeedback(false);

      try {
        const data = await getPublicProductById(id);
        setProduct(data);

        // Pre-select first in-stock size
        const firstInStock = Array.isArray(data.sizes)
          ? data.sizes.find((s) => Math.max(0, Number(s.stock) || 0) > 0)
          : null;
        if (firstInStock) {
          setSelectedSize(firstInStock.size);
        }

        // Load related products in same category
        const catId =
          typeof data.category === 'object' ? data.category?._id : data.category;
        if (catId) {
          const allInCat = await getPublicProducts({ category: catId }).catch(() => []);
          const filtered = (Array.isArray(allInCat) ? allInCat : [])
            .filter((p) => p._id !== data._id)
            .slice(0, 4);
          setRelated(filtered);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Product not found.');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border hb-spinner mb-2" role="status" />
        <p className="text-muted small mb-0">Loading product details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container py-5">
        <div className="hb-card p-5 text-center mx-auto" style={{ maxWidth: '520px' }}>
          <h1 className="hb-serif h4 fw-bold mb-2">Product Unavailable</h1>
          <p className="text-muted small mb-4">{error || 'This item could not be found.'}</p>
          <Link to="/shop" className="btn btn-hb-primary rounded-pill px-4">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const images = Array.isArray(product.images)
    ? product.images.filter((img) => img?.url)
    : [];
  const hasMultipleImages = images.length > 1;
  const safeImageIndex = activeImageIndex < images.length ? activeImageIndex : 0;
  const activeImage = images[safeImageIndex]?.url || '';

  const handlePrevImage = () => {
    if (!hasMultipleImages) return;
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = () => {
    if (!hasMultipleImages) return;
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  };

  const handleTouchStart = (e) => {
    if (!hasMultipleImages) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (!hasMultipleImages || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 35) {
      if (diff > 0) {
        handleNextImage();
      } else {
        handlePrevImage();
      }
    }
    touchStartX.current = null;
  };
  const hasSale =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.price;

  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const colors = Array.isArray(product.colors)
    ? product.colors.filter((c) => c?.name && c?.hex)
    : [];
  const selectedSizeObj = sizes.find((s) => s.size === selectedSize);
  const maxStock = selectedSizeObj ? Math.max(0, Number(selectedSizeObj.stock) || 0) : 0;
  const allOutOfStock =
    sizes.length === 0 || sizes.every((s) => Math.max(0, Number(s.stock) || 0) <= 0);

  // Stock is shared across all color selections of the same product + size
  const qtyInCart = selectedSize
    ? cartItems
        .filter((item) => item.productId === product._id && item.size === selectedSize)
        .reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0)
    : 0;
  const remainingStock = Math.max(0, maxStock - qtyInCart);
  const effectiveQuantity =
    remainingStock > 0 ? Math.min(Math.max(1, quantity), remainingStock) : 0;
  const canAddToCart = Boolean(selectedSize) && maxStock > 0 && remainingStock > 0;
  const canBuyNow =
    Boolean(selectedSize) && maxStock > 0 && (remainingStock > 0 || qtyInCart > 0);

  const handleSizeSelect = (sizeObj) => {
    const sizeStock = Math.max(0, Number(sizeObj.stock) || 0);
    if (sizeStock <= 0) return;
    setSelectedSize(sizeObj.size);
    const alreadyInBag = cartItems
      .filter((item) => item.productId === product._id && item.size === sizeObj.size)
      .reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
    const nextRemaining = Math.max(0, sizeStock - alreadyInBag);
    setQuantity((q) => (nextRemaining > 0 ? Math.min(Math.max(1, q), nextRemaining) : 1));
    setAddedFeedback(false);
  };

  const handleColorSelect = (colorObj) => {
    setSelectedColor((prev) =>
      prev && prev.name === colorObj.name ? null : { name: colorObj.name, hex: colorObj.hex }
    );
    setAddedFeedback(false);
  };

  const handleAddToCart = () => {
    if (!canAddToCart || effectiveQuantity < 1 || effectiveQuantity > remainingStock) return;
    addToCart(product, selectedSize, effectiveQuantity, maxStock, selectedColor);
    const nextRemaining = Math.max(0, remainingStock - effectiveQuantity);
    setQuantity(nextRemaining > 0 ? Math.min(1, nextRemaining) : 1);
    setAddedFeedback(true);
  };

  const handleBuyNow = () => {
    if (!canBuyNow) return;
    if (remainingStock > 0 && effectiveQuantity >= 1) {
      addToCart(product, selectedSize, effectiveQuantity, maxStock, selectedColor);
    }
    navigate('/checkout');
  };

  return (
    <div className="container py-4 py-lg-5">
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb small mb-0">
          <li className="breadcrumb-item">
            <Link to="/" className="text-decoration-none text-muted">
              Home
            </Link>
          </li>
          <li className="breadcrumb-item">
            <Link to="/shop" className="text-decoration-none text-muted">
              Shop
            </Link>
          </li>
          {product.category?.name && (
            <li className="breadcrumb-item">
              <Link
                to={`/shop?category=${product.category._id}`}
                className="text-decoration-none text-muted"
              >
                {product.category.name}
              </Link>
            </li>
          )}
          <li className="breadcrumb-item active" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="row g-4 g-lg-5">
        {/* Left: Image Gallery + Video */}
        <div className="col-12 col-lg-6">
          <div
            className="hb-card overflow-hidden mb-3 position-relative"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{ touchAction: 'pan-y' }}
          >
            {activeImage ? (
              <img
                src={activeImage}
                alt={`${product.name} ${safeImageIndex + 1}`}
                className="w-100 object-fit-cover d-block"
                style={{ maxHeight: '540px', minHeight: '340px' }}
              />
            ) : (
              <div
                className="d-flex align-items-center justify-content-center"
                style={{ height: '420px', backgroundColor: 'var(--hb-blush-50)' }}
              >
                <i className="bi bi-bag-heart display-3" style={{ color: 'var(--hb-accent)' }} />
              </div>
            )}

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous image"
                  className="btn position-absolute top-50 start-0 translate-middle-y ms-2 ms-sm-3 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
                  style={{
                    width: '38px',
                    height: '38px',
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    color: 'var(--hb-accent-hover)',
                    border: '1px solid var(--hb-border)',
                  }}
                >
                  <i className="bi bi-chevron-left" />
                </button>

                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next image"
                  className="btn position-absolute top-50 end-0 translate-middle-y me-2 me-sm-3 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
                  style={{
                    width: '38px',
                    height: '38px',
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    color: 'var(--hb-accent-hover)',
                    border: '1px solid var(--hb-border)',
                  }}
                >
                  <i className="bi bi-chevron-right" />
                </button>

                <span
                  className="badge position-absolute bottom-0 end-0 m-2 m-sm-3 rounded-pill px-3 py-1"
                  style={{
                    backgroundColor: 'rgba(44, 30, 36, 0.72)',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  {safeImageIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {hasMultipleImages && (
            <div className="d-flex gap-2 overflow-auto pb-2 mb-3">
              {images.map((img, idx) => (
                <button
                  key={img.publicId || idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`p-0 border rounded-3 overflow-hidden flex-shrink-0 ${
                    idx === safeImageIndex ? 'border-2' : ''
                  }`}
                  style={{
                    width: '74px',
                    height: '74px',
                    borderColor:
                      idx === safeImageIndex ? 'var(--hb-accent-hover)' : 'var(--hb-border)',
                  }}
                >
                  <img
                    src={img.url}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-100 h-100 object-fit-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {product.video?.url && (
            <div className="hb-card p-3">
              <div className="small fw-semibold mb-2">
                <i className="bi bi-play-circle me-1" style={{ color: 'var(--hb-accent)' }} />
                Product Video
              </div>
              <video
                src={product.video.url}
                controls
                className="w-100 rounded-3"
                style={{ maxHeight: '320px' }}
              />
            </div>
          )}
        </div>

        {/* Right: Product Info & Size Selector */}
        <div className="col-12 col-lg-6">
          {product.category?.name && (
            <span className="hb-brand-badge mb-2">{product.category.name}</span>
          )}
          <h1 className="hb-serif h2 fw-bold mb-2">{product.name}</h1>

          <div className="d-flex align-items-center gap-3 mb-3">
            {hasSale ? (
              <>
                <span className="fs-4 fw-bold" style={{ color: 'var(--hb-accent-hover)' }}>
                  PKR {Number(product.salePrice).toLocaleString()}
                </span>
                <span className="text-muted text-decoration-line-through fs-6">
                  PKR {Number(product.price).toLocaleString()}
                </span>
                <span
                  className="badge rounded-pill"
                  style={{ backgroundColor: 'var(--hb-accent)' }}
                >
                  Sale
                </span>
              </>
            ) : (
              <span className="fs-4 fw-bold">
                PKR {Number(product.price).toLocaleString()}
              </span>
            )}
          </div>

          {product.description && (
            <p className="text-muted mb-4" style={{ whiteSpace: 'pre-line' }}>
              {product.description}
            </p>
          )}

          {/* Prominent Out of Stock Banner when ALL sizes are 0 */}
          {allOutOfStock && (
            <div
              className="alert d-flex align-items-center gap-2 fw-bold rounded-3 mb-4 py-3 px-3"
              role="status"
              style={{
                backgroundColor: '#2c1e24',
                color: '#ffffff',
                border: 'none',
                fontSize: '1rem',
              }}
            >
              <i className="bi bi-x-circle-fill fs-5" style={{ color: '#f9cddc' }} />
              <span>Out of Stock — Currently unavailable in all sizes</span>
            </div>
          )}

          {/* Size Selector */}
          <div className="mb-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span className="small fw-semibold">Select Size</span>
              {selectedSizeObj && maxStock > 0 && (
                <span
                  className="badge rounded-pill px-3 py-2 fw-bold d-inline-flex align-items-center gap-1"
                  style={{
                    fontSize: '0.9rem',
                    backgroundColor:
                      maxStock <= 3 ? '#fde6ee' : 'var(--hb-blush-50)',
                    color:
                      maxStock <= 3 ? '#b02a5b' : 'var(--hb-text)',
                    border: `1px solid ${
                      maxStock <= 3 ? '#f0a6c0' : 'var(--hb-border)'
                    }`,
                  }}
                >
                  <i
                    className={`bi ${
                      maxStock <= 3
                        ? 'bi-exclamation-circle-fill'
                        : 'bi-check-circle-fill'
                    }`}
                    style={{
                      color:
                        maxStock <= 3
                          ? '#c04674'
                          : 'var(--hb-accent)',
                    }}
                  />
                  {maxStock <= 3
                    ? `Only ${maxStock} left in size ${selectedSizeObj.size}!`
                    : `${maxStock} left in size ${selectedSizeObj.size}`}
                </span>
              )}
            </div>

            {sizes.length === 0 ? (
              <div className="alert alert-light border small mb-0">
                Currently out of stock.
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const sizeStock = Math.max(0, Number(s.stock) || 0);
                  const isOut = sizeStock <= 0;
                  const isSelected = selectedSize === s.size;
                  return (
                    <button
                      key={s.size}
                      type="button"
                      disabled={isOut}
                      onClick={() => handleSizeSelect(s)}
                      className={`btn rounded-pill px-3 py-2 small fw-semibold ${
                        isSelected
                          ? 'btn-hb-primary'
                          : isOut
                          ? 'btn-outline-secondary opacity-75'
                          : 'btn-hb-outline'
                      }`}
                    >
                      <span className={isOut ? 'text-decoration-line-through me-1' : ''}>
                        {s.size}
                      </span>
                      {isOut ? ' — Out of Stock' : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Color Swatches (only when product has colors) */}
          {colors.length > 0 && (
            <div className="mb-4">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="small fw-semibold">
                  Select Color:{' '}
                  <span className="fw-normal text-muted">
                    {selectedColor ? selectedColor.name : 'Optional'}
                  </span>
                </span>
                {selectedColor && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none small"
                    style={{ color: 'var(--hb-accent-hover)' }}
                    onClick={() => setSelectedColor(null)}
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                {colors.map((c) => {
                  const isSelected = selectedColor?.name === c.name;
                  return (
                    <button
                      key={`${c.name}-${c.hex}`}
                      type="button"
                      onClick={() => handleColorSelect(c)}
                      title={c.name}
                      aria-label={`Color ${c.name}${isSelected ? ' (selected)' : ''}`}
                      aria-pressed={isSelected}
                      className="btn p-0 rounded-circle d-inline-flex align-items-center justify-content-center"
                      style={{
                        width: '34px',
                        height: '34px',
                        backgroundColor: c.hex,
                        border: isSelected
                          ? '2px solid #ffffff'
                          : '1px solid rgba(44, 30, 36, 0.22)',
                        boxShadow: isSelected
                          ? '0 0 0 2px var(--hb-accent-hover)'
                          : 'inset 0 0 0 1px rgba(255,255,255,0.2)',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                        transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity, Add to Bag & Buy Now */}
          <div className="mb-4">
            <div className="d-flex flex-wrap align-items-center gap-2 gap-sm-3">
              <div className="input-group" style={{ width: '126px' }}>
                <button
                  type="button"
                  className="btn btn-hb-outline"
                  onClick={() => setQuantity(Math.max(1, effectiveQuantity - 1))}
                  disabled={!canAddToCart || effectiveQuantity <= 1}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <input
                  type="text"
                  readOnly
                  className="form-control text-center bg-white fw-semibold"
                  value={effectiveQuantity}
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  className="btn btn-hb-outline"
                  onClick={() => setQuantity(Math.min(remainingStock, effectiveQuantity + 1))}
                  disabled={!canAddToCart || effectiveQuantity >= remainingStock}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!canAddToCart}
                onClick={handleAddToCart}
                className="btn btn-hb-outline rounded-pill px-4 py-2 flex-grow-1 flex-sm-grow-0 d-inline-flex align-items-center justify-content-center gap-2"
                style={{
                  borderColor: canAddToCart ? 'var(--hb-accent)' : undefined,
                  color: canAddToCart ? 'var(--hb-accent-hover)' : undefined,
                  fontWeight: 600,
                }}
              >
                <i className="bi bi-bag-plus" />
                <span>{allOutOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>

              {!allOutOfStock && (
                <button
                  type="button"
                  disabled={!canBuyNow}
                  onClick={handleBuyNow}
                  className="btn btn-hb-primary rounded-pill px-4 py-2 flex-grow-1 flex-sm-grow-0 d-inline-flex align-items-center justify-content-center gap-2"
                >
                  <i className="bi bi-lightning-charge-fill" />
                  <span>Buy Now</span>
                </button>
              )}
            </div>

            {selectedSizeObj && maxStock > 0 && qtyInCart > 0 && (
              <div className="small text-muted mt-2">
                {remainingStock === 0
                  ? `All ${maxStock} available in size ${selectedSizeObj.size} are already in your bag.`
                  : `${qtyInCart} already in your bag · ${remainingStock} more available.`}
              </div>
            )}
            {selectedSizeObj && maxStock > 0 && remainingStock > 0 && effectiveQuantity >= remainingStock && (
              <div className="small mt-1" style={{ color: '#b02a5b' }}>
                Maximum available quantity ({remainingStock}) selected.
              </div>
            )}
          </div>

          {addedFeedback && (
            <div
              className="alert py-2 px-3 small rounded-3 d-flex align-items-center justify-content-between mb-4"
              style={{
                backgroundColor: 'var(--hb-blush-100)',
                color: 'var(--hb-accent-hover)',
                borderColor: 'var(--hb-border)',
              }}
            >
              <span>
                <i className="bi bi-check-circle-fill me-2" />
                Added <strong>{product.name}</strong> ({selectedSize}
                {selectedColor ? `, ${selectedColor.name}` : ''}) to your bag!
              </span>
              <Link to="/cart" className="fw-bold text-decoration-none" style={{ color: 'var(--hb-accent-hover)' }}>
                View Bag &rarr;
              </Link>
            </div>
          )}

          {/* Tags */}
          {Array.isArray(product.tags) && product.tags.length > 0 && (
            <div className="mb-4 d-flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="badge rounded-pill text-dark fw-normal px-3 py-2"
                  style={{ backgroundColor: 'var(--hb-blush-50)', border: '1px solid var(--hb-border)' }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Size Chart */}
          {product.sizeChart?.content && (
            <div className="hb-card p-3 overflow-hidden" style={{ maxWidth: '100%' }}>
              <h2 className="hb-serif h6 fw-bold mb-2">
                <i className="bi bi-rulers me-2" style={{ color: 'var(--hb-accent)' }} />
                Size Chart
              </h2>
              {product.sizeChart.type === 'image' ? (
                <img
                  src={product.sizeChart.content}
                  alt="Size chart"
                  className="img-fluid rounded-3 d-block mx-auto"
                  style={{ maxWidth: '100%', height: 'auto' }}
                />
              ) : (
                <p className="text-muted small mb-0 text-break" style={{ whiteSpace: 'pre-line' }}>
                  {product.sizeChart.content}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-5 pt-4 border-top" style={{ borderColor: 'var(--hb-border)' }}>
          <h2 className="hb-serif h4 fw-bold mb-4">You May Also Like</h2>
          <div className="row g-3 g-md-4">
            {related.map((item) => (
              <div key={item._id} className="col-6 col-md-4 col-lg-3">
                <ProductCard product={item} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
