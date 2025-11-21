**TrainTicketConnect — Architecture Design Document**

Version: 0.1
Date: 2025-11-14

1. Purpose
This Architecture Design Document (ADD) describes the high-level architecture, components, runtime topology, integration points, deployment options, scalability and security considerations for TrainTicketConnect. It is intended for developers, architects, and operations staff.

2. Goals and constraints
- Goals: reliable booking operations, clear separation of responsibilities, API-first design, deployment readiness, maintainability.
- Constraints: PostgreSQL as primary data store, Express + TypeScript backend, React + Vite frontend, Drizzle ORM for DB access, must support simulated and future real payment integrations.

3. High-level architecture
- Client: React SPA (Vite) served as static assets in production from the server or a CDN. Responsibilities: UI, client-side routing, form validation, local caching.
- API Server: Express + TypeScript. Responsibilities: authentication, business logic (search, booking, seat allocation), payments webhook receivers, email sending, admin endpoints.
- Database: PostgreSQL with schema managed by Drizzle (drizzle-kit migrations). All persistent data (users, trains, schedules, fares, bookings) stored here.
- Email: SMTP provider (nodemailer) or third-party service (SendGrid/Mailgun) for outgoing emails.
- External Integrations: Payment provider(s) via webhooks; optional analytics and monitoring services.

4. Logical components
- Authentication Module: registration, login, password reset, JWT/session management, RBAC checks.
- Search & Catalog Module: schedule lookups, station data, fare calculation, caching layer guidance.
- Booking Module: seat hold/reservation, transaction management, payment integration hooks, ticket issuance.
- Admin Module: CRUD for trains/routes/schedules/fares and reporting endpoints.
- Notification Module: email templates, retry/backoff logic, queued sending for large volumes.
- Reporting Module: aggregated queries for revenue and bookings; can run on read-replica or offline batch job for heavy reports.

5. Data flow / Sequence (common booking flow)
1. User searches schedules (client -> GET /api/v1/search).
2. User selects a schedule and requests a booking hold (POST /api/v1/bookings). Server creates a `pending` booking and reserves seats in DB within a transaction. A TTL may be applied to holds.
3. Client initiates payment. For MVP this can be simulated; in production the client redirects to payment or uses a payment SDK which calls the payment provider.
4. Payment provider calls webhook (POST /api/v1/webhooks/payment) or server receives confirmation. Server verifies signature and idempotency, then finalizes the booking: mark `paid`, decrement availability, generate ticket ID and send email.
5. If payment fails or hold TTL expires, server releases seats and updates booking to `cancelled`.

6. Deployment topology
- Single-process development: `npm run dev` runs the Express server and Vite dev server concurrently.
- Production options:
  - Option A (simple): Build frontend static assets (Vite) and serve via Express `dist/public`. Single server hosts both API and frontend.
  - Option B (recommended for scale): Host frontend on CDN (Netlify/Vercel/S3+CloudFront) and backend as stateless API on container platforms (Heroku, Railway, DigitalOcean App Platform) or Kubernetes. Use a managed PostgreSQL (Supabase/Neon/Heroku Postgres).

7. Database & Transactions
- Use Postgres transactions to ensure seat allocation and booking finalization are atomic.
- Implement pessimistic locking or optimistic checks during hold -> confirm transitions to avoid overbooking. Example patterns:
  - SELECT FOR UPDATE on schedule/seat inventory row inside a transaction.
  - Use a `seat_reservations` table with unique constraint on (schedule_id, seat_number) to prevent duplicate allocation.

8. Caching
- Read-heavy endpoints (search) may benefit from caching (Redis or in-memory) with short TTLs (30s–2min) to lower DB load.
- Cache invalidation: any write to schedules/fares/availability must invalidate related cache keys.

9. Scalability
- Stateless API servers allow horizontal scaling behind a load balancer.
- Use connection pooling and limits for Postgres to avoid connection exhaustion (pg or postgres client pooling and PgBouncer if necessary).
- For heavy reporting, use read-replicas or export data to a data warehouse.

10. Security considerations
- Transport: TLS for all traffic in production.
- Secrets: keep JWT secret, DB URL, SMTP credentials, and other secrets in environment variables or a secrets manager.
- Auth: bcrypt for password hashing. Use secure session cookie flags (HttpOnly, Secure, SameSite) when session-based auth used.
- Input: validate and sanitize inputs (use Zod or similar). Protect against SQL injection (Drizzle helps) and XSS.
- Webhooks: validate signatures and use idempotency tokens.

11. Observability & Ops
- Logging: structured logs (JSON) with request IDs for tracing.
- Metrics: collect request rate, error rate, latency, booking success/failure counts. Export to Prometheus/Grafana or a managed APM.
- Alerts: errors and booking failures should trigger alerts.

12. Backup & Recovery
- Regular DB backups (daily) and at least one-week retention for production. Test restores periodically.

13. Technology decisions & rationale
- Express + TypeScript: lightweight, flexible, large ecosystem.
- Drizzle ORM: typed queries and migration support with TypeScript-first approach.
- React + Vite: fast DX and production build.
- Postgres: ACID transactions required for booking correctness.

14. Future improvements
- Read-replica setup for heavy read workloads.
- Per-seat real-time seat map with websockets or polling for high concurrency requirements.
- Move long-running jobs (email retries, heavy reports) to a worker queue (BullMQ/Redis/RabbitMQ).

15. References
- `drizzle.config.ts`, `shared/schema.ts`, and server folder for controllers and services.

Appendix: diagram files
- Add diagrams to `diagrams/` as `architecture.png` / `sequence-booking.png` / `erd.svg` for visual reference.

End of Architecture Document
