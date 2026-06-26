import Cart from '../models/Cart.js';
import { calculateCheckout } from './pricing.service.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const computeLineTotal = (quantity, unitPrice) => quantity * unitPrice;

// ─── Service methods ──────────────────────────────────────────────────────────

/**
 * Returns the active cart for a user, or null if none exists.
 */
export const getCartByUserId = async (userId) => {
  return Cart.findOne({ userId });
};

/**
 * Adds a new item or updates an existing one in the user's cart.
 * Creates the cart if it does not yet exist.
 *
 * Strategy:
 *  - Match on productId within items array.
 *  - If found: update quantity and lineTotal.
 *  - If not found: push a new CartItem sub-document.
 *  - Always recalculate subtotal and refresh TTL.
 *
 * @param {string} userId
 * @param {Object} itemData - validated item payload
 * @returns {Cart} updated cart document
 */
export const upsertCartItem = async (userId, itemData) => {
  const { productId, productName, category, quantity, unitPrice } = itemData;
  const lineTotal = computeLineTotal(quantity, unitPrice);

  // Attempt to load existing cart
  let cart = await Cart.findOne({ userId });

  if (!cart) {
    // First item — create cart
    cart = new Cart({
      userId,
      items: [{ productId, productName, category, quantity, unitPrice, lineTotal }],
    });
  } else {
    const existingIdx = cart.items.findIndex((i) => i.productId === productId);

    if (existingIdx >= 0) {
      // Update existing item
      cart.items[existingIdx].productName = productName;
      cart.items[existingIdx].category    = category;
      cart.items[existingIdx].quantity    = quantity;
      cart.items[existingIdx].unitPrice   = unitPrice;
      cart.items[existingIdx].lineTotal   = lineTotal;
      // Mark the items array as modified so Mongoose detects the change
      cart.markModified('items');
    } else {
      // Add new item
      cart.items.push({ productId, productName, category, quantity, unitPrice, lineTotal });
    }
  }

  cart.recalculateSubtotal();
  cart.refreshExpiry();

  await cart.save();
  return cart;
};

/**
 * Removes a single item from the cart by productId.
 * If the cart becomes empty, the cart document is retained (zero-item state).
 *
 * @returns {Cart} updated cart, or null if cart doesn't exist
 */
export const removeCartItem = async (userId, productId) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) return null;

  const originalLength = cart.items.length;
  cart.items = cart.items.filter((i) => i.productId !== productId);

  if (cart.items.length === originalLength) {
    // productId not found — treat as 404 by returning a sentinel
    return { notFound: true };
  }

  cart.recalculateSubtotal();
  cart.refreshExpiry();
  await cart.save();
  return cart;
};

/**
 * Removes all items from the user's cart (but keeps the cart document).
 *
 * @returns {Cart} cleared cart
 */
export const clearCart = async (userId) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) return null;

  cart.items   = [];
  cart.subtotal = 0;
  cart.refreshExpiry();
  await cart.save();
  return cart;
};

/**
 * Returns a fully-computed checkout summary for the user's cart.
 *
 * @returns {Object} checkout summary
 */
export const getCheckoutSummary = async (userId) => {
  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0) return null;

  return calculateCheckout(userId, cart.items, cart.subtotal);
};
