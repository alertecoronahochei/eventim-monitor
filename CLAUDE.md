# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project does

A local polling tool that monitors the Eventim Romania public API for new CSM Corona Brasov hockey events and sends desktop notifications (Windows toast + console). It is read-only — it never purchases tickets or authenticates.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run via ts-node (no build) |
| `npm run watch` | Continuous polling (default mode) |
| `npm run check` | Single poll then exit |
| `npm run build` | Compile TS to `dist/` |
| `npm start` | Run compiled JS |
| `npm run typecheck` | Type-check without emitting |
| `npm run simulate` | Run `scripts/simulate-detection.ts` |
| `npm run dev clear-state` | Wipe `state.json` to re-alert all events |

No test framework is configured. Use `npm run typecheck` to validate changes.

## Architecture

The polling pipeline flows: **fetch → map → filter → diff → notify → persist**.

- **Entry point** (`src/index.ts`): CLI dispatcher for `watch | check | clear-state` modes. Also holds `buildNotifiers()` — the notifier registry.
- **Config** (`src/config/config.ts`): All settings from env vars / `.env` with defaults. Single exported `config` object.
- **Client** (`src/clients/eventimClient.ts`): HTTP client hitting the Eventim public search API with retry + timeout via native `fetch` (Node 18+).
- **Domain** (`src/domain/types.ts`, `mapper.ts`): Internal types (`HockeyProductGroup`, `HockeyProduct`, `NewEventAlert`) decoupled from raw API shapes. Mapper converts raw API response to domain model — API changes should only require updating `mapper.ts`.
- **Services**: `matcher.ts` filters groups by hockey keywords + team keyword. `changeDetector.ts` diffs current groups/products against persisted `SeenState`. `poller.ts` orchestrates the full cycle and the watch loop.
- **Notifications** (`src/notifications/notifier.ts`): `INotifier` interface. Implementations: `consoleNotifier.ts` (stdout), `windowsNotifier.ts` (Windows toast via `node-notifier`). New channels implement `INotifier` and register in `buildNotifiers()`.
- **Persistence** (`src/persistence/stateRepository.ts`): Reads/writes `state.json` — tracks `seenGroupIds`, `seenProductIds`, `lastChecked`.

## Key design decisions

- Raw API types use `unknown` fields intentionally so the mapper fails gracefully on API changes rather than crashing with type errors.
- `runOnce()` and `startWatcher()` are separated so the poll cycle can be wrapped by any external scheduler.
- State is file-based (`state.json` in project root by default). Delete it or run `clear-state` to reset.
- All configuration is env-driven with sensible defaults — no `.env` file is required for basic operation.
