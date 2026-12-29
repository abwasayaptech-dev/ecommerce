const express = require('express');
const { body, param } = require('express-validator');
const validateRequest = require('../middleware/validateMiddleware');
const {
  getPublicProducts,
  getPublicProductById,
} = require('../controllers/productController');
const { getPublicCategories } = require('../controllers/categoryController');
const { getPublicSettings, getPublicHeroSlides } = require('../controllers/settingsController');
const { createOrder, trackOrders } = require('../controllers/orderController');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Hello Barbies API',
    timestamp: new Date().toISOString(),
  });
});

// Public catalog, settings & order routes
router.get('/products', getPublicProducts);
router.get(
  '/products/:id',
  [param('id').isMongoId().withMessage('Invalid product ID')],
  validateRequest,
  getPublicProductById
);
router.get('/categories', getPublicCategories);
router.get('/settings', getPublicSettings);
router.get('/hero-slides', getPublicHeroSlides);
router.get('/orders/track', trackOrders);

router.post(
  '/orders',
  [
    body('customerName').trim().notEmpty().withMessage('Customer name is required'),
    body('phone')
      .matches(/^\d{11}$/)
      .withMessage('Phone number must be 11 digits (e.g. 03001234567)'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('area').trim().notEmpty().withMessage('Area is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('landmark')
      .trim()
      .notEmpty()
      .withMessage('Near famous place is required')
      .isLength({ min: 3 })
      .withMessage('Near famous place must be at least 3 characters'),
    body('items')
      .isArray({ min: 1 })
      .withMessage('Order must contain at least one item'),
    body('items.*.product').isMongoId().withMessage('Valid product ID is required'),
    body('items.*.size').trim().notEmpty().withMessage('Size is required'),
    body('items.*.color').optional({ nullable: true }).isObject(),
    body('items.*.color.name').optional({ nullable: true }).isString(),
    body('items.*.color.hex').optional({ nullable: true }).isString(),
    body('items.*.quantity')
      .isInt({ min: 1 })
      .withMessage('Quantity must be at least 1')
      .toInt(),
    body('paymentMethod')
      .optional()
      .isIn(['COD', 'EasyPaisa'])
      .withMessage('Payment method must be COD or EasyPaisa'),
  ],
  validateRequest,
  createOrder
);

module.exports = router;
