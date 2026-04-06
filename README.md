# Eventim Monitor — CSM Corona Brașov Hochei

A local monitoring tool that polls the Eventim Romania API and alerts you the moment a new hockey event or series for **CSM Corona Brașov** appears.

**This tool only monitors and notifies. It never purchases tickets, logs in, or interacts with any Eventim system beyond reading public search results.**

---

## Requirements

- Node.js ≥ 18 (native `fetch` is required)
- npm ≥ 9

---

## Setup

```bash
cd eventim-monitor

# Install dependencies
npm install

# Copy the example env file and customise if needed
cp .env.example .env
```

The defaults in `.env.example` work out of the box; you only need to edit if you want a different poll interval or other settings.

---

## Running

### Watch mode (continuous polling — recommended)

```bash
npm run watch
# or after building:
npm run build && npm start watch
```

The watcher polls every 5 minutes by default, logs each cycle, and fires a Windows desktop notification + detailed console output when a new event is detected.

### One-time check

```bash
npm run check
```

Polls once, reports any new events, then exits. Useful for a quick manual check without leaving a process running.

### Clear persisted state

```bash
npm run dev clear-state
```

Wipes `state.json` so the next run treats all currently known events as new again. Useful for testing or after intentionally resetting.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Run via ts-node (no build needed) |
| `npm run watch` | Start continuous watcher |
| `npm run check` | Run a single poll and exit |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled `dist/index.js` |
| `npm run typecheck` | Type-check without emitting files |
| `npm run clean` | Remove `dist/` |

---

## Configuration

All settings can be overridden via environment variables or a `.env` file:

| Variable | Default | Description |
|---|---|---|
| `POLL_INTERVAL_MS` | `300000` | Poll interval in ms (5 min) |
| `MAX_RETRIES` | `3` | Retry attempts per poll |
| `RETRY_DELAY_MS` | `5000` | Delay between retries (ms) |
| `REQUEST_TIMEOUT_MS` | `15000` | HTTP timeout (ms) |
| `SEARCH_TERM` | `corona brasov` | Eventim search query |
| `LANGUAGE` | `ro` | API language |
| `RETAIL_PARTNER` | `ROF` | Eventim retail partner ID |
| `MATCH_KEYWORDS` | `hochei,hockey` | Comma-separated hockey keywords |
| `TEAM_KEYWORD` | `corona` | Team name keyword (must co-occur) |
| `STATE_FILE_PATH` | `./state.json` | Where to persist seen event IDs |
| `NOTIFY_SOUND` | `true` | Sound on Windows toast |
| `DEBUG` | _(unset)_ | Set to `true` for verbose logs |

---

## Architecture

```
src/
├── config/           config.ts             — env-driven config
├── clients/          eventimClient.ts      — HTTP client with retry
├── domain/           types.ts              — internal model
│                     mapper.ts             — raw API → domain
├── services/         matcher.ts            — hockey event filter
│                     changeDetector.ts     — diff vs. seen state
│                     poller.ts             — polling loop
├── notifications/    notifier.ts           — INotifier interface
│                     consoleNotifier.ts    — stdout output
│                     windowsNotifier.ts    — Windows toast
├── persistence/      stateRepository.ts    — JSON file state
├── utils/            logger.ts             — timestamped logger
└── index.ts          — entry point (watch | check | clear-state)
```

### Adding a new notification channel

1. Create `src/notifications/yourNotifier.ts` implementing `INotifier`.
2. Register it in `src/index.ts` inside `buildNotifiers()`.
3. Done — no other files change.

---

## Testing detection manually

To simulate a new event being detected:

1. Run `npm run check` once to populate `state.json` with current events.
2. Open `state.json` and delete one or more IDs from `seenProductIds` (or `seenGroupIds`).
3. Run `npm run check` again — the removed IDs will fire as new alerts.

Alternatively, clear all state and re-run:

```bash
npm run dev clear-state
npm run check
```

This will treat every currently available Corona Brașov event as new and fire alerts for all of them.

---

## State file

`state.json` stores the IDs of every group and event that has already been alerted:

```json
{
  "seenGroupIds": ["4109422", "4109840"],
  "seenProductIds": ["..."],
  "lastChecked": "2025-01-01T12:00:00.000Z"
}
```

Delete this file (or run `clear-state`) to reset.

---

## Future extension points

The codebase is structured to support the following without major refactoring:

- **Additional notification channels** — implement `INotifier` and add to `buildNotifiers()`
- **Cloud / scheduled execution** — `runOnce()` and `startWatcher()` are already separated; wrap `runOnce` in any scheduler
- **Additional Eventim endpoints** — add a new client function and enrich the domain model in `mapper.ts`
- **More teams / sports** — adjust `MATCH_KEYWORDS` and `TEAM_KEYWORD` in `.env`
