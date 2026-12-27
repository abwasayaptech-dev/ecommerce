import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';

export default function HeroSlider({ slides = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = slides.length;
  const safeIndex = activeIndex < count ? activeIndex : 0;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Auto-slide every 4.5 seconds
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(goNext, 4500);
    return () => clearInterval(timer);
  }, [count, isPaused, goNext]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) {
      setIsPaused(false);
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (diff > 40) {
      goNext();
    } else if (diff < -40) {
      goPrev();
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  if (count === 0) return null;

  return (
    <section
      className="position-relative overflow-hidden border-bottom"
      style={{ borderColor: 'var(--hb-border)', backgroundColor: 'var(--hb-blush-50)' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Featured promotions"
    >
      {/* Slides Track */}
      <div
        className="d-flex"
        style={{
          transform: `translateX(-${safeIndex * 100}%)`,
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {slides.map((slide, idx) => {
          const hasOverlay = Boolean(slide.title || slide.subtitle || slide.buttonText);
          const linkTarget = slide.buttonLink || '/shop';
          const isExternal = /^https?:\/\//i.test(linkTarget);

          return (
            <div
              key={slide._id || idx}
              className="w-100 flex-shrink-0 position-relative"
              style={{ height: 'clamp(320px, 50vw, 540px)' }}
            >
              <img
                src={slide.image}
                alt={slide.title || `Hero slide ${idx + 1}`}
                className="w-100 h-100 object-fit-cover"
              />

              {hasOverlay && (
                <div
                  className="position-absolute inset-0 top-0 start-0 w-100 h-100 d-flex align-items-center"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(44, 30, 36, 0.52) 0%, rgba(44, 30, 36, 0.18) 55%, rgba(44, 30, 36, 0.0) 100%)',
                  }}
                >
                  <div className="container px-4 px-md-5">
                    <div
                      className="p-3 p-md-4 rounded-4 shadow-sm"
                      style={{
                        maxWidth: '490px',
                        backgroundColor: 'rgba(255, 248, 250, 0.9)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid var(--hb-border)',
                      }}
                    >
                      {slide.title && (
                        <h1
                          className="hb-serif fw-bold mb-2"
                          style={{
                            fontSize: 'clamp(1.4rem, 3vw, 2.35rem)',
                            lineHeight: 1.15,
                            color: 'var(--hb-text)',
                          }}
                        >
                          {slide.title}
                        </h1>
                      )}
                      {slide.subtitle && (
                        <p className="text-muted small mb-3" style={{ fontSize: '0.95rem' }}>
                          {slide.subtitle}
                        </p>
                      )}
                      {slide.buttonText &&
                        (isExternal ? (
                          <a
                            href={linkTarget}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-hb-primary rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
                          >
                            <span>{slide.buttonText}</span>
                            <i className="bi bi-arrow-right" />
                          </a>
                        ) : (
                          <Link
                            to={linkTarget}
                            className="btn btn-hb-primary rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
                          >
                            <span>{slide.buttonText}</span>
                            <i className="bi bi-arrow-right" />
                          </Link>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Prev / Next Arrows */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="btn position-absolute top-50 start-0 translate-middle-y ms-2 ms-md-3 rounded-circle d-flex align-items-center justify-content-center shadow-sm"
            style={{
              width: '40px',
              height: '40px',
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              color: 'var(--hb-accent-hover)',
              border: '1px solid var(--hb-border)',
            }}
          >
            <i className="bi bi-chevron-left" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="btn position-absolute top-50 end-0 translate-middle-y me-2 me-md-3 rounded-circle d-flex align-items-center justify-content-center shadow-sm"
            style={{
              width: '40px',
              height: '40px',
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              color: 'var(--hb-accent-hover)',
              border: '1px solid var(--hb-border)',
            }}
          >
            <i className="bi bi-chevron-right" />
          </button>

          {/* Dot Indicators */}
          <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 d-flex align-items-center gap-2">
            {slides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={slide._id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className="border-0 p-0 rounded-pill"
                  style={{
                    width: isActive ? '26px' : '9px',
                    height: '9px',
                    backgroundColor: isActive
                      ? 'var(--hb-accent)'
                      : 'rgba(255, 255, 255, 0.78)',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    transition: 'all 0.25s ease',
                  }}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
