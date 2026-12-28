# Project memory

## Product intent & audience

- Next.js app (Tailwind v4) deployed to Netlify; integrates Supabase (backend/DB via Bolt Cloud) and ExcelJS.
- Arabic RTL platform: "منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية" — a request submission form for a landscaping/tree department (Oman; Asia/Muscat timezone).
- Scope is locked: scheduling, disbursement, calendar, reports logic, Excel export, DB, and copyright line ("م. هيفاء النوفلي | رئيسة قسم التشجير والحدائق") must not be changed; only UI polish on the homepage is permitted.
- Admin side exists at /dashboard/login ("لوحة التحكم").

## Brand personality & voice

- Official municipal/government tone: orderly, elegant, professional Arabic (فصحى).
- Green identity (#14452F dark green) with calm, clean presentation.

## Visual design & UX direction

- Font: Tajawal (Google Fonts) as base; a Kufi heading font retained for titles.
- Header: dark green #14452F, plant logo, full platform title, "لوحة التحكم" button linking to /dashboard/login; must work on desktop and mobile (wraps on small screens).
- Homepage form: white wide card, soft borders, calm page background #F8FAF8.
- PostCSS config matches installed Tailwind v4; verify built CSS contains colors/fonts after changes.
- Form: 5 categories, no message-number field, 50 requests/day cap (Asia/Muscat) — do not alter.
- Do not alter UI, layout, or features without explicit request.

## Decisions, constraints & rationale

- Hard constraints: no changes to design beyond requested, DB (Bolt Cloud), logic (scheduling/disbursement/calendar/reports), Excel file, or copyright line.
- `.npmrc` has `legacy-peer-deps=true`; old `pnpm-lock.yaml` deleted and regenerated from `package.json` (Next.js, React, Supabase, ExcelJS) — install + build pass.
- Local sandbox npm installs fail on memory limits (dev-env only, not a project bug).
- Fallback if Netlify install fails: set install command to `pnpm install --frozen-lockfile`.

## Open questions & assumptions

- Netlify deploy success with regenerated pnpm lockfile not yet confirmed.
- Preferred package manager (pnpm vs npm) in production still ambiguous.