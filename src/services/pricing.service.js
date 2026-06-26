/**
 * Pricing Service — Tiered Promotion Engine
 *
 * Responsibilities:
 *  1. Calculate value-based tier discount from subtotal.
 *  2. Calculate diversity bonus from unique category count.
 *  3. Compose the final checkout summary.
 */

// ─── Tier configuration ───────────────────────────────────────────────────────

const DISCOUNT_TIERS = [
  { min: 10000, rate: 0.15 },
  { min: 5000,  rate: 0.10 },
  { min: 2000,  rate: 0.05 },
  { min: 0,     rate: 0.00 },
];

const DIVERSITY_BONUSES = [
  { minCategories: 5, bonus: 250 },
  { minCategories: 3, bonus: 100 },
];

// ─── Pure calculation helpers (exported for unit tests) ───────────────────────

/**
 * Returns the discount rate for a given subtotal.
 * @param {number} subtotal
 * @returns {number} rate between 0 and 1
 */
export const getTierRate = (subtotal) => {
  const tier = DISCOUNT_TIERS.find((t) => subtotal >= t.min);
  return tier ? tier.rate : 0;
};

/**
 * Returns the flat diversity bonus for a given number of unique categories.
 * @param {number} categoryCount
 * @returns {number} bonus amount in ₹
 */
export const getDiversityBonus = (categoryCount) => {
  const match = DIVERSITY_BONUSES.find((d) => categoryCount >= d.minCategories);
  return match ? match.bonus : 0;
};

/**
 * Calculates the complete checkout summary for a cart.
 * @param {string} userId
 * @param {Array}  items   - cart items array
 * @param {number} subtotal
 * @returns {Object} checkout summary
 */
export const calculateCheckout = (userId, items, subtotal) => {
  const campaigns = [];

  // 1. Value-based tier discount
  const tierRate = getTierRate(subtotal);
  const tierDiscount = Math.round(subtotal * tierRate);
  if (tierDiscount > 0) {
    campaigns.push({ name: 'Tier Discount', value: tierDiscount });
  }

  // 2. Category diversity bonus
  const uniqueCategories = new Set(items.map((item) => item.category)).size;
  const bonusDiscount = getDiversityBonus(uniqueCategories);
  if (bonusDiscount > 0) {
    campaigns.push({ name: 'Category Diversity Bonus', value: bonusDiscount });
  }

  const totalDiscount = tierDiscount + bonusDiscount;
  const finalAmount = Math.max(0, subtotal - totalDiscount);

  return {
    userId,
    subtotal,
    discount: tierDiscount,
    bonusDiscount,
    finalAmount,
    campaigns,
  };
};
