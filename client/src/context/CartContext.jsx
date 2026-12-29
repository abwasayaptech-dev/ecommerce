import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getPublicSettings } from '../services/publicService';

const CART_STORAGE_KEY = 'hb_store_cart';
const CartContext = createContext(null);

const normalizeStock = (value, fallback = 0) => {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
};

const normalizeColor = (color) => {
  if (!color || typeof color !== 'object') return null;
  const name = String(color.name || '').trim();
  if (!name) return null;
  const hex = String(color.hex || '').trim();
  return { name, hex };
};

const getColorKey = (color) => {
  if (typeof color === 'string') return color.trim().toLowerCase();
  return String(color?.name || '').trim().toLowerCase();
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [settings, setSettings] = useState({
    easypaisaNumber: '03XX-XXXXXXX',
    easypaisaName: 'Hello Barbies',
    whatsappNumber: '03XX-XXXXXXX',
    deliveryCharges: 299,
    announcementText: '',
    returnPolicyText: '',
  });

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    getPublicSettings()
      .then((data) => {
        if (data) setSettings((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {
        // Fallback to default settings if offline
      });
  }, []);

  const addToCart = useCallback((product, size, quantity = 1, maxStock = 0, color = null) => {
    const safeMaxStock = normalizeStock(maxStock, 0);
    const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
    if (safeMaxStock <= 0) return;

    const normalizedColor = normalizeColor(color);
    const targetColorKey = getColorKey(normalizedColor);

    const unitPrice =
      product.salePrice !== null &&
      product.salePrice !== undefined &&
      product.salePrice < product.price
        ? product.salePrice
        : product.price;

    setItems((prev) => {
      // Stock is shared across all colors of the same product + size
      const totalInCartForSize = prev
        .filter((item) => item.productId === product._id && item.size === size)
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

      const remaining = Math.max(0, safeMaxStock - totalInCartForSize);
      const addable = Math.min(safeQty, remaining);
      if (addable <= 0) {
        return prev.map((item) =>
          item.productId === product._id && item.size === size
            ? { ...item, maxStock: safeMaxStock }
            : item
        );
      }

      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === product._id &&
          item.size === size &&
          getColorKey(item.color) === targetColorKey
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) => {
          if (item.productId !== product._id || item.size !== size) return item;
          if (idx === existingIndex) {
            return {
              ...item,
              quantity: item.quantity + addable,
              maxStock: safeMaxStock,
              color: normalizedColor,
            };
          }
          return { ...item, maxStock: safeMaxStock };
        });
      }

      const updatedExisting = prev.map((item) =>
        item.productId === product._id && item.size === size
          ? { ...item, maxStock: safeMaxStock }
          : item
      );

      return [
        ...updatedExisting,
        {
          productId: product._id,
          name: product.name,
          image: product.images?.[0]?.url || '',
          size,
          color: normalizedColor,
          quantity: addable,
          maxStock: safeMaxStock,
          price: unitPrice,
          originalPrice: product.price,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId, size, nextQty, colorName = '') => {
    const targetColorKey = getColorKey(colorName);
    setItems((prev) => {
      const otherQtyForSize = prev
        .filter(
          (item) =>
            item.productId === productId &&
            item.size === size &&
            getColorKey(item.color) !== targetColorKey
        )
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

      return prev.map((item) => {
        if (
          item.productId !== productId ||
          item.size !== size ||
          getColorKey(item.color) !== targetColorKey
        ) {
          return item;
        }
        const safeMax = normalizeStock(item.maxStock, 0);
        const maxForThisLine = Math.max(0, safeMax - otherQtyForSize);
        const requested = Math.floor(Number(nextQty) || 1);

        if (requested > item.quantity) {
          if (item.quantity >= maxForThisLine) return item;
          return { ...item, quantity: Math.min(requested, maxForThisLine) };
        }

        return { ...item, quantity: Math.max(1, requested) };
      });
    });
  }, []);

  const syncStock = useCallback((productMap) => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (!Object.prototype.hasOwnProperty.call(productMap, item.productId)) {
          return item;
        }
        const liveProduct = productMap[item.productId];
        let liveStock = 0;

        if (liveProduct && Array.isArray(liveProduct.sizes)) {
          const sizeEntry = liveProduct.sizes.find((s) => s.size === item.size);
          liveStock = sizeEntry ? normalizeStock(sizeEntry.stock, 0) : 0;
        }

        if (normalizeStock(item.maxStock, -1) !== liveStock) {
          changed = true;
          return { ...item, maxStock: liveStock };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, []);

  const removeFromCart = useCallback((productId, size, colorName = '') => {
    const targetColorKey = getColorKey(colorName);
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.size === size &&
            getColorKey(item.color) === targetColorKey
          )
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryCharges = items.length > 0 ? Number(settings.deliveryCharges ?? 299) : 0;
  const total = subtotal + deliveryCharges;

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        deliveryCharges,
        total,
        settings,
        addToCart,
        updateQuantity,
        syncStock,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
