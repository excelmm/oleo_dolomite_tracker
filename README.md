# Oleo Dolomite Tracker

An interactive Gantt planner with a timeline, task list and linked milestones. Click a task name to edit it in place. Press **Enter** or click away to save, or **Escape** to cancel. The button beside the name opens the details panel.

- Edit PICs, urgency, status and dates directly in each row.
- Drag bars to move tasks or drag their edges to adjust duration.
- Add tasks at the bottom of the plan or inside a workstream.
- Start in compact rows and switch to standard spacing from the toolbar.
- Open Plan settings directly from the settings button. Focus mode has its own control.
- Shift dates in bulk and undo changes.
- Import a compatible Excel workbook or a JSON backup. Export Excel, CSV or JSON.

## Run the local preview

Use Node.js 26 and run these commands from the repository root.

```sh
node scripts/build.mjs
node scripts/validate-artifact.mjs
node tests/worker.test.mjs
node tests/local-preview.mjs
```

Open the loopback URL printed by the last command. The preview uses synthetic data and an in-memory SQLite database. Changes last until the preview process stops. Use **Export → Plan backup** to keep a local copy. Stop the preview with Ctrl+C.

## Source and storage

- `client.html` contains the planner interface and import/export tools.
- `worker/index.js` handles reads, saves and revision checks. A stale save returns HTTP 409 so it cannot overwrite newer changes.
- `db/schema.ts` and `drizzle/` define the database and migrations. For schema development, run `npm ci`, edit the schema, then run `npm run db:generate` and review the generated files.
- `scripts/build.mjs` embeds the client into the Worker in `dist/server/index.js`.

## Private deployment

The hosted version expects a private Sites deployment with a D1 binding named `DB`. Keep all endpoints behind the authenticated platform gateway. The local preview simulates a signed-in user and is intended for loopback testing only.

Configure your own project ID in the deployment environment and apply the SQL migrations before serving requests. The one-time import stores an original snapshot and a separate editable schedule. The tests demonstrate the initialization format with synthetic data.

This repository contains the application source and example data only. It does not contain a live project ID, credentials, workbooks or saved schedules.
