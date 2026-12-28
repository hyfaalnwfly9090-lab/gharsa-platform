# Project memory

## Product intent & audience

- Next.js app deployed to Netlify; integrates Supabase (backend/DB via Bolt Cloud) and ExcelJS (spreadsheet handling).
- Arabic-language user; UI likely targets Arabic-speaking users. User treats design/UI/DB/features as locked scope.

## Brand personality & voice

- Not yet inferred beyond: user is protective of existing design, UI, copyright line, and features — changes should be strictly scoped to requested fixes.

## Visual design & UX direction

- Existing design is final; do not alter UI, layout, or features without explicit request.

## Decisions, constraints & rationale

- Deployment env is Netlify; local sandbox npm installs fail on memory limits (dev-env only, not a project bug).
- Package manager ambiguity existed (pnpm lockfile vs npm install in deploy env).
- Resolution: `.npmrc` set to `legacy-peer-deps=true` to avoid peer-dep conflicts during install.
- Old imported `pnpm-lock.yaml` deleted and regenerated from current `package.json` so lockfile matches declared versions (Next.js, React, Supabase, ExcelJS); version compatibility verified, no conflicts.
- Install + build both pass (build exit 0, all pages built).
- Fallback if Netlify install fails again: set Netlify install command to `pnpm install --frozen-lockfile`.
- Hard constraint: no modifications to design, UI, database (Bolt Cloud), features, or copyright line.

## Open questions & assumptions

- Assumption: Netlify will use the regenerated pnpm lockfile; actual deploy success not yet confirmed by user.
- Preferred package manager (pnpm vs npm) in production is still ambiguous.