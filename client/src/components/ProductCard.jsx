import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  const images = Array.isArray(product.images)
    ? product.images.filter((img) => img?.url)
    : [];
  const hasMultiple = images.length > 1;

  const [imgIndex, setImgIndex] = useState(0);
  const touchStartX = useRef(null);
  const didSwipe = useRef(false);

  const safeIndex = imgIndex < images.length ? imgIndex : 0;
  const activeThumb = images[safeIndex]?.url;

  const hasSale =
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.price;

  const totalStock = Array.isArray(product.sizes)
    ? product.sizes.reduce((sum, s) => sum + (Number(s.stock) || 0), 0)
    : 0;
  const isOutOfStock = totalStock <= 0;

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev + 1) % images.length);
  };

  const handleDotClick = (e, idx) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex(idx);
  };

  const handleMouseEnter = () => {
    if (hasMultiple && safeIndex === 0) {
      setImgIndex(1);
    }
  };

  const handleMouseLeave = () => {
    if (hasMultiple) {
      setImgIndex(0);
    }
  };

  const handleTouchStart = (e) => {
    if (!hasMultiple) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
    didSwipe.current = false;
  };

  const handleTouchEnd = (e) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 30) {
      didSwipe.current = true;
      if (diff > 0) {
        setImgIndex((prev) => (prev + 1) % images.length);
      } else {
        setImgIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    }
    touchStartX.current = null;
  };

  const handleLinkClick = (e) => {
    if (didSwipe.current) {
      e.preventDefault();
      didSwipe.current = false;
    }
  };

  return (
    <Link
      to={`/product/${product._id}`}
      onClick={handleLinkClick}
      className="text-decoration-none text-reset d-block h-100"
    >
      <div className="hb-card hb-product-card h-100 overflow-hidden d-flex flex-column">
        <div
          className="position-relative hb-product-img-wrap"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {activeThumb ? (
            <img
              src={activeThumb}
              alt={`${product.name} ${safeIndex + 1}`}
              className="w-100 h-100 object-fit-cover"
              loading="lazy"
            />
          ) : (
            <div
              className="w-100 h-100 d-flex align-items-center justify-content-center"
              style={{ backgroundColor: 'var(--hb-blush-50)', color: 'var(--hb-accent)' }}
            >
              <i className="bi bi-bag-heart fs-1" />
            </div>
          )}

          {isOutOfStock ? (
            <span className="badge bg-dark position-absolute top-0 start-0 m-2 rounded-pill px-2 py-1">
              Out of Stock
            </span>
          ) : hasSale ? (
            <span
              className="badge position-absolute top-0 start-0 m-2 rounded-pill px-2 py-1"
              style={{ backgroundColor: 'var(--hb-accent)' }}
            >
              Sale
            </span>
          ) : null}

          {product.isFeatured && !isOutOfStock && (
            <span
              className="badge position-absolute top-0 end-0 m-2 rounded-pill px-2 py-1"
              style={{
                backgroundColor: 'rgba(255,255,255,0.92)',
                color: 'var(--hb-accent-hover)',
              }}
            >
              <i className="bi bi-stars me-1" />
              Featured
            </span>
          )}

          {/* Multi-Image Carousel Controls (only when > 1 image) */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous product image"
                className="hb-card-arrow btn position-absolute top-50 start-0 translate-middle-y ms-1 rounded-circle p-0 d-none d-md-flex align-items-center justify-content-center shadow-sm"
                style={{
                  width: '28px',
                  height: '28px',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  color: 'var(--hb-accent-hover)',
                  border: '1px solid var(--hb-border)',
                }}
              >
                <i className="bi bi-chevron-left" style={{ fontSize: '0.75rem' }} />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next product image"
                className="hb-card-arrow btn position-absolute top-50 end-0 translate-middle-y me-1 rounded-circle p-0 d-none d-md-flex align-items-center justify-content-center shadow-sm"
                style={{
                  width: '28px',
                  height: '28px',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  color: 'var(--hb-accent-hover)',
                  border: '1px solid var(--hb-border)',
                }}
              >
                <i className="bi bi-chevron-right" style={{ fontSize: '0.75rem' }} />
              </button>

              {/* Image counter badge */}
              <span
                className="badge position-absolute bottom-0 end-0 m-2 rounded-pill px-2 py-1"
                style={{
                  backgroundColor: 'rgba(44, 30, 36, 0.7)',
                  color: '#ffffff',
                  fontSize: '0.68rem',
                  fontWeight: 600,
                }}
              >
                {safeIndex + 1} / {images.length}
              </span>

              {/* Small indicator dots */}
              <div className="position-absolute bottom-0 start-50 translate-middle-x mb-2 d-flex align-items-center gap-1">
                {images.slice(0, 5).map((img, idx) => (
                  <button
                    key={img.publicId || idx}
                    type="button"
                    onClick={(e) => handleDotClick(e, idx)}
                    aria-label={`View image ${idx + 1}`}
                    className="border-0 p-0 rounded-circle"
                    style={{
                      width: idx === safeIndex ? '8px' : '6px',
                      height: idx === safeIndex ? '8px' : '6px',
                      backgroundColor:
                        idx === safeIndex
                          ? 'var(--hb-accent)'
                          : 'rgba(255, 255, 255, 0.8)',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.25)',
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-3 d-flex flex-column flex-grow-1 justify-content-between">
          <div>
            {product.category?.name && (
              <div
                className="text-uppercase text-muted mb-1"
                style={{ fontSize: '0.7rem', letterSpacing: '0.07em' }}
              >
                {product.category.name}
              </div>
            )}
            <h3 className="hb-serif h6 fw-semibold mb-2 text-truncate">{product.name}</h3>
          </div>

          <div className="d-flex align-items-center gap-2">
            {hasSale ? (
              <>
                <span className="fw-bold" style={{ color: 'var(--hb-accent-hover)' }}>
                  PKR {Number(product.salePrice).toLocaleString()}
                </span>
                <span className="text-muted text-decoration-line-through small">
                  PKR {Number(product.price).toLocaleString()}
                </span>
              </>
            ) : (
              <span className="fw-bold">
                PKR {Number(product.price).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
