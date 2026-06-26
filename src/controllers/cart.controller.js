import * as cartService from '../services/cart.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * GET /api/cart
 * Returns the current user's cart.
 */
export const getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getCartByUserId(req.userId);
    if (!cart) {
      return sendError(res, 'Cart not found', 404);
    }
    return sendSuccess(res, cart, 'Cart retrieved');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/cart/items
 * Add or update an item in the cart.
 */
export const addItem = async (req, res, next) => {
  try {
    const cart = await cartService.upsertCartItem(req.userId, req.body);
    return sendSuccess(res, cart, 'Cart updated', 200);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/cart/checkout
 * Returns the checkout summary with applied promotions.
 */
export const checkout = async (req, res, next) => {
  try {
    const summary = await cartService.getCheckoutSummary(req.userId);
    if (!summary) {
      return sendError(res, 'Cart is empty or not found', 404);
    }
    return sendSuccess(res, summary, 'Checkout summary generated');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/cart/items/:productId
 * Removes a specific item from the cart.
 */
export const removeItem = async (req, res, next) => {
  try {
    const result = await cartService.removeCartItem(req.userId, req.params.productId);

    if (!result) {
      return sendError(res, 'Cart not found', 404);
    }
    if (result.notFound) {
      return sendError(res, `Product ${req.params.productId} not found in cart`, 404);
    }

    return sendSuccess(res, result, 'Item removed from cart');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/cart
 * Clears all items from the cart.
 */
export const clearCart = async (req, res, next) => {
  try {
    const cart = await cartService.clearCart(req.userId);
    if (!cart) {
      return sendError(res, 'Cart not found', 404);
    }
    return sendSuccess(res, cart, 'Cart cleared');
  } catch (err) {
    next(err);
  }
};
