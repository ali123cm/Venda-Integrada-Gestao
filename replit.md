# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Application: Gestão de Loja

POS / inventory management for small Mozambican shops, built in Portuguese (pt-PT).

### Features
- 3-click sales (POS) with product grid, cart, payment method selector
- Product catalog with variations (size/colour/etc), SKU, cost & sale price, stock & min-stock
- Customer management with auto-aggregated total spent / purchases / last visit
- Reports: dashboard, profit by period, top products, idle products, top customers, sales trend
- Alerts: low stock, restock suggestions (based on average daily sales)
- Payment methods: Dinheiro, M-Pesa, e-Mola, mKesh, Cartão
- Mobile-first responsive (bottom tab bar on mobile, sidebar on desktop)

### Currency / locale
- Money formatted as "1 250,00 MT" (pt-PT digit grouping + literal "MT" suffix)
- Phone numbers formatted as "+258 XX XXX XXXX"
- Dates via `date-fns` with `pt` locale

### Artifacts
- `artifacts/loja` — React + Vite frontend (slug `loja`, served at `/`)
- `artifacts/api-server` — Express backend (served at `/api`)

### Key files
- `lib/api-spec/openapi.yaml` — API contract (regenerate hooks via codegen command)
- `lib/db/src/schema/{products,customers,sales}.ts` — DB schemas
- `artifacts/api-server/src/routes/{products,customers,sales,reports,alerts}.ts` — backend routes
- `artifacts/api-server/src/lib/serializers.ts` — DB → API serializers (numeric → number, Date → ISO)
- `artifacts/loja/src/lib/format.ts` — `formatMt`, `formatPhone`, `formatDate`, `getInitials`
- `artifacts/loja/src/lib/queryClient.ts` — shared TanStack Query client
- `artifacts/loja/src/components/layout.tsx` — app shell with sidebar + mobile tabs
- `scripts/src/seed.ts` — sample data (run via `pnpm --filter @workspace/scripts run seed`)

### Notes for date handling
PostgreSQL aggregate columns (e.g. `MAX(createdAt)`) returned via `sql<Date>` are sometimes strings, not real `Date` objects. Always defensive-wrap with `instanceof Date ? d : new Date(d)` before calling `.toISOString()` or `.getTime()`.
