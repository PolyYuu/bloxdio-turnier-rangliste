# HUB Verify 1.0.13 — persistent LiveSync transport hardening

Based on the real-world-tested HUB Verify 1.0.11 identity/UI build. Version 1.0.12 is intentionally skipped because its pointer-lock experiment was not retained for the final flow.

## What changed

Tournament LiveSync events now use a persistent local outbox before upload. A transient HTTP/network failure no longer depends on Bloxd rendering the same marker again.

- Live events are stored locally before the upload attempt.
- Failed non-terminal uploads retry automatically with bounded exponential backoff.
- Queue order is preserved so a later KILL/DM/WIN cannot overtake an earlier BEGIN/PLAYER event.
- Completed uploads are deduplicated locally; backend event-id idempotency remains the second protection layer.
- Snapshot assembly is persisted in chrome.storage.local instead of service-worker memory.
- SNAPBEGIN/SNAPPLAYER state survives a service-worker restart.
- A completed snapshot remains recoverable while its upload is pending or retrying.
- Concurrent event/storage updates are serialized so fast event clusters cannot overwrite queue state.
- The Bloxd content script now hands live markers to the service worker in order and retries the handoff until the worker has accepted them.
- The popup shows queued/rejected transport state and accurately states that queued data is retried automatically.
- Resetting diagnostic counters does not delete queued gameplay events.

Signed Identity V2, registration behavior, HUB logo, PLAY notice placement and the existing World Code protocol are otherwise unchanged. No new Chrome permissions were added.

## Install / update

Use the same unpacked extension directory that currently contains HUB Verify 1.0.11. Replace its files with the contents of this package, then use Reload on the existing HUB Verify entry in chrome://extensions. Refresh open Bloxd / PLAY tabs. Do not remove the existing extension first and do not run two copies at once.

The popup should show v1.0.13.

## Validation performed before packaging

- JavaScript syntax checks for every extension JS file.
- Persistent single-event retry across a simulated service-worker restart.
- Persistent snapshot assembly across a simulated restart.
- Failed snapshot upload retains the full snapshot and retries successfully.
- 50 concurrent event enqueues retain all 50 queue entries and diagnostic observations.
- FIFO test confirms later events do not overtake a failed earlier event.
- Duplicate while queued / duplicate after success does not create a second local queue item.
- Invalid-signature HTTP 401 is retained as a rejected diagnostic item rather than retried forever.
- Server-side processing error returned as HTTP 400 remains retryable rather than being silently discarded.
- Service-worker integration path, diagnostics response, safe counter reset and heartbeat-triggered retry all pass.

World Code stays on the separately tested LiveSync v3.6.3 Persistent Relay build.
