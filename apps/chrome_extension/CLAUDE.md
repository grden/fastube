# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A Chrome extension (Manifest V3) called **FastTube** that injects into YouTube and adjusts playback speed based on AI-analyzed video segments fetched from a remote server. It also tracks time saved by the speed adjustment.

## No Build Step

This is plain JavaScript — no bundler, no npm, no transpilation. Load it directly into Chrome via `chrome://extensions` → "Load unpacked". Changes to `.js`/`.html` files take effect after reloading the extension (or the tab for `content_script.js`).

## Architecture

### Files and Roles

| File | Role |
|------|------|
| `background.js` | Service worker. Handles tab injection (SPA nav detection), cookie collection, CORS proxy to `localhost:42424`, window focus events. |
| `content_script.js` | Injected into every YouTube page. All speed/segment logic lives here. |
| `popup.js` / `popup.html` | Extension popup: smart vs. fixed mode toggle, time-saved stats. |
| `options.js` / `options.html` | Settings page opened on first install. User enters their `clientId` here — **the extension won't work without it**. |
| `api.md` | Backend API reference (Python/FastAPI). Two servers: `:5001` for speed segments, `:8001` for block/time-tracking. |

### Extension ↔ Content Script Communication

Messages flow via `chrome.runtime.sendMessage` / `chrome.tabs.sendMessage`:

- `GET_COOKIES_TXT` → background collects YouTube cookies and returns Netscape-format string
- `SAVE_PLAYBACK` → background accumulates time-saved stats into `chrome.storage.local`
- `SAVE_URL` → background saves the current clean YouTube URL to storage
- `FETCH_LOCAL_SERVER` → background proxies a POST to `http://127.0.0.1:42424/getProgressiveURL` (workaround for content script CORS restriction)
- `SET_SPEED_MODE` → popup → content script: switches between `smart` / `fixed` mode

### Injection Logic (background.js)

The extension tracks `injectedTabs: Map<tabId, {url, videoId}>` to prevent duplicate injection. Two triggers:
1. `webNavigation.onCommitted` with `transitionType === "reload"` — re-injects on page reload
2. `tabs.onUpdated` when `status === "complete"` — injects on new navigation, skipping if the same `videoId` is already loaded

Content script guards against double-execution with `window.__smartSpeedContentScriptLoaded`.

### Speed Segment System (content_script.js)

- `segments`: array of `[start, end, speedRaw, reason]` fetched from the server
- `coverage`: array of `[start, end]` intervals already requested from the server
- The apply loop runs every `200ms` (APPLY_INTERVAL_MS), finding the segment that covers `video.currentTime` and setting `video.playbackRate`
- `speedRaw` is a multiplier applied to the user's YouTube speed setting. Special case: `speedRaw === 100` means `1.1 × userRate`
- The server is requested proactively: a new 100-second window is fetched when < 40 seconds remain in the current coverage window

### Speed Modes

- **Smart** (`speedMode = "smart"`): segment-based speed from server
- **Fixed** (`speedMode = "fixed"`): ignores server segments, locks `video.playbackRate` to `fixedSpeed`

### Storage Keys (chrome.storage.local)

| Key | Contents |
|-----|----------|
| `clientId` | User identifier, required for all server requests |
| `speedMode` | `"smart"` or `"fixed"` |
| `fixedSpeed` | Number (e.g. `1.5`) |
| `url` | Current clean YouTube URL |
| `videoAvgSpeed` | Map of URL → `{avgSpeed, coveredDuration, totalDuration, segmentCount, updatedAt}` |
| `cumulateUserSave` / `cumulateServiceSave` / `cumulateTotalSave` | Cumulative time saved (seconds) |

### Backend Servers

- `https://uxc.eunnho.store:5001/` — speed segment server (`/collect`, `/save`, `/getdata`)
- `https://uxc.eunnho.store:8001/` — block/time-tracking server (`/saveWithDate`, `/block`, `/answer`) — see `api.md`
- `http://127.0.0.1:42424/` — optional local server for progressive stream URL

### Block Feature (current branch: `block`)

The `:8001` server tracks cumulative YouTube watch time per user per day. After 45 seconds of accumulated time since the last block, `is_block: true` is returned and the client should display a blocking overlay. See `api.md` for the full API contract.
