# Shopping Cart Engine

A production-ready, multi-tenant Shopping Cart microservice built with Node.js, Express.js, MongoDB, and Mongoose.

---

## Architecture Overview

```
Client → Express Router → Middleware Chain → Controller → Service → Mongoose Model → MongoDB
```

The project follows a **Clean Architecture** with strict layer separation:

| Layer | Responsibility |
|---|---|
| Routes | URL mapping and middleware composition |
| Controllers | HTTP parsing, response shaping — no business logic |
| Services | All business logic and orchestration |
| Models | Schema definition, data integrity, TTL |
| Middlewares | Cross-cutting concerns (auth, validation, logging, rate limiting) |
| Utils | Shared helpers (response format) |

---

## Installation

### Prerequisites

- Node.js ≥ 18
- MongoDB ≥ 5.0 (local or Atlas)

### Steps

```bash
# 1. Clone the repository
git clone <repo-url>
cd shopping-cart-engine

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI and settings

# 4. Start development server
npm run dev

# 5. Or start production server
npm start
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP server port |
| `NODE_ENV` | `development` | Environment mode |
| `MONGO_URI` | — | MongoDB connection string |
| `CART_TTL_DAYS` | `7` | Days until inactive cart expires |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | Max requests per window |

---

## API Endpoints

All endpoints require the header:

```
X-User-Id: <user_identifier>
```

### GET /api/cart

Returns the current user's cart.

**Response 200:**
```json
{
  "success": true,
  "message": "Cart retrieved",
  "data": {
    "userId": "user123",
    "items": [...],
    "subtotal": 1600,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "expiresAt": "2024-01-08T00:00:00.000Z"
  }
}
```

---

### POST /api/cart/items

Adds a new item or updates an existing one (matched by `productId`).

**Request body:**
```json
{
  "productId": "P1001",
  "productName": "Wireless Mouse",
  "category": "Electronics",
  "quantity": 2,
  "unitPrice": 800
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Cart updated",
  "data": { ...cart }
}
```

---

### GET /api/cart/checkout

Returns a pricing breakdown with all active promotions applied.

**Response 200:**
```json
{
  "success": true,
  "message": "Checkout summary generated",
  "data": {
    "userId": "user123",
    "subtotal": 12000,
    "discount": 1800,
    "bonusDiscount": 250,
    "finalAmount": 9950,
    "campaigns": [
      { "name": "Tier Discount", "value": 1800 },
      { "name": "Category Diversity Bonus", "value": 250 }
    ]
  }
}
```

---

### DELETE /api/cart/items/:productId

Removes a single item from the cart.

---

### DELETE /api/cart

Clears all items from the cart.

---

## Promotion Engine

### Value-Based Tier Discounts

| Subtotal Range | Discount |
|---|---|
| ₹0 – ₹1,999 | 0% |
| ₹2,000 – ₹4,999 | 5% |
| ₹5,000 – ₹9,999 | 10% |
| ₹10,000+ | 15% |

### Category Diversity Bonus (flat deduction)

| Unique Categories | Bonus |
|---|---|
| < 3 | ₹0 |
| 3–4 | ₹100 |
| 5+ | ₹250 |

Both discounts stack. Final amount = subtotal - tier discount - diversity bonus.

---

## Session Isolation Strategy

Each request is scoped to a user via the `X-User-Id` HTTP header. The `requireUserId` middleware validates and attaches it to `req.userId`. The Cart schema enforces a **unique compound index** on `userId`, guaranteeing one active cart per user. No session tokens, cookies, or JWTs are required — this is a stateless API designed for internal microservice communication.

---

## Feature X — Cart Expiration via MongoDB TTL

Carts automatically expire after **7 days of inactivity**.

**How it works:**

1. The `Cart` schema includes an `expiresAt` field (default: now + 7 days).
2. A MongoDB TTL index (`{ expiresAt: 1 }, { expireAfterSeconds: 0 }`) instructs MongoDB's background reaper to delete the document when `expiresAt` is reached.
3. Every write operation (add/update/remove/clear) calls `cart.refreshExpiry()`, resetting `expiresAt` to now + 7 days — effectively restarting the inactivity clock.

This provides automatic garbage collection of abandoned carts with zero application-level cron logic.

---

## Running Tests

```bash
# Run all tests
npm test

# With coverage
npm run test:coverage
```

Tests cover all branches of `pricing.service.js` — tier rates, diversity bonuses, combined discounts, and edge cases.
