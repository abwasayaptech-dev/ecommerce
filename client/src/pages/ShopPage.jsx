import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPublicCategories, getPublicProducts } from '../services/publicService';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || '');
  }, [searchParams]);

  useEffect(() => {
    const loadShop = async () => {
      setLoading(true);
      try {
        const [prods, cats] = await Promise.all([
          getPublicProducts().catch(() => []),
          getPublicCategories().catch(() => []),
        ]);
        setProducts(Array.isArray(prods) ? prods : []);
        setCategories(Array.isArray(cats) ? cats : []);
      } finally {
        setLoading(false);
      }
    };
    loadShop();
  }, []);

  const handleCategoryChange = (catValue) => {
    setSelectedCategory(catValue);
    if (catValue) {
      setSearchParams({ category: catValue });
    } else {
      setSearchParams({});
    }
  };

  // Resolve URL category param (supports both slug and _id)
  const activeCategoryValue = useMemo(() => {
    if (!selectedCategory) return '';
    const match = categories.find(
      (c) =>
        c.slug === selectedCategory.toLowerCase() || c._id === selectedCategory
    );
    return match ? match.slug || match._id : selectedCategory;
  }, [categories, selectedCategory]);

  const getEffectivePrice = (p) =>
    p.salePrice !== null && p.salePrice !== undefined && p.salePrice < p.price
      ? p.salePrice
      : p.price;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const catParamLower = selectedCategory.trim().toLowerCase();
    const list = products.filter((p) => {
      const catId = typeof p.category === 'object' ? p.category?._id : p.category;
      const catSlug =
        typeof p.category === 'object' ? (p.category?.slug || '').toLowerCase() : '';
      const matchesCat =
        !selectedCategory || catId === selectedCategory || catSlug === catParamLower;
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q)));
      return matchesCat && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return list;
  }, [products, selectedCategory, search, sortBy]);

  return (
    <div className="container py-4 py-lg-5">
      <div className="mb-4">
        <h1 className="hb-serif h2 fw-bold mb-1">Shop All</h1>
        <p className="text-muted small mb-0">
          Browse our full collection of feminine pret &amp; festive wear.
        </p>
      </div>

      {/* Filters */}
      <div className="hb-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted">
                <i className="bi bi-search" />
              </span>
              <input
                type="text"
                className="form-control border-start-0 hb-input"
                placeholder="Search dresses, lawn, festive..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-6 col-md-4">
            <select
              className="form-select hb-input"
              value={activeCategoryValue}
              onChange={(e) => handleCategoryChange(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.slug || cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-3">
            <select
              className="form-select hb-input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border hb-spinner mb-2" role="status" />
          <p className="text-muted small mb-0">Loading products...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="hb-card p-5 text-center">
          <div className="hb-stat-icon mx-auto mb-3">
            <i className="bi bi-bag-heart" />
          </div>
          <h2 className="hb-serif h5 fw-bold mb-1">No Products Found</h2>
          <p className="text-muted small mb-3">
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            className="btn btn-hb-outline btn-sm rounded-pill px-4"
            onClick={() => {
              setSearch('');
              handleCategoryChange('');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="row g-3 g-md-4">
          {filteredProducts.map((product) => (
            <div key={product._id} className="col-6 col-md-4 col-lg-3">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
