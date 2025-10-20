# Portfolio Vessel Planner (Offline Edition)

This project packages the scenario planning workspace as a **fully offline** static web application. No external NPM packages are required—every script relies on built-in Node.js tooling so the project can be cloned and executed inside restricted environments.

## What you get

- **Browser timeline workspace** with four vessels rendered across secured, commercial base, and alternative lanes.
- Inline hover tooltips, probability-weighted metrics, and a right-hand details drawer.
- CRUD editing for prospects (phases, mobilizations, financials) persisted to `localStorage`.
- Scenario duplication, include/exclude toggles, and comparison dialog with deltas.
- Yearly reports showing work vs. mobilization days and financial aggregates.
- Dark-mode toggle and adjustable zoom/start date controls.

## Prerequisites

- Node.js 18+ (only for the helper scripts). No npm registry access is required.

## Install

Nothing to install. There are no external dependencies, so `npm install` is unnecessary. Running it will simply exit immediately because the root `package.json` lists no packages.

## Development server

```bash
npm run dev
```

The command starts a lightweight static HTTP server on [http://localhost:4173](http://localhost:4173) that serves the assets in `apps/frontend`. During verification the server boots instantly and reports the served directory in the terminal, confirming everything is wired for local browsing without any additional setup. The application reads and writes state to the browser's `localStorage`, so changes persist between refreshes.

To preview the production bundle after running `npm run build`, use:

```bash
npm run preview
```

This serves the contents of `dist/` at the same localhost address so you can validate the exported static files with the same offline server.

### When localhost access is unavailable

If your environment blocks opening `http://localhost`, you can still run the planner directly from the static files:

1. Run `npm run build` (or copy the `apps/frontend/` folder manually).
2. Open `dist/index.html` (or `apps/frontend/index.html`) in your browser via `File → Open`.
3. Grant the browser permission to use `localStorage` for the file URL when prompted.

All logic is bundled into plain HTML, CSS, and JS files, so the app behaves identically without any web server.

## Build

```bash
npm run build
```

Copies the frontend into `dist/` so you can host it from any static web server. Use `npm run preview` to serve the build artefacts locally.

## Tests

```bash
npm test
```

Runs a small battery of Node-based assertions that cover date math, phase splitting, and profit calculations.

## Folder structure

```
apps/
  frontend/
    app.js          # UI orchestration + state updates
    data.js         # In-browser store with seeded vessels/items
    metrics.js      # Derived metrics + aggregations
    timeline.js     # Timeline rendering + drag/drop between lanes
    index.html      # Application shell
    styles.css      # Tailored styling for light/dark modes
scripts/
  dev-server.js     # Static HTTP server (no dependencies)
  build.js          # Copies frontend assets into dist/
  test.js           # Node assertions for critical calculations
```

## Offline data persistence

State lives entirely in the browser. The initial data set seeds four vessels and eight prospects, including multi-leg mobilizations across Europe → Middle East → Far East. Use the "Reset" option in your browser's storage tools if you want to return to the defaults.

## Known limitations

- Dragging bars only reassigns them to a different vessel or confidence lane. Horizontal resizing or snap-to-week adjustments are not implemented in this offline build.
- The CSV export endpoint mentioned in the original brief is not included. Reports can be copied directly from the table.
- Undo/redo and keyboard nudging are not part of this simplified runtime.

Despite these constraints, the planner delivers the essential scheduling, financial rollups, and scenario comparison features completely offline.
