# Salon Owner Flow Design

## Goal

Build a mobile-first salon-owner experience that starts with guided setup and becomes a real management dashboard after the salon is complete. The owner must be able to manage the beauty salon without breaking the existing customer flow.

The owner app uses the same mobile-only constraint as the customer app. Desktop should continue to show the existing "use mobile device" layout through `MobileLayout`.

## Current Context

Frontend:

- `src/App.tsx` routes `/salon-owner` to `SalonOwnerPanel`.
- `SalonOwnerPanel.tsx` currently combines salon creation, dashboard, services, staff, schedule, settings, and payments in one dense screen.
- Customer screens use a bottom navigation and profile menu pattern that should guide owner layout.

Backend:

- `Salon` already has `is_active`, `is_verified`, `commission_percent`, `card_number`, services, staff, working days, time slots, gallery, and owner relationships.
- Admin can already mark a salon active/verified in Django admin.
- There is no dedicated verification document model/API for owner uploads yet.

## Product Flow

### First-Time Owner

If the owner has no salon, show a simple salon creation form only:

- Salon name
- Salon type
- Phone number
- City
- Address
- Optional short description

Avoid asking for full service, time, finance, team, and document details in this first form.

After creation, route the owner into the owner Home tab. Home shows setup progress instead of dumping them into every form.

### Setup-First Home

Until the salon is ready, Home shows a checklist with completion status:

- Basic salon profile
- Verification documents
- Services and prices
- Working days and time slots
- Team members
- Payment/settlement card

The checklist is not a wizard that traps the owner. Owners can still use bottom navigation, but Home keeps the next required action visible.

### Active Owner Dashboard

After setup is complete and admin verifies the salon, Home becomes the daily management dashboard:

- Today bookings
- Pending bookings
- Completed services
- Daily income
- Weekly income
- Month income
- Total successful payments
- Platform commission
- Owner settlement amount
- Popular services
- Recent customers
- Verification/activation status

Finance metrics must be prominent because they are critical to the salon owner.

## Owner Navigation

Use permanent owner bottom navigation:

- Home
- Bookings
- Services
- Payments
- Profile

This replaces the current top tab approach inside `SalonOwnerPanel`.

### Home

Before verification:

- Setup progress card
- Required action checklist
- Activation status
- Admin review status

After verification:

- Operational dashboard
- Finance summary cards
- Income chart
- Booking status chart
- Popular services list
- Recent customer activity

### Bookings

Combine reservations and calendar/time management:

- Booking list
- Status update actions
- Working days
- Time slots
- Empty states when services or working days are missing

Calendar/time setup belongs here because it directly controls reservation availability.

### Services

Dedicated daily-use page:

- Service list
- Add/edit service
- Price
- Duration
- Description
- Active/inactive status

Prices must be easy to scan and edit.

### Payments

Dedicated finance page:

- Daily income
- Weekly income
- Monthly income
- Total income
- Pending settlement
- Settled amount
- Platform commission
- Card number for settlement
- Transaction list
- Simple charts for income trend and payment status

Charts can be implemented with lightweight CSS/SVG bars or a small chart library if the project already adopts one. Do not add a heavy chart dependency unless necessary.

### Profile

Use the customer profile menu style for owner settings:

- Salon information
- Documents and verification
- Team members
- Gallery/photos
- Account settings
- Exit to customer app if allowed

Documents and verification status live here.

## Verification Documents

Add backend support for salon verification uploads:

- Model: `SalonVerificationDocument`
- Fields:
  - salon
  - document_type
  - file
  - status: pending, approved, rejected
  - admin_notes
  - uploaded_at
  - reviewed_at
  - reviewed_by

Owner API:

- List own salon documents
- Upload documents
- Replace or add another required document

Admin:

- See uploaded files in Django admin
- Filter by status and salon
- Approve/reject documents
- Mark salon `is_verified=True` and `is_active=True` once requirements are satisfied

Activation behavior:

- Newly created salons should not be treated as fully active until verification is complete.
- Public customer salon listing should only show active and verified salons.
- Owner can still manage setup while pending verification.

## UI Requirements

Mobile only:

- Must work inside current `MobileLayout`.
- Target width should match existing customer pages: `max-w-md`.
- No desktop-only dashboard layout.
- No horizontal overflow.
- Text must fit inside buttons/cards on small mobile screens.
- Bottom navigation must stay fixed and avoid covering page content.

Visual style:

- Reuse customer app spacing, bottom navigation behavior, and profile menu row pattern.
- Keep management UI practical and scannable.
- Avoid turning owner setup into a marketing page.
- Finance cards and charts should be clear, compact, and readable.

## Data Flow

Frontend loads `/my-salon/`.

If no salon:

- Show simple create form.

If salon exists:

- Load salon profile, services, working days, staff, analytics, documents, bookings, and payments as needed by each tab.
- Compute setup progress from existing data and document statuses.
- Show activation state from `salon.is_active` and `salon.is_verified`.

Backend:

- Extend salon serializer to expose `is_active`, `is_verified`, and `commission_percent`.
- Extend analytics endpoint to include daily, weekly, monthly income and payment status counts.
- Add document model, serializer, viewset, URLs, migration, and admin registration.
- Filter public salon list to active and verified salons.

## Testing

Frontend verification:

- Build must pass with `npm run build`.
- Owner page must render in mobile viewport.
- No owner bottom navigation overlap.
- No horizontal scrolling in key owner pages.
- Existing customer routes must still work.

Backend verification:

- Django checks/migrations must pass.
- Document upload serializer/view permissions must restrict owners to their own salon.
- Public salons endpoint must hide inactive/unverified salons.
- Analytics endpoint must return finance metrics without breaking existing frontend consumers.

## Scope

In scope:

- Owner shell and bottom navigation
- Setup-first Home
- Owner dashboard finance cards and charts
- Owner Payments tab
- Owner Services tab
- Owner Bookings/calendar tab
- Owner Profile menu
- Verification document upload/review backend
- Admin document review support
- Public listing active/verified filtering

Out of scope:

- Multi-salon switching
- Advanced accounting exports
- Full admin web dashboard outside Django admin
- Desktop owner dashboard
