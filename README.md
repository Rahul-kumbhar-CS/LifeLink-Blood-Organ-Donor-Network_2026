# LifeLink – Blood & Organ Donor Network

**Tagline:** *"Connecting Donors. Supporting Lives."*

LifeLink is a community-focused healthcare outreach platform designed for villages, Gram Panchayats, and towns in India. It helps citizens connect with verified volunteer blood donors nearby, coordinate emergency blood requests safely, and access official Government of India organ donation awareness resources (NOTTO).

> **Important Medical & Legal Notice:** LifeLink is a community connection and awareness platform—not a medical service, hospital, or licensed blood bank. Final blood compatibility, donor screening, and transfusions must always be performed by qualified medical professionals at a licensed blood bank. LifeLink does **not** match organ donors to recipients, allocate organs, or assess transplant eligibility.

---

## Key Features

- **Bilingual Interface (English & Kannada):** One-click switching across navigation, home page, and community guidance.
- **Privacy-First Blood Donor Directory & OpenStreetMap:** Search approved donors by blood group, state, district, village/taluk, and availability. Private phone numbers are never shown publicly—requesters submit contact requests that donors explicitly approve or decline.
- **Blood Donor Registration & Availability Management:** Validated Indian 10-digit mobile numbers, age bounds (18–65), consent checkboxes, duplicate-account prevention, and self-service availability pause/resume.
- **Emergency Blood Requests:** Post hospital blood requirements, automatically expire past-due requests, let verified donors respond with explicit consent, and allow owners to mark requests as fulfilled or closed.
- **Organ Donation Awareness (NOTTO):** Educational guide on living vs. deceased donation, myths vs. facts, voluntary awareness interest recording, and direct link to `https://notto.mohfw.gov.in/`.
- **Supabase Authentication & Role-Based Access:** General User, Blood Donor, and Administrator roles with Row Level Security (RLS) across all 7 PostgreSQL tables.
- **Administrator Dashboard:** Search, filter, paginate, approve/suspend donor profiles, review reported accounts, manage emergency requests, and review community inquiries.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide React, Leaflet (OpenStreetMap)
- **Backend:** Node.js + Express (`server.ts`)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (`@supabase/supabase-js`)

---

## Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase Database

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** and run the complete migration script in:
   `supabase/migrations/001_lifelink_schema.sql`
   This creates all 7 tables (`profiles`, `admin_roles`, `donor_profiles`, `blood_requests`, `donor_responses`, `organ_interest`, `contact_requests`), constraints, triggers, and Row Level Security (RLS) policies.
3. In **Authentication -> Providers**, ensure **Email** sign-in is enabled.

### 3. Configure Environment Variables

Copy `.env.example` to `.env` (or add these values in AI Studio **Settings -> Secrets**):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
ADMIN_BOOTSTRAP_EMAIL=admin@example.com
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in client-side code or `VITE_*` variables. It is used strictly inside `server.ts` on the server.

### 4. Run Locally

```bash
npm run dev
```

The app runs on `http://localhost:3000`.

### 5. Activate First Administrator

1. Sign up and sign in on the app with the email matching `ADMIN_BOOTSTRAP_EMAIL` (if set).
2. Open **Dashboard** and click **Claim Initial Admin Access** (available once when 0 admins exist in `admin_roles`), **or** insert your user UUID directly into `public.admin_roles` in the Supabase SQL Editor:

```sql
insert into public.admin_roles (user_id, role_level, assigned_district, is_active)
values ('YOUR_AUTH_USER_UUID', 'super_admin', 'All Districts', true);
```

---

## Production Build & Google Cloud Run Deployment

1. Build the frontend bundle:

```bash
npm run build
```

2. Start the production Express server (serves `/api/*` and `dist/` on port `3000`):

```bash
npm start
```

3. When deploying to **Google Cloud Run**:
   - Set environment variables `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_BOOTSTRAP_EMAIL` in Cloud Run service configuration (or Secret Manager).
   - Expose port `3000`.
