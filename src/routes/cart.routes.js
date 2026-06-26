import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { requireUserId } from '../middlewares/user.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { addItemSchema, productIdParamSchema } from '../validators/cart.validator.js';

const router = Router();

// All cart routes require a valid X-User-Id header
router.use(requireUserId);

// GET  /api/cart          — fetch current cart
router.get('/', cartController.getCart);

// POST /api/cart/items    — add or update cart item
router.post(
  '/items',
  validate(addItemSchema, 'body'),
  cartController.addItem
);

// GET  /api/cart/checkout — checkout summary
router.get('/checkout', cartController.checkout);

// DELETE /api/cart/items/:productId — remove single item
router.delete(
   '/items/:productId',
  validate(productIdParamSchema, 'params'),
  cartController.removeItem
);

// DELETE /api/cart        — clear entire cart
router.delete('/', cartController.clearCart);

export default router;
