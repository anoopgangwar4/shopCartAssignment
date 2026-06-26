import mongoose from 'mongoose';

const CartItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
      trim: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const CartSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [CartItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    // TTL field: MongoDB will auto-delete the document after CART_TTL_DAYS of inactivity.
    // This field is updated on every write operation to reset the TTL window.
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + Number(process.env.CART_TTL_DAYS || 7) * 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true, // createdAt + updatedAt
    versionKey: false,
  }
);

// Compound unique index: one active cart per user
CartSchema.index({ userId: 1 }, { unique: true });

// TTL index: MongoDB background process deletes documents when expiresAt is reached
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Recalculates subtotal from current items array.
 * Call before saving whenever items are mutated.
 */
CartSchema.methods.recalculateSubtotal = function () {
  this.subtotal = this.items.reduce((sum, item) => sum + item.lineTotal, 0);
};

/**
 * Resets the TTL window by pushing expiresAt into the future.
 */
CartSchema.methods.refreshExpiry = function () {
  const ttlMs = Number(process.env.CART_TTL_DAYS || 7) * 24 * 60 * 60 * 1000;
  this.expiresAt = new Date(Date.now() + ttlMs);
};

const Cart = mongoose.model('Cart', CartSchema);

export default Cart;