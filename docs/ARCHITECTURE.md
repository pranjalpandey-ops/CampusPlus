# Campus+ Scalable Database & Media Architecture

## 1. High-Level Topology

```text
React Frontend (Vite + Tailwind + Framer Motion)
        │
        ├── Public Static Media / 3D Assets ──► AWS CloudFront CDN ──(OAC)──► Private AWS S3 Bucket
        │
        └── REST API + Socket.IO ──► Express Backend (Node.js)
                                           │
                                           ├── MongoDB (Primary Source of Truth)
                                           │     Users, RBAC, Books, Loans, Study Pods,
                                           │     Canteens, Menus, Orders, Payments,
                                           │     Events, Venue Bookings, Clubs, Updates,
                                           │     Study Notes, Audit Activity Logs
                                           │
                                           ├── Redis (Cache, Rate Limits, Ephemeral State)
                                           │     Dashboard & Catalog Cache (TTL + Invalidation),
                                           │     6-Digit Pickup Verification Codes (24h TTL),
                                           │     API Rate Limiting, Cron Distributed Locks
                                           │
                                           ├── AWS S3 (+ Local Disk HMAC Fallback)
                                           │     Private Notes / Receipts via Short-Lived Signed URLs,
                                           │     Validated Avatars, Food Images, Event Banners,
                                           │     Club Logos, Library Docs, 3D Assets
                                           │
                                           └── Elasticsearch (Optional, Synced from MongoDB)
                                                 Fuzzy Global Discovery (Books, Clubs, Events,
                                                 Menus, Notes) with Automatic MongoDB Fallback
```

---

## 2. Primary Store — MongoDB & Concurrency Safeguards

MongoDB remains the permanent system of record for all domain collections. Key database-enforced invariants and performance indexes:

| Model | Indexes & Unique Guards | Safeguard Purpose |
|---|---|---|
| `Order` | `(user, createdAt)`, `(canteen, status, createdAt)`, `(verificationCode, verificationStatus)`, sparse `razorpayOrderId`, unique sparse `razorpayPaymentId` | Fast student/vendor history & duplicate Razorpay payment guard |
| `Payment` | Unique `razorpayOrderId`, unique sparse `razorpayPaymentId`, `(order, status)`, `(user, createdAt)` + `webhookEventsProcessed[]` | Idempotent payment order creation, atomic status transition, duplicate webhook deduplication |
| `Book` | `(category, archived)`, `(section, rack, availableCopies)`, text index on `title/author/category/isbn/bookId` | Filtered inventory lookup & atomic `findOneAndUpdate({ availableCopies: { $gt: 0 } })` oversell protection |
| `LibraryTransaction` | `(user, status, dueDate)`, `(book, status)`, `(status, dueDate)` | Fast overdue scan & borrower history queries |
| `Event` & `EventRegistration` | `(status, eventDate)`, unique compound `(event, user)` | Atomic seat reservation (`registeredCount < capacity`) + DB-level duplicate registration prevention |
| `VenueBooking` | `(venueName, date, status)` + partial unique index `(venueName, date, startTime, endTime)` where `status != 'CANCELLED'` | Eliminates overlapping slot double-booking |
| `Notification` & `Update` | `(user, isRead, createdAt)`, `(expiresAt, isPublished, createdAt)`, `(club, createdAt)` | Sub-millisecond unread feed filtering and scheduled 60-day expiry cleanup |

### Pagination Support
`server/utils/pagination.js` parses `page` and `limit` query parameters consistently, preserving backwards-compatible top-level list arrays (`books`, `events`) while returning a `pagination` object (`page`, `limit`, `total`, `totalPages`) whenever paginated queries are requested.

### Note on Cassandra
Apache Cassandra is intentionally **not** used. Campus+ operates relational/transactional workflows with strong consistency requirements (payments, book stock, capacity limits, venue slots) at single-institution scale, where MongoDB + Redis (and optional PostgreSQL for financial ledgers) avoid eventual-consistency hazards without operational bloat.

---

## 3. Caching & Coordination Layer — Redis (Graceful Fallback)

Implemented in `server/config/redis.js`, `server/services/cacheService.js`, and `server/middleware/rateLimitMiddleware.js`. When `REDIS_ENABLED=false` or Redis is offline locally, all caching, verification codes, locks, and rate limits run seamlessly against an in-memory TTL store.

- **Cached Read Paths**:
  - `GET /api/admin/stats` (`cache:admin:stats`, 25s TTL)
  - `GET /api/canteens` (`cache:canteen:list`, 60s TTL) & unfiltered `GET /api/menu` (`cache:canteen:menu:...`, 25s TTL)
  - Unfiltered `GET /api/books` (`cache:library:books:...`, 30s TTL)
- **Active Cache Invalidation**: Every book issue/return/edit, menu edit/toggle, special update, or order placement invalidates `cache:library:*`, `cache:canteen:*`, and `cache:admin:*`.
- **Ephemeral Order Verification Codes**: 6-digit pickup codes are cached in `verify:code:<code>` (24h TTL) on order placement and atomically consumed when collected or cancelled.
- **Distributed Cron Locks**: `acquireDistributedLock` ensures multi-instance Express deployments do not duplicate expired-update cleanup or daily library overdue reminder broadcasts.
- **Rate Limiting**: `createRateLimiter` sets standard `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` headers, enforcing stricter limits on `/api/auth/login`, `/api/auth/register`, and `/api/payments/*`.

---

## 4. Object Storage & CDN — AWS S3 + CloudFront

Implemented in `server/services/storageService.js`, `server/controllers/storageController.js`, `server/routes/storageRoutes.js`, and wired into `noteController.js`.

- **Private Bucket Policy**: S3 buckets stay strictly private (`ServerSideEncryption: 'AES256'`). Publicly cacheable prefixes (`public/avatars/*`, `public/food-images/*`, `public/event-banners/*`, `public/club-logos/*`, `public/assets-3d/*`) are served via AWS CloudFront Origin Access Control (`AWS_CLOUDFRONT_DOMAIN`).
- **Private Objects & Signed URLs**: Study notes (`private/notes/*`), receipts, and private library attachments require authentication and receive short-lived presigned S3 GET URLs (or HMAC-SHA256 timed download tokens in `local` mode). Direct unauthenticated access to `/uploads/private/*` returns `403`.
- **Validation**: All uploads enforce folder-specific MIME allow-lists, executable rejection (`.exe`, `.bat`, `.sh`, etc.), and byte caps (`5MB` images, `15MB` 3D `.glb`/`.gltf`, `20MB` documents).

---

## 5. Optional Full-Text Search — Elasticsearch

Implemented in `server/services/elasticsearchService.js` and integrated into `server/controllers/searchController.js`.

- When `ELASTICSEARCH_ENABLED=true` and `ELASTICSEARCH_URL` responds cleanly, `/api/search?q=...` executes weighted fuzzy matching (`fuzziness: 'AUTO'`, `title^3`, `name^3`, `author^2`, `subject^2`) across indexed public/catalog entities while keeping sensitive student/order records strictly RBAC-filtered via MongoDB.
- Book, Menu Item, and Study Note mutations trigger non-blocking incremental index sync (`indexDocument` / `removeDocument`). Super Admins can trigger full catalog re-sync via `POST /api/search/reindex`.
- When Elasticsearch is disabled or unreachable, `/api/search` automatically falls back to MongoDB indexed search with zero downtime.

---

## 6. Deployment & Operations

### Local Development (Zero External Dependencies)
```bash
cd server && npm install
npm test
npm start
```
In another terminal:
```bash
cd client && npm install && npm run dev
```

### Local Docker Stack (MongoDB + Redis + Optional Elasticsearch)
```bash
docker compose up -d mongodb redis
# Or include Elasticsearch:
docker compose --profile search up -d
```

### Production Checklist
1. Set `NODE_ENV=production`, a strong `JWT_SECRET`, and a separate `STORAGE_SIGNING_SECRET`.
2. Provision managed MongoDB Atlas / Replica Set (`MONGO_URI`) and Redis (`REDIS_ENABLED=true`, `REDIS_URL`).
3. Create a private AWS S3 bucket (Block Public Access ON), configure CloudFront Origin Access Control for `public/*`, and set `STORAGE_PROVIDER=s3`, `AWS_S3_BUCKET`, `AWS_REGION`, and `AWS_CLOUDFRONT_DOMAIN`.
4. Set live Razorpay keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) and register `POST /api/payments/webhook` in the Razorpay Dashboard.
5. Verify readiness via `GET /api/health` and `GET /api/health/ready` (`200 OK`, all active services `"connected"`).
