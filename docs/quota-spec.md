TrainTicketConnect — Quota Specification & Validation Checklist
Date: 2025-11-16

Purpose
This document captures IRCTC-like quota definitions used for TrainTicketConnect and provides a concrete backend & frontend validation checklist to ensure quotas are enforced consistently.

Quota summary (canonical codes)
- GN / General
- TQ / TATKAL
- PT / PREMIUM_TATKAL
- LD / LADIES
- SS / LBQ / SR (Senior / Lower Berth)
- PWD / HPQ / DIVYANG
- DF / DEFENCE
- PH / PARLIAMENT
- FTQ / FOREIGN_TOURIST
- DP / DUTY_PASS
- DPQ / VIKALANG / DIVYANG
...and any internal premium quotas

Backend validation checklist (implemented)
- Ensure `quotaCode` is included on booking requests (default `GN`).
- Validate journey date presence for time-sensitive quotas (Tatkal / Premium Tatkal).
- Tatkal & Premium Tatkal: ensure booking window rules are enforced (server-side check of days before journey). Note: specific clock-time cutoffs are best enforced at API layer with timezone-aware checks.
- Ladies (`LD`): ensure at least one female passenger or eligible combination is present.
- Senior (`SS`/`LBQ`): verify passenger ages meet thresholds (men >=60, women >=58).
- PWD / DIVYANG: require disability certificate flag/number; mark concession if present.
- Defence (`DF`): require defence authorization flag/ID for at least one passenger.
- FTQ: require passport number and nationality != 'IN'.
- Duty Pass (`DP`): require employee pass details or `isRailwayEmployee` flag.

Frontend validation checklist (recommended)
- Show `quota` selector on booking UI with help tooltips describing eligibility and required documents.
- For Tatkal/PT: grey out or block booking button when the current time is outside allowed booking window; show exact opening times for each class.
- For LD/SS/PWD/DF/FTQ/DP: show required fields (age, gender, passport, disability cert, defence authorization) in passenger forms and mark them mandatory when selected.
- Validate `totalPassengers` matches number of passenger entries before sending to server.
- Provide clear error messages returned from backend and map to form fields.

API contract expectations
- POST /api/v1/bookings accepts payload with fields:
  - `quotaCode` (string)
  - `journeyDate` (ISO date)
  - `totalPassengers` (int)
  - `passengerDetails` (array of passenger objects with name, age, gender, idNumber, idType, passportNumber, nationality, isSeniorCitizen, disabilityCertificateProvided, defenceAuthorization, isRailwayEmployee, employeePassNumber)

- On validation failure response format (recommended):
  - HTTP 400
  - { error: 'Quota validation failed', details: ['error1', 'error2'] }

Reporting & monitoring
- Log quota validation failures with context (userID, quotaCode, journeyDate, IP) to `audit_logs`.
- Create a small dashboard metric: count of quota validation failures per quota code for monitoring misuse or UI issues.

Next steps / TODOs
- Enforce Tatkal clock-time booking windows server-side using timezone-aware checks.
- Add unit tests for `QuotaService` covering each quota rule and edge cases.
- Add client-side validations in `client/src/components/BookingModal.jsx` and `SearchForm.jsx` to present early feedback.

End of quota-spec
