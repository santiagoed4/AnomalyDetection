# Portfolio Vessel Planning & Scenario Tool

This repository contains a full-stack planning platform for managing a fleet of offshore vessels, planning work across global regions, and running scenario analysis. The project consists of a Vite + React frontend and an Express + Prisma backend backed by SQLite with an in-memory fallback.

## Features

- Zoomable multi-year timeline with drag-and-drop between vessels and confidence lanes.
- CRUD management for prospects, including phased work/mobilization segments and financial inputs.
- Scenario manager with include/exclude toggles, quick actions, and side-by-side comparisons.
- Reporting dashboard with probability-weighted metrics and CSV export.
- Undo/redo, global filters, and customizable portfolio settings.
- REST API with localStorage mirroring for offline-friendly usage.

## Getting started

### Prerequisites

- Node.js 18+
- npm 9+

### Install dependencies

```bash
npm install
npm run prisma:generate --workspace backend
```

### Database

The backend uses SQLite via Prisma by default. To apply schema changes and seed data:

```bash
cd backend
npx prisma migrate dev --name init
npm run prisma:seed
```

If a database connection is not available the API falls back to an in-memory data store seeded with example data.

### Development servers

Run frontend and backend concurrently:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000

### Tests

Unit tests (Vitest) cover date math, probability weighting, and yearly aggregations:

```bash
npm test
```

### Build

```bash
npm run build
```

### Project tour

1. **Dashboard** – KPI cards and aggregated tables by year and vessel. Toggle expected values to see probability-weighted results.
2. **Timeline** – Drag prospects across vessels/lanes, zoom and pan through multiple years, and edit items in the drawer. Mobilization phases display hatched styling with region tooltips.
3. **Scenarios** – Duplicate, include/exclude prospects, run quick filters (include all Commercial Base, exclude all Alternatives), and compare scenarios side-by-side with delta metrics.
4. **Settings** – Configure currency, default probabilities, and view vessel details.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start frontend & backend dev servers |
| `npm run build` | Build frontend & backend |
| `npm run preview --workspace frontend` | Preview frontend build |
| `npm run test` | Run frontend unit tests |
| `npm run prisma:migrate --workspace backend` | Apply Prisma migrations |
| `npm run prisma:seed --workspace backend` | Seed the database |

## Testing

The following areas have dedicated unit coverage via Vitest:

- Date range splitting across calendar years.
- Aggregations of work vs mobilization days and financials per year.
- Probability-weighted “expected value” calculations.
- Portfolio rollups across vessels.

## Notes

- The frontend automatically persists state to `localStorage` so users can continue offline.
- API requests proxy through Vite during development (`/api`).
- When running without the backend, the frontend uses seed data and continues to function with local persistence.
