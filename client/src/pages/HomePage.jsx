import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  getPublicCategories,
  getPublicProducts,
  getPublicHeroSlides,
} from '../services/publicService';
import ProductCard from '../components/ProductCard';
import HeroSlider from '../components/HeroSlider';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStorefront = async () => {
      setLoading(true);
      try {
        const [cats, prods, slides] = await Promise.all([
          getPublicCategories().catch(() => []),
          getPublicProducts().catch(() => []),
          getPublicHeroSlides().catch(() => []),
        ]);
        setCategories(Array.isArray(cats) ? cats : []);
        setProducts(Array.isArray(prods) ? prods : []);
        setHeroSlides(Array.isArray(slides) ? slides : []);
      } finally {
        setLoading(false);
      }
    };
    loadStorefront();
  }, []);

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 4);
  const newArrivals = products.slice(0, 8);

  return (
    <div>
      {/* Hero Slider (or fallback banner if no slides configured) */}
      {heroSlides.length > 0 ? (
        <HeroSlider slides={heroSlides} />
      ) : (
        <section
        className="py-5 py-lg-6 border-bottom"
        style={{
          background:
            'linear-gradient(135deg, #fff5f8 0%, #fde8ef 55%, #ffffff 100%)',
          borderColor: 'var(--hb-border)',
        }}
      >
        <div className="container py-3 py-lg-4">
          <div className="row align-items-center g-4">
            <div className="col-12 col-lg-7">
              <span className="hb-brand-badge mb-3">
                <i className="bi bi-sparkles" />
                New Season Pret &amp; Festive Edit
              </span>
              <h1 className="hb-serif display-5 fw-bold mb-3" style={{ lineHeight: 1.15 }}>
                Effortless Elegance in{' '}
                <span style={{ color: 'var(--hb-accent-hover)' }}>Blush &amp; Grace</span>
              </h1>
              <p className="text-muted lead fs-6 mb-4" style={{ maxWidth: '520px' }}>
                Discover curated Pakistani pret, embroidered lawn, and timeless festive silhouettes crafted for every occasion.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="btn btn-hb-primary rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  <span>Shop Collection</span>
                  <i className="bi bi-arrow-right" />
                </Link>
                <Link
                  to="/track-order"
                  className="btn btn-hb-outline rounded-pill px-4 py-2"
                >
                  Track Your Order
                </Link>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div
                className="hb-card p-4 text-center"
                style={{
                  background:
                    'radial-gradient(circle at top, #ffffff 0%, #fff2f6 100%)',
                }}
              >
                <div
                  className="hb-cursive display-4 mb-2"
                  style={{ color: 'var(--hb-accent-hover)' }}
                >
                  Hello Barbies
                </div>
                <p className="text-muted small mb-3">
                  Cash on Delivery Across Pakistan • EasyPaisa Accepted
                </p>
                <div className="row g-2 text-start small">
                  <div className="col-6">
                    <div className="p-2 rounded-3 bg-white border" style={{ borderColor: 'var(--hb-border)' }}>
                      <i className="bi bi-truck me-1" style={{ color: 'var(--hb-accent)' }} />
                      Fast Dispatch
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 rounded-3 bg-white border" style={{ borderColor: 'var(--hb-border)' }}>
                      <i className="bi bi-shield-check me-1" style={{ color: 'var(--hb-accent)' }} />
                      Quality Fabrics
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </section>
      )}

      {/* Category Circles */}
      {categories.length > 0 && (
        <section className="py-5 container">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <div>
              <h2 className="hb-serif h4 fw-bold mb-1">Shop by Category</h2>
              <p className="text-muted small mb-0">Explore our signature collections</p>
            </div>
            <Link to="/shop" className="text-decoration-none small fw-semibold" style={{ color: 'var(--hb-accent-hover)' }}>
              View All <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>

          <div className="d-flex gap-4 overflow-auto pb-2">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/shop?category=${cat._id}`}
                className="text-decoration-none text-center flex-shrink-0"
                style={{ width: '110px' }}
              >
                <div
                  className="mx-auto mb-2 rounded-circle overflow-hidden border d-flex align-items-center justify-content-center"
                  style={{
                    width: '92px',
                    height: '92px',
                    borderColor: 'var(--hb-border)',
                    backgroundColor: 'var(--hb-blush-50)',
                  }}
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-100 h-100 object-fit-cover"
                    />
                  ) : (
                    <i
                      className="bi bi-stars fs-2"
                      style={{ color: 'var(--hb-accent-hover)' }}
                    />
                  )}
                </div>
                <div className="small fw-semibold text-dark text-truncate">{cat.name}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section
          className="py-5"
          style={{ backgroundColor: 'var(--hb-blush-50)' }}
        >
          <div className="container">
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div>
                <h2 className="hb-serif h4 fw-bold mb-1">Featured Collection</h2>
                <p className="text-muted small mb-0">Handpicked customer favorites</p>
              </div>
              <Link to="/shop" className="text-decoration-none small fw-semibold" style={{ color: 'var(--hb-accent-hover)' }}>
                Shop All <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>

            <div className="row g-3 g-md-4">
              {featuredProducts.map((product) => (
                <div key={product._id} className="col-6 col-md-4 col-lg-3">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* New Arrivals */}
      <section className="py-5 container">
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div>
            <h2 className="hb-serif h4 fw-bold mb-1">New Arrivals</h2>
            <p className="text-muted small mb-0">Freshly added to our boutique</p>
          </div>
          <Link to="/shop" className="btn btn-sm btn-hb-outline rounded-pill px-3">
            Explore Shop
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border hb-spinner mb-2" role="status" />
            <p className="text-muted small mb-0">Loading collection...</p>
          </div>
        ) : newArrivals.length === 0 ? (
          <div className="hb-card p-5 text-center">
            <p className="text-muted mb-0">New collection pieces are arriving soon.</p>
          </div>
        ) : (
          <div className="row g-3 g-md-4">
            {newArrivals.map((product) => (
              <div key={product._id} className="col-6 col-md-4 col-lg-3">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
