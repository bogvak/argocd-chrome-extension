# ArgoCD UI Enhancer contributor notes

This repository is public. Use example hostnames in source, documentation, diagnostic captures, and commit messages. Review changes here when updating the extension's architecture.

## Code and build

- `assets/` holds the Manifest V3 manifest and icons. The manifest is the source of truth for release versions and minimum Chrome version.
- `src/background/` owns persistent dynamic content script registration and serializes hidden kind changes across extension pages and tabs. Chrome's exact HTTPS permission grants determine enabled sites. The worker mirrors that list to the existing `hosts` key in local storage so already-open tabs can stop filtering on removal.
- `src/content/` separates the isolated script, the widget, the node menu integration, and the MAIN-world EventSource interceptor. `filter-tree.js` and `resource-tree-url.js` are browser-independent and have regression tests.
- `src/popup/` manages site permission prompts, status feedback, and access to Options. The prompt must be requested inside the user's button or form event. `activeTab` provides the current HTTPS URL on toolbar invocation.
- `src/options/` edits global preferences using the existing `chrome.storage.local` keys. Widget position, collapse state, custom kinds, and the hidden-list override retain their existing per-origin `localStorage` keys.
- `tools/build.mjs` bundles the two content entry points as classic scripts and the worker and extension pages as ES modules. A build writes `dist/unpacked`. Packaging writes a versioned ZIP from a controlled file list and verifies its entries. See [README.md](README.md) for VS Code tasks and browser debugging.

## Permissions and injection

The manifest declares an optional HTTPS wildcard so users can request a specific hostname at runtime. There are no static injection rules or required host permissions. Keep stable registration IDs for upgrades. Register or update IDs as appropriate because registering an existing ID fails the whole batch. The worker reconciles on install, startup, permission changes, and popup requests. Removing access unregisters or updates the scripts and tells loaded tabs to remove the widget and restore their cached unfiltered view. Reload after first enable so the MAIN-world script executes before the app creates a stream.

## Argo CD integration

Argo CD's [applications service](https://github.com/argoproj/argo-cd/blob/master/ui/src/app/shared/services/applications-service.ts) streams each Application resource tree through a same-origin `/api/v1/stream/applications/<name>/resource-tree` EventSource. The MAIN-world script wraps that constructor at `document_start` and forwards other streams untouched. It caches the latest event in memory and filters the `result` graph before Argo CD lays it out with dagre. The graph key includes API group, kind, namespace, and name. The filter keeps descendants of matching resources and rewires affected references through hidden parents to surviving ancestors.

The isolated script reads preferences and forwards display settings only through same-origin `postMessage`. The bridge is visible to the page and carries no credentials or privileged extension commands. The node menu is rendered in a portal and populated asynchronously. A capture listener identifies the node, and the isolated script observes DOM updates to add its action. Selectors depend on Argo CD's `application-resource-tree` markup and `argo-ui` dropdown structure. Consult the upstream UI source when these change.

The one-shot resource-tree GET can show the full tree until a streaming result arrives. Some Argo CD installations wait for a reconcile before emitting that result, so the interceptor requests one normal refresh per open matching stream when no tree event has arrived. It preserves any Argo CD base path and application namespace from the stream URL. A server that denies normal refresh may only emit when the application reconciles for another reason. The extension supports Applications that use the EventSource resource tree. ApplicationSet views, custom streaming implementations, and some grouped pod menus fall outside this integration.
