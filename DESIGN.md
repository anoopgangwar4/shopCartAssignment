# Design Document — Shopping Cart Engine

---

## Architecture Decisions

### ES Modules over CommonJS

ES Modules (`import`/`export`) were chosen for forward compatibility with the Node.js ecosystem and first-class support in Node 18+. The `"type": "module"` field in `package.json` enforces this consistently.

### Service Layer as the Single Source of Truth

All business logic lives in `cart.service.js` and `pricing.service.js`. Controllers are intentionally thin — they parse HTTP input, delegate to a service, and format output. This decoupling makes the business logic independently testable and swappable (e.g., replacing pricing rules without touching HTTP concerns).

### Stateless Request Identity via Headers

Rather than sessions or JWT auth, tenant isolation is achieved through the `X-User-Id` header. This is idiomatic for internal microservices where a gateway or API layer is expected to authenticate users upstream. It keeps this service focused and avoids auth complexity.

---

## Schema Design Rationale

### Cart

- `userId` as a `String` (not ObjectId) allows identifiers from any upstream system (UUIDs, numeric IDs, etc.) without tight coupling to MongoDB's identity model.
- `items` is stored as a **sub-document array** inside the Cart — appropriate because items have no independent existence outside their cart, and reads are always cart-scoped. Avoids the overhead of a separate `CartItems` collection.
- `subtotal` is stored (denormalized) alongside items for fast reads during checkout. It is always recomputed server-side on write — never trusted from the client.
- `expiresAt` drives the TTL index (see Feature X section).
- `timestamps: true` provides `createdAt` and `updatedAt` from Mongoose with no boilerplate.

### Indexes

| Index | Type | Purpose |
|---|---|---|
| `userId` | Unique | One cart per user, fast lookup |
| `expiresAt` | TTL (`expireAfterSeconds: 0`) | Auto-delete expired carts |

---

## Validation Strategy

**Zod** was chosen over Joi for its TypeScript-first design (better type inference), smaller bundle, and composable schema syntax.

- Validation is applied at the **route layer** via the `validate()` middleware factory before request data reaches the controller.
- Both `body` and `params` objects are validated and replaced with the Zod-coerced/trimmed output, ensuring downstream code never receives raw, unvalidated input.
- Validation errors are immediately returned as `400` with structured field-level messages.

---

## Promotion Engine Logic

The engine (`pricing.service.js`) is composed of pure functions with no side effects:

1. **`getTierRate(subtotal)`** — looks up the discount rate from a static config array. Array is searched highest-tier-first with `Array.find()`, so the first match wins.
2. **`getDiversityBonus(categoryCount)`** — same pattern against a bonus config array.
3. **`calculateCheckout(userId, items, subtotal)`** — composes both and assembles the response. Pure, side-effect-free, trivially testable.

Having the tier/bonus configs as constants at the top of the file makes future changes (new tiers, different amounts) a single-line edit with no logic changes.

---

## Edge Cases Handled

| Scenario | Behavior |
|---|---|
| POST item to non-existent cart | Cart is created implicitly |
| POST item that already exists in cart | Quantity and price are overwritten (upsert semantics) |
| DELETE item not in cart | 404 with descriptive message |
| Checkout with empty cart | 404 with `Cart is empty or not found` |
| Checkout with single low-value item | Returns no campaigns (zero discounts omitted from array) |
| `finalAmount` going negative | Clamped to 0 with `Math.max(0, ...)` |
| Missing `X-User-Id` header | 400 with `Missing required header: X-User-Id` |
| MongoDB TTL reaper delay | TTL background process runs approximately every 60 seconds; documents may persist briefly after `expiresAt` |

---

## Trade-offs Considered

### Sub-document items vs. separate collection

**Chosen:** Sub-documents  
**Trade-off:** If the number of items per cart could exceed hundreds, or if items needed independent querying (e.g., "find all carts containing productId X"), a separate collection with references would be more appropriate. For a shopping cart, item counts are bounded (typically under 50) and cart-scoped reads dominate — sub-documents are the right call here.

### Storing subtotal vs. computing on read

**Chosen:** Store subtotal, recompute on every write  
**Trade-off:** Read-time computation would eliminate the risk of staleness but adds CPU cost on every `GET /checkout`. Given checkout calls pricing logic on top of subtotal anyway, pre-computing subtotal is a net win.

### `upsert` via findOne + save vs. MongoDB `findOneAndUpdate`

**Chosen:** `findOne` + mutate + `save()`  
**Trade-off:** `findOneAndUpdate` with `$set`/`$push` operators would reduce round-trips, but manipulating nested array items conditionally (update if exists, push if not) via a single atomic query requires `arrayFilters` and complex operators. Using `findOne` + `save` is significantly more readable and maintainable. The trade-off is one extra round-trip per write, which is acceptable for a cart microservice.

---

## Scaling Considerations

- **Horizontal scaling:** The service is stateless (no in-memory state, no sticky sessions). Multiple instances can run behind a load balancer.
- **MongoDB Atlas / replica sets:** The schema and connection logic are compatible. For high availability, the MongoDB URI should point to a replica set.
- **Index contention:** The unique index on `userId` is a write bottleneck if many users create carts simultaneously. Acceptable for expected cart volumes; could be sharded on `userId` at very high scale.
- **Rate limiting:** Currently applied globally with `express-rate-limit`. In production behind a reverse proxy, ensure `trust proxy` is configured and rate limit by real IP / user identity rather than socket address.
- **TTL precision:** MongoDB's TTL reaper thread runs every ~60 seconds. Applications requiring exact expiry precision should supplement with application-level expiry checks.
