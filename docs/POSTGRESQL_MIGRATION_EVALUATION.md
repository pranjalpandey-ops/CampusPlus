# Future PostgreSQL Evaluation & Migration Plan

> **Important Scope Notice**: MongoDB remains the active primary database for Campus+. **No automatic data migration has been performed**, and no PostgreSQL driver is required to run the platform today. This document evaluates which bounded contexts benefit from a future move to PostgreSQL and outlines a zero-downtime migration path.

---

## 1. Domain-by-Domain Evaluation

| Domain | Current Store | PostgreSQL Fit | Technical Rationale |
|---|---|---|---|
| **Financial Transactions (`Payment`, Razorpay webhooks)** | MongoDB (`Payment`, `Order`) | **High Benefit** | Monetary amounts, gateway state transitions (`PENDING` -> `SUCCESS` / `REFUNDED`), reconciliation reports, and accounting exports benefit strongly from strict multi-table ACID transactions, serializable/read-committed row locks (`SELECT ... FOR UPDATE`), `NUMERIC(12,2)` fixed-precision arithmetic, and foreign-key integrity. |
| **Meal Credit Ledgers & Double-Entry Wallets** | MongoDB user field + order totals | **Very High Benefit** | Balance top-ups, canteen debits, refunds, and daily audit settlement should operate on an immutable append-only ledger (`ledger_entries` with positive/negative deltas summing cleanly via DB constraints and transactions) rather than mutable document fields. |
| **Venue Reservations (`VenueBooking`)** | MongoDB + time overlap query + partial unique index | **High Benefit** | PostgreSQL **Exclusion Constraints** (`EXCLUDE USING gist (venue_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE (status <> 'CANCELLED')`) enforce overlap prevention at the storage engine level—stronger than exact-start/end unique indexes for partial time overlaps. |
| **Library Borrowing (`LibraryTransaction`, `LibraryFine`)** | MongoDB atomic `$inc` + transaction docs | **Moderate-High Benefit** | Copy decrements, transaction row insertion, and overdue fine generation can execute in one relational transaction without compensation logic, plus relational JOINs simplify semester circulation audits and CSV exports. |
| **Club Memberships & Core Roles (`Club`, member rosters)** | Embedded/referenced arrays in MongoDB | **Moderate Benefit** | Many-to-many join tables (`club_memberships(user_id, club_id, role, status)`) eliminate unbounded document array growth if clubs scale to thousands of historical members and alumni. |
| **Daily Updates, Club Feeds, Catalog Metadata, Audit Streams** | MongoDB | **Keep in MongoDB** | Flexible schemas, rich nested metadata (inventory history, notification preferences, dynamic event custom fields), and document search remain cleaner in MongoDB. |

---

## 2. Recommended Target Relational Schema (Draft Reference)

If Campus+ expands to multi-campus scale or requires formal institutional finance audits, the transactional core maps cleanly to normalized tables:

1. `financial_transactions` (`id`, `order_id`, `user_id`, `canteen_id`, `gateway`, `gateway_order_id UNIQUE`, `gateway_payment_id UNIQUE`, `amount_paise BIGINT`, `currency CHAR(3)`, `status`, `idempotency_key`, `created_at`)
2. `payment_webhook_events` (`event_id PRIMARY KEY`, `gateway_order_id`, `event_type`, `received_at`)
3. `meal_credit_ledger` (`id`, `user_id`, `transaction_id`, `entry_type`, `delta_paise BIGINT`, `balance_after_paise BIGINT`, `created_at`)
4. `venue_bookings` (`id`, `venue_name`, `date_range TSTZRANGE`, `booked_by`, `status`, plus GiST exclusion constraint)
5. `library_loans` & `library_fines` (`id`, `book_id`, `borrower_id`, `issued_at`, `due_at`, `returned_at`, `status`)
6. `club_memberships` (`user_id`, `club_id`, `designation`, `is_core`, `joined_at`, `PRIMARY KEY (user_id, club_id)`)

---

## 3. Zero-Downtime Phased Migration Plan (Future Execution)

Do **not** execute big-bang cutovers. Migrate one bounded context at a time starting with Financial Transactions & Ledgers:

### Phase 1 — Schema & Repository Abstraction
- Introduce repository interfaces in `server/repositories/` (e.g., `paymentRepository.js`, `libraryLoanRepository.js`) so Express controllers stop calling Mongoose methods directly for targeted domains.
- Provision PostgreSQL (`DATABASE_URL`) alongside MongoDB and run versioned migrations (Prisma or Knex/node-pg-migrate).

### Phase 2 — Historical Backfill & Dual-Write
- Run an idempotent backfill script transferring existing MongoDB `Payment` and `Order` records into PostgreSQL using deterministic UUIDv5 / external `mongo_id` mapping columns.
- Enable **Dual-Write**: write to MongoDB (primary) and PostgreSQL (secondary) inside service boundaries, logging any mismatch metrics without failing user requests.

### Phase 3 — Shadow Reads & Parity Verification
- For read endpoints (transaction history, canteen payouts), asynchronously compare PostgreSQL query results against MongoDB responses (`diff` counter in logs) until 100% parity holds across a full billing week.

### Phase 4 — Cutover & Decommission Legacy Writes
- Flip feature flag (`USE_PG_PAYMENTS=true`) to read/write PostgreSQL as authoritative source for payments/ledgers.
- Retain MongoDB snapshots read-only for 30 days as rollback safety before removing dual-write hooks.
