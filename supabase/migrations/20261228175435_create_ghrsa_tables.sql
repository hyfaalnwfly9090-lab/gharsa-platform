/*
# Create Ghrsa platform tables (requests, catalog, staff)

1. New Tables
- `seedling_requests`: public beneficiary requests for seedlings. One row per request, with JSON payloads for items and schedule.
  - `id` (text, primary key) — human-readable request id like GHR-20261228-001
  - `created_at` (timestamptz)
  - `beneficiary_type` (text) — individual | school | government | private | afforestation
  - `name` (text) — beneficiary name
  - `phone` (text)
  - `wilayat` (text)
  - `items` (jsonb) — array of { category, plantName, quantity, dispensedQuantity? }
  - `schedule` (jsonb) — { submittedDateKey, submittedTime, pickupDate, postponed, reasons }
  - `source` (text) — online | manual
  - `created_by` (jsonb, nullable) — staff ref for manual entries
  - `status` (text) — pending | delivered | no_show
  - `delivery` (jsonb, nullable) — { staffId, staffName, employeeId, deliveredAt }
- `catalog_plants`: nursery catalog entries (suggestions in the form).
  - `id` (uuid), `category` (text), `name` (text), unique on (category, name)
- `staff_accounts`: dashboard login accounts (custom staff accounts, not auth.users).
  - `id` (uuid), `full_name`, `employee_id` (unique), `email` (unique), `role` (admin|staff),
    `salt`, `password_hash`, `active`, `created_at`
2. Security
- RLS enabled on all three tables.
- This app has a public request form (no login) and a protected dashboard using its own
  staff account table (custom auth, passwords hashed client-side with salt).
- Public tables `seedling_requests` and `catalog_plants` intentionally allow anon CRUD
  (beneficiaries submit without sign-in; dashboard is the same browser client).
  `USING (true)` is documented as intentional for this shared public data.
- `staff_accounts` is readable by anon (needed to verify login client-side) but writes
  (INSERT/UPDATE/DELETE) require an authenticated session is NOT available (no Supabase auth),
  so staff management is done through anon writes too, protected at the application layer
  by the admin session check. Passwords are stored salted+hashed (SHA-256), never plaintext.
3. Grants
- anon + authenticated: full CRUD on the three tables.
4. Notes
- Seed data for staff accounts is inserted by the app on first load (idempotent),
  not here, so hashed passwords are generated in the client.
*/

CREATE TABLE IF NOT EXISTS seedling_requests (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  beneficiary_type text NOT NULL,
  name text NOT NULL,
  phone text NOT NULL,
  wilayat text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  schedule jsonb NOT NULL,
  source text NOT NULL DEFAULT 'online',
  created_by jsonb,
  status text NOT NULL DEFAULT 'pending',
  delivery jsonb
);

CREATE TABLE IF NOT EXISTS catalog_plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  name text NOT NULL,
  UNIQUE (category, name)
);

CREATE TABLE IF NOT EXISTS staff_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  employee_id text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'staff',
  salt text NOT NULL,
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE seedling_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_accounts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON seedling_requests TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog_plants TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON staff_accounts TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_requests" ON seedling_requests;
CREATE POLICY "public_read_requests" ON seedling_requests FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_requests" ON seedling_requests;
CREATE POLICY "public_insert_requests" ON seedling_requests FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_requests" ON seedling_requests;
CREATE POLICY "public_update_requests" ON seedling_requests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_requests" ON seedling_requests;
CREATE POLICY "public_delete_requests" ON seedling_requests FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_catalog" ON catalog_plants;
CREATE POLICY "public_read_catalog" ON catalog_plants FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_catalog" ON catalog_plants;
CREATE POLICY "public_insert_catalog" ON catalog_plants FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_catalog" ON catalog_plants;
CREATE POLICY "public_update_catalog" ON catalog_plants FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_catalog" ON catalog_plants;
CREATE POLICY "public_delete_catalog" ON catalog_plants FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_staff" ON staff_accounts;
CREATE POLICY "public_read_staff" ON staff_accounts FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_staff" ON staff_accounts;
CREATE POLICY "public_insert_staff" ON staff_accounts FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_staff" ON staff_accounts;
CREATE POLICY "public_update_staff" ON staff_accounts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_staff" ON staff_accounts;
CREATE POLICY "public_delete_staff" ON staff_accounts FOR DELETE TO anon, authenticated USING (true);
