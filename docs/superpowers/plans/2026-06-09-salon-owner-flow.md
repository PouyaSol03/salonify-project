# Salon Owner Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved mobile-first salon owner management flow with setup-first Home, owner bottom navigation, finance dashboard, services, bookings/calendar, payments, profile menu, and document verification.

**Architecture:** Keep the current `/salon-owner` route and replace the dense `SalonOwnerPanel` internals with a focused owner shell. Extend existing Django salon panel APIs instead of adding a separate admin app. Use the current mobile `MobileLayout` behavior and customer profile/bottom-navigation visual patterns.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS, Django REST Framework, Django admin, SQLite dev DB.

---

### Task 1: Backend Verification Documents

**Files:**
- Modify: `zs_back/salon/models.py`
- Modify: `zs_back/salon/serializers.py`
- Modify: `zs_back/salon/views_salon_panel.py`
- Modify: `zs_back/salon/urls.py`
- Modify: `zs_back/salon/admin.py`
- Create: `zs_back/salon/migrations/0003_salonverificationdocument.py`
- Test: `zs_back/salon/tests.py`

- [ ] Add tests for owner document upload, owner-only document listing, and admin-visible status fields.
- [ ] Run `python manage.py test salon` and confirm document tests fail because the model/API does not exist.
- [ ] Add `SalonVerificationDocument` with `document_type`, `file`, `status`, `admin_notes`, `reviewed_by`, `reviewed_at`, and timestamps.
- [ ] Add serializer and owner-scoped viewset under `/api/salon/panel/documents/`.
- [ ] Register documents in Django admin with status filters and review fields.
- [ ] Run `python manage.py test salon` and confirm tests pass.

### Task 2: Backend Activation And Finance Analytics

**Files:**
- Modify: `zs_back/salon/serializers.py`
- Modify: `zs_back/salon/views.py`
- Modify: `zs_back/salon/views_salon_panel.py`
- Test: `zs_back/salon/tests.py`

- [ ] Add tests that public salon listing hides salons unless `is_active=True` and `is_verified=True`.
- [ ] Add tests that `/api/my-salon/` exposes `is_active`, `is_verified`, and `commission_percent`.
- [ ] Add tests that analytics includes `daily_income`, `weekly_income`, `monthly_income`, `total_revenue`, `owner_share`, `platform_share`, and `payment_status_counts`.
- [ ] Run `python manage.py test salon` and confirm tests fail for missing/new behavior.
- [ ] Update `SalonSerializer` fields.
- [ ] Filter `SalonViewSet.get_queryset()` to active/verified salons.
- [ ] Extend `SalonDashboardViewSet.analytics()`.
- [ ] Run `python manage.py test salon` and confirm tests pass.

### Task 3: Frontend API Types

**Files:**
- Modify: `zibastar-front/src/lib/api.ts`

- [ ] Add `is_active`, `is_verified`, and verification document types to `Salon`.
- [ ] Add API helpers for `getSalonDocuments()` and `uploadSalonDocument()`.
- [ ] Add typed finance analytics shape while preserving existing `getSalonAnalytics()` consumers.
- [ ] Run `npm run build` and fix TypeScript errors.

### Task 4: Owner Panel Shell And Bottom Navigation

**Files:**
- Replace focused sections inside: `zibastar-front/src/pages/SalonOwnerPanel.tsx`

- [ ] Keep existing route guard behavior in `App.tsx`.
- [ ] Preserve no-salon simple creation form.
- [ ] Replace top tabs with owner bottom navigation: Home, Bookings, Services, Payments, Profile.
- [ ] Keep the owner layout mobile-first with `max-w-md`, fixed bottom nav, and bottom padding.
- [ ] Run `npm run build` and fix TypeScript errors.

### Task 5: Owner Home Dashboard

**Files:**
- Modify: `zibastar-front/src/pages/SalonOwnerPanel.tsx`

- [ ] Add setup checklist computed from salon profile, documents, services, working days/time slots, staff, and card number.
- [ ] Show checklist and activation status when salon is pending setup or verification.
- [ ] Show active dashboard with booking status, service/customer summaries, daily income, weekly income, monthly income, total revenue, and compact charts.
- [ ] Run `npm run build`.

### Task 6: Owner Bookings, Services, Payments, Profile Views

**Files:**
- Modify: `zibastar-front/src/pages/SalonOwnerPanel.tsx`

- [ ] Move services form/list into Services tab.
- [ ] Move working day/time slot and staff management into Bookings/Profile as designed.
- [ ] Add Payments tab with card update, commission, income chart, and transaction-style finance summary.
- [ ] Add Profile tab with customer-style menu rows for salon info, documents, team, gallery, settings.
- [ ] Add document upload form and document status list.
- [ ] Run `npm run build`.

### Task 7: Final Verification

**Files:**
- Frontend and backend touched above.

- [ ] Run backend tests: `python manage.py test salon`.
- [ ] Run frontend build: `npm run build`.
- [ ] Start the frontend dev server and inspect `/salon-owner` in mobile viewport if possible.
- [ ] Confirm customer routes still compile and route guards remain unchanged.
