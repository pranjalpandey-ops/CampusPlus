# Campus+ (Unified College Management Ecosystem)

> **"Your Campus. Connected. Smarter."**

Campus+ is a full-stack digital campus operating system uniting student academics, faculty notes, library circulation with study pods, multi-canteen ordering with Razorpay & 6-digit pickup tokens, events & venue allocation, clubs governance, daily bulletins, and isolated role-based dashboards.

---

## Key Modules & Role Isolation

- **Student & Teacher Portals**: Library catalog, active loans & study pod reservations, canteen ordering & live tracking, faculty lecture notes (`/notes`), events & venue timeline, clubs directory, daily campus updates, and Digital Campus ID (`/profile`).
- **Librarian Console (`/librarian/*`)**: Book & journal inventory with rack/shelf locations, issue/return desk, automated overdue detection & fines, circulation ledger, and library timings/calendar broadcast.
- **Canteen Owner Console (`/canteen/*`)**: Strictly isolated per-canteen credentials, live Kanban kitchen queue, real-time stock toggles, Today's Specials, 6-digit single-use pickup code verification (`/canteen/verify-order`), and revenue analytics.
- **Club Admin / Sub-Admin Console (`/club/*`)**: Member & Core Team roster management, delegated sub-admin RBAC permissions, recruitment drives, club updates, and event proposals.
- **Super Admin Console (`/super-admin/*`)**: User & role governance, official daily updates publisher (with push notifications & 60-day auto-expiry), event proposal approvals, aggregate canteen summaries, and platform audit logs.

---

## Scalable Database & Media Architecture

| Layer | Technology | Responsibility | Fallback when Disabled |
|---|---|---|---|
| **Primary DB** | **MongoDB (Mongoose)** | Users, RBAC, Books, Loans, Study Pods, Canteens, Menus, Orders, Payments, Events, Venue Bookings, Clubs, Updates, Notes, Audit Logs | Automatic `MongoMemoryServer` in dev |
| **Cache & Locks** | **Redis (`ioredis`)** | Dashboard & catalog caching (TTL + invalidation), 6-digit pickup codes, API rate limiting, cron distributed locks | Automatic in-memory TTL store |
| **Files & CDN** | **AWS S3 + CloudFront** | Private documents via short-lived signed URLs (`notes`, `receipts`); public media (`avatars`, `food-images`, `event-banners`, `club-logos`, `assets-3d`) via CloudFront OAC | Local disk (`uploads/`) with HMAC-signed private tokens |
| **Search (Optional)** | **Elasticsearch** | Fuzzy cross-campus discovery (`fuzziness: 'AUTO'`) synced from MongoDB | Indexed MongoDB search with role scoping |
| **Payments** | **Razorpay** | Backend order creation, HMAC-SHA256 verification, idempotency keys, & webhook deduplication | Test-mode simulation fallback |

Detailed diagrams, PostgreSQL evaluation & zero-downtime migration plan:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/POSTGRESQL_MIGRATION_EVALUATION.md](docs/POSTGRESQL_MIGRATION_EVALUATION.md)

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `server/.env` (or root `.env`). By default, optional services (`Redis`, `AWS S3`, `Elasticsearch`) are safely disabled and fall back locally without setup.

To run local MongoDB, Redis, and optional Elasticsearch via Docker:
```bash
docker compose up -d mongodb redis
# Include optional Elasticsearch:
docker compose --profile search up -d
```

### 3. Run Automated Backend Tests
```bash
cd server
npm test
```

### 4. Seed & Run Development Servers
```bash
# Terminal 1 — Backend API + Socket.IO (http://localhost:5000)
cd server
npm run seed
npm start

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
cd client
npm run dev
```

Check live service health anytime at `GET http://localhost:5000/api/health` and `GET http://localhost:5000/api/health/ready`.

---

## Default Demo Accounts

| Role | Email | Password | Dashboard Scope |
|---|---|---|---|
| **Student** | `aarav.patel@campusplus.edu` | `password123` | Library, canteen, notes, events, clubs, notifications |
| **Teacher** | `rajesh.verma@campusplus.edu` | `password123` | Study notes upload, library, canteen, events, clubs |
| **Club Admin** | `priya.sharma@campusplus.edu` | `password123` | Club HQ, members, sub-admins, updates, event proposals |
| **Canteen Owner** | `canteen.admin@campusplus.edu` | `password123` | Isolated canteen orders, stock, specials, 6-digit verification |
| **Librarian** | `library.admin@campusplus.edu` | `password123` | Book/journal inventory, issue/return, fines, timings |
| **Super Admin** | `admin@campusplus.edu` | `password123` | Full governance, user roles, official updates, audit logs |

---

© 2026 Campus+ Operating System.
# CampusPlus
