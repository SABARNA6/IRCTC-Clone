# TrainTicketConnect — Copilot Instructions

## Project Overview
A full-stack IRCTC-like railway booking system (React + Express + PostgreSQL + Drizzle ORM). The architecture separates client (Vite SPA), API server (Express), and database (PostgreSQL).

**Key Technologies:**
- Frontend: React 18 + TypeScript + Wouter (routing) + TailwindCSS + Radix UI
- Backend: Express + TypeScript + Drizzle ORM
- Database: PostgreSQL with schema in `shared/schema.ts`
- Email: Nodemailer (Gmail SMTP in production, console logging in dev)

---

## Architecture Essentials

### Three-Tier Layout
```
client/          → React SPA (Vite) — UI, routing, forms
server/          → Express API — auth, bookings, business logic
shared/schema.ts → Drizzle ORM schema — single source of truth for DB
```

### Critical Data Flow (Booking)
1. User searches trains → `GET /api/trains` (read-only)
2. User initiates booking → `POST /api/bookings` (creates pending booking, reserves seats in DB transaction)
3. Payment webhook → `POST /api/webhooks/payment` (verifies, finalizes, sends email)
4. If payment fails/timeout → releases seats, cancels booking

**Why This Matters:** Bookings use database transactions (Drizzle's `db.transaction()`) to prevent seat overbooking. The quota system validates before seat allocation.

### Database Transactions & Locks
- Booking creation must be atomic: insert booking → insert passengers → allocate seats
- See `server/services/bookingService.ts` for `SELECT FOR UPDATE` patterns to prevent race conditions
- Always wrap seat allocation in transactions; see `QuotaService.validateBookingQuota()`

---

## Developer Workflows

### Start Development
```bash
npm install
npm run db:push        # Push schema to database (run once or after schema changes)
npm run db:seed        # Populate sample data
npm run dev            # Starts Express (port 3000) + Vite dev server (port 5173)
```

### Production Build
```bash
npm run build          # Builds client (→ dist/public) + server (→ dist/index.js)
npm start              # Runs production bundle
```

### Database Management
```bash
npm run db:generate    # Create migration file after schema.ts changes
npm run db:migrate     # Apply pending migrations
npm run db:push        # Push schema to DB directly (no migrations)
npm run db:reset       # Drop + recreate + seed (⚠️ destructive)
```

**Environment:** Copy `.env.example` → `.env`. Critical vars:
- `DATABASE_URL=postgresql://user:pass@host:5432/trainticket`
- `JWT_SECRET=<long-random-string>`
- `NODE_ENV=development|production`
- `SMTP_USER`, `SMTP_PASS` for Gmail (production email)

---

## Key Patterns & Conventions

### 1. Authentication & Authorization
**Pattern:** JWT tokens in `Authorization: Bearer <token>` header.

**Implementation:**
- `server/utils/jwt.ts` — `generateToken(userId, email)` and `verifyToken(token)`
- `server/middleware/auth.ts` — `authenticate` middleware extracts and validates token
- Controllers declare `AuthRequest extends Request { user?: { userId, email } }`

**Client-side:** `client/src/hooks/useAuth.jsx` provides `useAuth()` context hook with `login()`, `register()`, `logout()`.

**Example:** Protected routes in server:
```typescript
router.post('/bookings', authenticate, validate(bookingCreateSchema), bookingController.create);
```

### 2. Validation with Zod
All inputs validated via Zod schemas in `server/validators/index.ts` before reaching controllers.

**Pattern:**
```typescript
export const bookingCreateSchema = z.object({
  trainId: z.number().int().positive(),
  classId: z.number().int().positive(),
  passengers: z.array(/* ... */).min(1).max(6),
});

router.post('/bookings', validate(bookingCreateSchema), handler);
```

**Key:** Validation middleware catches errors and returns 400 before business logic runs.

### 3. Database Access (Drizzle ORM)
All DB queries use Drizzle patterns:
- Import tables from `shared/schema.ts`
- Use `db.select()`, `db.insert()`, `db.update()`, `db.delete()`
- Query builders chain: `.from(table).where(condition).limit(n)`

**Example from bookingService:**
```typescript
const availableSeats = await db
  .select({ seatID: trainSeats.seatID, seatNumber: trainSeats.seatNumber })
  .from(trainSeats)
  .where(and(eq(trainSeats.trainID, trainId), eq(trainSeats.isActive, true)))
```

**Transactions:** For atomic booking + seat allocation:
```typescript
await db.transaction(async (tx) => {
  const booking = await tx.insert(bookings).values({...}).returning();
  await tx.insert(passengers).values([...]);
  // ... seat allocation inside same transaction
});
```

### 4. Service Layer (Business Logic)
Controllers delegate to service classes (e.g., `BookingService`, `QuotaService`, `EmailService`).

**Pattern:**
- Services are static or instantiated in `server/services/*.ts`
- Controllers import and call service methods
- Services handle DB queries, calculations, side effects (email)

**Example:** `BookingService.createBooking(bookingData)` orchestrates booking + passenger creation + seat allocation.

### 5. Email System
**EmailService** (`server/services/emailService.ts`):
- **Development:** Logs to console (no real SMTP)
- **Production:** Sends via Gmail SMTP (port 465)

**Usage:**
```typescript
const emailService = new EmailService();
await emailService.sendBookingConfirmation({
  booking, train, sourceStation, destinationStation, passengers, userEmail
});
```

**Important:** Set `NODE_ENV=development` to disable actual emails during testing.

### 6. React Components & Hooks
**Patterns:**
- Functional components with hooks
- Custom hooks in `client/src/hooks/` (e.g., `useAuth()`)
- UI components use Radix UI + TailwindCSS (in `client/src/components/ui/`)
- API calls via service functions in `client/src/services/` (e.g., `authApi.login()`)

**React Query for data fetching:**
```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['trains', sourceStation, destinationStation],
  queryFn: () => trainApi.search({ sourceStation, destinationStation }),
});
```

**Pages in `client/src/pages/` use Router (`Wouter`) for navigation:**
```typescript
<Route path="/bookings" component={BookingHistory} />
<Route path="/admin/dashboard" component={AdminDashboard} />
```

### 7. Error Handling
**API Errors:** Controllers return structured JSON with `status`, `message`, `errors`:
```typescript
return res.status(400).json({ error: 'Username already exists' });
return res.status(500).json({ error: 'Failed to create user' });
```

**Client-side:** Catch and display errors from API responses; use toast notifications for feedback.

---

## Important Files & Structure

| File/Folder | Purpose |
|---|---|
| `shared/schema.ts` | Drizzle tables, enums, field definitions — **single source of truth** |
| `server/index.ts` | App setup, middleware, route registration, Vite integration |
| `server/routes/index.ts` | Route definitions with middleware & validation |
| `server/controllers/*.ts` | Request handlers for each resource |
| `server/services/*.ts` | Business logic (bookings, quotas, email, etc.) |
| `server/middleware/auth.ts` | JWT verification middleware |
| `server/utils/jwt.ts` | Token generation & verification |
| `server/validators/index.ts` | Zod schemas for all POST/PUT payloads |
| `client/src/App.tsx` | Router setup, layout |
| `client/src/hooks/useAuth.jsx` | Auth context provider & hook |
| `client/src/services/*.ts` | API client functions |
| `drizzle.config.ts` | Drizzle migration config |
| `vite.config.ts` | Vite + React setup, path aliases (`@/`, `@shared/`) |

---

## Common Workflows for AI Agents

### Adding a New API Endpoint
1. Define Zod schema in `server/validators/index.ts`
2. Add handler in `server/controllers/<resource>.ts`
3. Register route in `server/routes/index.ts` with middleware & validation
4. If needs DB changes, update `shared/schema.ts`, run `npm run db:generate` & `npm run db:push`

### Modifying Database Schema
1. Edit `shared/schema.ts` (add/remove fields, adjust Drizzle types)
2. Run `npm run db:generate` (creates migration file in `migrations/`)
3. Run `npm run db:push` to apply
4. Seed with `npm run db:seed` if needed

### Adding UI Component
1. Create `.tsx`/`.jsx` in `client/src/components/`
2. Import Radix UI components from `client/src/components/ui/`
3. Use TailwindCSS classes for styling
4. Use hooks for state/async data

### Sending Email
1. Import `EmailService` from `server/services/emailService.ts`
2. Call method like `sendBookingConfirmation()` or `sendCancellationEmail()`
3. Development: emails logged to console
4. Production: emails sent via Gmail SMTP

---

## Critical Do's & Don'ts

### ✅ Do
- Use Drizzle query builders (`db.select().from(...).where(...)`)
- Validate inputs with Zod schemas before processing
- Wrap seat allocation in DB transactions
- Check `req.user` after `authenticate` middleware
- Store secrets (JWT_SECRET, SMTP_PASS) in `.env`
- Test with `NODE_ENV=development` (disables real emails)
- Use path aliases: `@/` for client, `@shared/` for shared

### ❌ Don't
- Use raw SQL queries (use Drizzle)
- Skip validation (every POST/PUT must have schema)
- Bypass transaction safety for bookings (always use `db.transaction()`)
- Commit `.env` to git
- Hardcode config values; use environment variables
- Modify schema without running `db:generate` & `db:push`
- Mix service logic into controllers

---

## Quota System (Special Logic)
**File:** `server/services/quotaService.ts`

Bookings are grouped by quota types:
- **General**: Any passenger
- **Ladies**: Female passengers only
- **Senior Citizen**: Age ≥ 60
- **Defence**: Military only

Before seat allocation, `QuotaService.validateBookingQuota()` checks:
1. Passenger eligibility for requested quota
2. Quota availability (quota seats not exhausted)
3. Returns validation result: `{ valid: boolean, errors: string[] }`

**When adding bookings:** Always call quota validation first; throw error if invalid.

---

## Deployment Notes
- **Database:** Use managed PostgreSQL (Supabase, Railway, Neon)
- **Backend:** Stateless Express servers (Heroku, Railway, DigitalOcean)
- **Frontend:** Optional CDN (Netlify, Vercel) or serve from Express
- **Email:** Gmail SMTP requires app-specific password (not user password)
- **Secrets:** Store in environment or secrets manager, **never commit .env**

---

## Testing Checklist
Before committing changes:
1. **Compile:** `npm run check` (TypeScript)
2. **Build:** `npm run build` (client + server)
3. **Dev mode:** `npm run dev`, test manually at http://localhost:5173
4. **DB schema:** After schema changes, `npm run db:generate` & `npm run db:push`
5. **Validation:** Confirm bad inputs are rejected with 400 status
6. **Transactions:** Verify atomic booking operations with concurrent requests
