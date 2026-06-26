import { getTierRate, getDiversityBonus, calculateCheckout } from '../src/services/pricing.service.js';

// ─── getTierRate ──────────────────────────────────────────────────────────────

describe('getTierRate', () => {
  test('returns 0% for subtotal below ₹2000', () => {
    expect(getTierRate(0)).toBe(0);
    expect(getTierRate(1999)).toBe(0);
  });

  test('returns 5% for ₹2000–₹4999', () => {
    expect(getTierRate(2000)).toBe(0.05);
    expect(getTierRate(4999)).toBe(0.05);
  });

  test('returns 10% for ₹5000–₹9999', () => {
    expect(getTierRate(5000)).toBe(0.10);
    expect(getTierRate(9999)).toBe(0.10);
  });

  test('returns 15% for ₹10000+', () => {
    expect(getTierRate(10000)).toBe(0.15);
    expect(getTierRate(50000)).toBe(0.15);
  });
});

// ─── getDiversityBonus ────────────────────────────────────────────────────────

describe('getDiversityBonus', () => {
  test('returns 0 for fewer than 3 categories', () => {
    expect(getDiversityBonus(0)).toBe(0);
    expect(getDiversityBonus(2)).toBe(0);
  });

  test('returns ₹100 for exactly 3 categories', () => {
    expect(getDiversityBonus(3)).toBe(100);
    expect(getDiversityBonus(4)).toBe(100);
  });

  test('returns ₹250 for 5+ categories', () => {
    expect(getDiversityBonus(5)).toBe(250);
    expect(getDiversityBonus(10)).toBe(250);
  });
});

// ─── calculateCheckout ────────────────────────────────────────────────────────

describe('calculateCheckout', () => {
  const userId = 'user_test_01';

  test('applies no discount for low subtotal with single category', () => {
    const items = [
      { productId: 'P1', category: 'Electronics', quantity: 1, unitPrice: 500, lineTotal: 500 },
    ];
    const result = calculateCheckout(userId, items, 500);
    expect(result.discount).toBe(0);
    expect(result.bonusDiscount).toBe(0);
    expect(result.finalAmount).toBe(500);
    expect(result.campaigns).toHaveLength(0);
  });

  test('applies 15% tier discount for ₹12000 subtotal', () => {
    const items = [
      { productId: 'P1', category: 'Electronics', quantity: 1, unitPrice: 12000, lineTotal: 12000 },
    ];
    const result = calculateCheckout(userId, items, 12000);
    expect(result.discount).toBe(1800);
    expect(result.campaigns).toContainEqual({ name: 'Tier Discount', value: 1800 });
  });

  test('applies diversity bonus for 3 categories', () => {
    const items = [
      { productId: 'P1', category: 'Electronics', quantity: 1, unitPrice: 100, lineTotal: 100 },
      { productId: 'P2', category: 'Books',       quantity: 1, unitPrice: 100, lineTotal: 100 },
      { productId: 'P3', category: 'Clothing',    quantity: 1, unitPrice: 100, lineTotal: 100 },
    ];
    const result = calculateCheckout(userId, items, 300);
    expect(result.bonusDiscount).toBe(100);
    expect(result.campaigns).toContainEqual({ name: 'Category Diversity Bonus', value: 100 });
  });

  test('applies diversity bonus of ₹250 for 5+ categories', () => {
    const items = [
      { productId: 'P1', category: 'Electronics', quantity: 1, unitPrice: 200, lineTotal: 200 },
      { productId: 'P2', category: 'Books',       quantity: 1, unitPrice: 200, lineTotal: 200 },
      { productId: 'P3', category: 'Clothing',    quantity: 1, unitPrice: 200, lineTotal: 200 },
      { productId: 'P4', category: 'Sports',      quantity: 1, unitPrice: 200, lineTotal: 200 },
      { productId: 'P5', category: 'Kitchen',     quantity: 1, unitPrice: 200, lineTotal: 200 },
    ];
    const result = calculateCheckout(userId, items, 1000);
    expect(result.bonusDiscount).toBe(250);
  });

  test('combines tier discount and diversity bonus correctly', () => {
    const items = [
      { productId: 'P1', category: 'Electronics', quantity: 1, unitPrice: 4000, lineTotal: 4000 },
      { productId: 'P2', category: 'Books',       quantity: 1, unitPrice: 4000, lineTotal: 4000 },
      { productId: 'P3', category: 'Clothing',    quantity: 1, unitPrice: 4000, lineTotal: 4000 },
    ];
    const subtotal = 12000;
    const result = calculateCheckout(userId, items, subtotal);

    expect(result.subtotal).toBe(12000);
    expect(result.discount).toBe(1800);     // 15% of 12000
    expect(result.bonusDiscount).toBe(100); // 3 categories
    expect(result.finalAmount).toBe(10100); // 12000 - 1800 - 100
    expect(result.campaigns).toHaveLength(2);
  });

  test('finalAmount never goes below 0', () => {
    const items = [
      { productId: 'P1', category: 'A', quantity: 1, unitPrice: 1, lineTotal: 1 },
      { productId: 'P2', category: 'B', quantity: 1, unitPrice: 1, lineTotal: 1 },
      { productId: 'P3', category: 'C', quantity: 1, unitPrice: 1, lineTotal: 1 },
      { productId: 'P4', category: 'D', quantity: 1, unitPrice: 1, lineTotal: 1 },
      { productId: 'P5', category: 'E', quantity: 1, unitPrice: 1, lineTotal: 1 },
    ];
    const result = calculateCheckout(userId, items, 5);
    expect(result.finalAmount).toBeGreaterThanOrEqual(0);
  });
});
