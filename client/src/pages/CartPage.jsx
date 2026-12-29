import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { getPublicProductById } from '../services/publicService';

const getAvailableStock = (item) => {
  if (item.maxStock === undefined || item.maxStock === null || item.maxStock === '') {
    return 0;
  }
  const parsed = Number(item.maxStock);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
};

export default function CartPage() {
  const {
    items,
    subtotal,
    deliveryCharges,
    total,
    updateQuantity,
    syncStock,
    removeFromCart,
  } = useCart();

  const [checkingStock, setCheckingStock] = useState(false);
  const [stockCheckError, setStockCheckError] = useState('');

  const productIdsKey = Array.from(new Set(items.map((item) => item.productId)))
    .sort()
    .join(',');

  useEffect(() => {
    if (!productIdsKey) return;
    let active = true;
    const ids = productIdsKey.split(',');

    const refreshLiveStock = async () => {
      setCheckingStock(true);
      setStockCheckError('');
      const productMap = {};
      let failedAny = false;

      await Promise.all(
        ids.map(async (productId) => {
          try {
            const product = await getPublicProductById(productId);
            productMap[productId] = product;
          } catch (err) {
            if (err.response?.status === 404) {
              productMap[productId] = null;
            } else {
              failedAny = true;
            }
          }
        })
      );

      if (!active) return;
      if (Object.keys(productMap).length > 0) {
        syncStock(productMap);
      }
      if (failedAny) {
        setStockCheckError(
          'Could not verify live stock for all items. Availability will be re-checked during checkout.'
        );
      }
      setCheckingStock(false);
    };

    refreshLiveStock();
    return () => {
      active = false;
    };
  }, [productIdsKey, syncStock]);

  if (items.length === 0) {
    return (
      <div className="container py-5">
        <div className="hb-card p-5 text-center mx-auto" style={{ maxWidth: '520px' }}>
          <div className="hb-stat-icon mx-auto mb-3" style={{ width: '60px', height: '60px' }}>
            <i className="bi bi-bag-heart fs-3" />
          </div>
          <h1 className="hb-serif h4 fw-bold mb-2">Your Shopping Bag is Empty</h1>
          <p className="text-muted small mb-4">
            Explore our latest pret &amp; festive pieces and add your favorites to the bag.
          </p>
          <Link to="/shop" className="btn btn-hb-primary rounded-pill px-4 py-2">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const getCombinedQtyForSize = (productId, size) =>
    items
      .filter((entry) => entry.productId === productId && entry.size === size)
      .reduce((sum, entry) => sum + (Number(entry.quantity) || 0), 0);

  const hasStockIssue = items.some((item) => {
    const stock = getAvailableStock(item);
    const combinedQty = getCombinedQtyForSize(item.productId, item.size);
    return stock <= 0 || combinedQty > stock;
  });

  return (
    <div className="container py-4 py-lg-5">
      <h1 className="hb-serif h2 fw-bold mb-4">Shopping Bag</h1>

      {hasStockIssue && (
        <div
          className="alert alert-danger rounded-3 small d-flex align-items-center gap-2 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-triangle-fill fs-6 flex-shrink-0" />
          <span>
            Some items in your bag exceed current available stock. Please adjust or remove
            the highlighted items before proceeding to checkout.
          </span>
        </div>
      )}

      {stockCheckError && (
        <div
          className="alert alert-warning rounded-3 small d-flex align-items-center gap-2 mb-4"
          role="status"
        >
          <i className="bi bi-info-circle-fill flex-shrink-0" />
          <span>{stockCheckError}</span>
        </div>
      )}

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="hb-card p-3 p-md-4 d-flex flex-column gap-3">
            {items.map((item) => {
              const availableStock = getAvailableStock(item);
              const combinedQty = getCombinedQtyForSize(item.productId, item.size);
              const otherQty = Math.max(0, combinedQty - item.quantity);
              const maxForLine = Math.max(0, availableStock - otherQty);
              const isOutOfStock = availableStock <= 0;
              const exceedsStock = !isOutOfStock && combinedQty > availableStock;
              const itemHasIssue = isOutOfStock || exceedsStock;
              const colorName = item.color?.name || '';
              const colorHex = item.color?.hex || '';

              return (
                <div
                  key={`${item.productId}-${item.size}-${colorName.toLowerCase()}`}
                  className={`d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 pb-3 border-bottom ${
                    itemHasIssue ? 'p-2 rounded-3 bg-danger-subtle border-danger-subtle' : ''
                  }`}
                  style={!itemHasIssue ? { borderColor: 'var(--hb-border)' } : undefined}
                >
                  <div className="d-flex align-items-center gap-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="rounded-3 object-fit-cover border flex-shrink-0"
                        style={{ width: '76px', height: '86px' }}
                      />
                    ) : (
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '76px',
                          height: '86px',
                          backgroundColor: 'var(--hb-blush-50)',
                        }}
                      >
                        <i className="bi bi-bag-heart" style={{ color: 'var(--hb-accent)' }} />
                      </div>
                    )}

                    <div>
                      <Link
                        to={`/product/${item.productId}`}
                        className="hb-serif h6 fw-bold text-decoration-none text-dark d-block mb-1"
                      >
                        {item.name}
                      </Link>
                      <div className="small text-muted mb-1 d-flex flex-wrap align-items-center gap-2">
                        <span>Size: {item.size}</span>
                        {colorName && (
                          <span className="d-inline-flex align-items-center gap-1">
                            &bull; Color:
                            {colorHex && (
                              <span
                                className="rounded-circle border d-inline-block"
                                style={{
                                  width: '12px',
                                  height: '12px',
                                  backgroundColor: colorHex,
                                  borderColor: 'rgba(0,0,0,0.2)',
                                }}
                              />
                            )}
                            <span>{colorName}</span>
                          </span>
                        )}
                      </div>
                      <div className="small fw-semibold" style={{ color: 'var(--hb-accent-hover)' }}>
                        PKR {Number(item.price).toLocaleString()}
                      </div>

                      {isOutOfStock && (
                        <div className="small text-danger fw-semibold mt-1 d-flex align-items-center gap-1">
                          <i className="bi bi-x-circle-fill" />
                          <span>Out of stock in size {item.size}. Please remove this item.</span>
                        </div>
                      )}

                      {exceedsStock && (
                        <div className="small text-danger fw-semibold mt-1 d-flex flex-wrap align-items-center gap-2">
                          <span>
                            <i className="bi bi-exclamation-circle-fill me-1" />
                            Only {availableStock} available in size {item.size} (in bag:{' '}
                            {combinedQty}).
                          </span>
                          {maxForLine > 0 && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger rounded-pill py-0 px-2"
                              style={{ fontSize: '0.72rem' }}
                              onClick={() =>
                                updateQuantity(item.productId, item.size, maxForLine, colorName)
                              }
                            >
                              Set to {maxForLine}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                    <div className="input-group input-group-sm" style={{ width: '110px' }}>
                      <button
                        type="button"
                        className="btn btn-hb-outline"
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.quantity - 1, colorName)
                        }
                        disabled={item.quantity <= 1}
                      >
                        -
                      </button>
                      <input
                        type="text"
                        readOnly
                        className={`form-control text-center bg-white fw-semibold ${
                          itemHasIssue ? 'text-danger border-danger' : ''
                        }`}
                        value={item.quantity}
                      />
                      <button
                        type="button"
                        className="btn btn-hb-outline"
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.quantity + 1, colorName)
                        }
                        disabled={isOutOfStock || combinedQty >= availableStock}
                      >
                        +
                      </button>
                    </div>

                    <div className="fw-bold small text-end" style={{ minWidth: '88px' }}>
                      PKR {(item.price * item.quantity).toLocaleString()}
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger rounded-circle"
                      onClick={() => removeFromCart(item.productId, item.size, colorName)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="col-12 col-lg-4">
          <div className="hb-card p-4">
            <h2 className="hb-serif h5 fw-bold mb-3">Order Summary</h2>

            <div className="d-flex justify-content-between small mb-2">
              <span className="text-muted">Subtotal</span>
              <span className="fw-semibold">PKR {subtotal.toLocaleString()}</span>
            </div>

            <div className="d-flex justify-content-between small mb-3">
              <span className="text-muted">Delivery Charges</span>
              <span className="fw-semibold">PKR {deliveryCharges.toLocaleString()}</span>
            </div>

            <hr style={{ borderColor: 'var(--hb-border)' }} />

            <div className="d-flex justify-content-between fw-bold mb-4">
              <span>Total</span>
              <span style={{ color: 'var(--hb-accent-hover)' }}>
                PKR {total.toLocaleString()}
              </span>
            </div>

            {hasStockIssue || checkingStock ? (
              <button
                type="button"
                disabled
                className="btn btn-hb-primary w-100 rounded-pill py-2 mb-2"
              >
                {checkingStock ? 'Checking Stock...' : 'Buy Now'}
              </button>
            ) : (
              <Link
                to="/checkout"
                className="btn btn-hb-primary w-100 rounded-pill py-2 mb-2"
              >
                Buy Now
              </Link>
            )}
            <Link
              to="/shop"
              className="btn btn-hb-outline w-100 rounded-pill py-2"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
