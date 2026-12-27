const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const Blacklist = require('../models/Blacklist');

/**
 * Restore previously decremented stock if a later step in order creation fails.
 */
const rollbackStock = async (decrementedItems) => {
  for (const entry of decrementedItems) {
    try {
      await Product.updateOne(
        { _id: entry.product, 'sizes.size': entry.size },
        { $inc: { 'sizes.$.stock': entry.quantity } }
      );
    } catch (rollbackError) {
      console.error(
        `Failed to roll back stock for product ${entry.product} (${entry.size}):`,
        rollbackError
      );
    }
  }
};

/**
 * @desc    Create a new customer order (Public)
 * @route   POST /api/orders
 * @access  Public
 */
const createOrder = async (req, res, next) => {
  try {
    const {
      customerName,
      phone,
      city,
      area,
      address,
      landmark,
      items,
      paymentMethod,
      easypaisaTid,
      notes,
    } = req.body;

    // Block blacklisted phone numbers
    const isBlacklisted = await Blacklist.findOne({ phone });
    if (isBlacklisted) {
      return res.status(403).json({
        message: 'Unable to place order. Please contact customer support.',
      });
    }

    // Aggregate duplicate product+size entries so combined quantity is validated
    const aggregatedItemsMap = new Map();
    for (const item of items) {
      const normalizedSize = String(item.size || '').trim();
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          message: 'Quantity must be a positive whole number.',
        });
      }

      const key = `${item.product}::${normalizedSize}`;
      if (aggregatedItemsMap.has(key)) {
        aggregatedItemsMap.get(key).quantity += qty;
      } else {
        aggregatedItemsMap.set(key, {
          product: item.product,
          size: normalizedSize,
          quantity: qty,
        });
      }
    }

    const aggregatedItems = Array.from(aggregatedItemsMap.values());

    // Verify products, check size stock, and calculate subtotal server-side
    let subtotal = 0;
    const verifiedItems = [];

    for (const item of aggregatedItems) {
      const product = await Product.findById(item.product);
      if (!product || !product.isActive) {
        return res.status(404).json({
          message: `Product not available: ${item.product}`,
        });
      }

      const sizeEntry = Array.isArray(product.sizes)
        ? product.sizes.find((s) => s.size === item.size)
        : null;

      const availableStock = sizeEntry ? Math.max(0, Number(sizeEntry.stock) || 0) : 0;

      if (!sizeEntry || item.quantity > availableStock) {
        return res.status(400).json({
          message: `Only ${availableStock} available in size ${item.size} for ${product.name}`,
        });
      }

      const unitPrice =
        product.salePrice !== null && product.salePrice !== undefined
          ? product.salePrice
          : product.price;

      subtotal += unitPrice * item.quantity;

      verifiedItems.push({
        product: product._id,
        productName: product.name,
        size: item.size,
        quantity: item.quantity,
        price: unitPrice,
      });
    }

    // Atomically decrement stock for each ordered item (never below 0)
    const decrementedItems = [];
    for (const item of verifiedItems) {
      const result = await Product.updateOne(
        {
          _id: item.product,
          sizes: {
            $elemMatch: {
              size: item.size,
              stock: { $gte: item.quantity },
            },
          },
        },
        {
          $inc: { 'sizes.$.stock': -item.quantity },
        }
      );

      if (result.modifiedCount === 0) {
        await rollbackStock(decrementedItems);
        const latestProduct = await Product.findById(item.product).select('name sizes');
        const latestSizeEntry =
          latestProduct && Array.isArray(latestProduct.sizes)
            ? latestProduct.sizes.find((s) => s.size === item.size)
            : null;
        const latestStock = latestSizeEntry
          ? Math.max(0, Number(latestSizeEntry.stock) || 0)
          : 0;
        return res.status(400).json({
          message: `Only ${latestStock} available in size ${item.size} for ${
            latestProduct ? latestProduct.name : item.productName
          }`,
        });
      }

      decrementedItems.push(item);
    }

    let order;
    try {
      const settings = await Settings.findOne();
      const deliveryCharges = settings ? settings.deliveryCharges : 299;
      const total = subtotal + deliveryCharges;

      order = await Order.create({
        customerName,
        phone,
        city,
        area,
        address,
        landmark,
        items: verifiedItems,
        subtotal,
        deliveryCharges,
        total,
        paymentMethod: paymentMethod || 'COD',
        easypaisaTid: easypaisaTid || '',
        notes: notes || '',
      });
    } catch (createError) {
      await rollbackStock(decrementedItems);
      throw createError;
    }

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders (Admin)
 * @route   GET /api/admin/orders
 * @access  Private/Admin
 */
const getAllOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.orderStatus = req.query.status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status / tracking / payment status (Admin)
 * @route   PATCH /api/admin/orders/:id
 * @access  Private/Admin
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const allowedFields = [
      'orderStatus',
      'paymentStatus',
      'courierName',
      'trackingNumber',
      'notes',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const order = await Order.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Track order(s) by Order ID or 11-digit phone number (Public)
 * @route   GET /api/orders/track?query=...
 * @access  Public
 */
const trackOrders = async (req, res, next) => {
  try {
    const rawQuery = (req.query.query || req.query.orderId || req.query.phone || '').trim();
    if (!rawQuery) {
      return res.status(400).json({ message: 'Please enter an Order ID or 11-digit phone number' });
    }

    const isObjectId = /^[a-fA-F0-9]{24}$/.test(rawQuery);
    const isPhone = /^\d{11}$/.test(rawQuery);

    if (!isObjectId && !isPhone) {
      return res.status(400).json({
        message: 'Enter a valid 24-character Order ID or an 11-digit phone number (e.g. 03001234567)',
      });
    }

    const filter = isObjectId ? { _id: rawQuery } : { phone: rawQuery };
    const orders = await Order.find(filter)
      .select(
        '_id customerName city items subtotal deliveryCharges total paymentMethod paymentStatus orderStatus courierName trackingNumber createdAt'
      )
      .sort({ createdAt: -1 });

    if (orders.length === 0) {
      return res.status(404).json({ message: 'No matching order found' });
    }

    res.json(orders);
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, getAllOrders, updateOrderStatus, trackOrders };
