import { filterTree } from "./filter-tree.js";
import { refreshUrlFor } from "./resource-tree-url.js";
import { CONFIG_CHANNEL } from "../shared/messages.js";
import { readKinds } from "../shared/settings.js";

const NativeEventSource = window.EventSource;
const streams = new Set();
let config;

window.addEventListener("message", (event) => {
  if (event.source !== window || event.origin !== location.origin) return;
  const data = event.data;
  if (data?.source !== CONFIG_CHANNEL || data.type !== "filter-config") return;
  const next = {
    enabled: data.enabled === true,
    selectedKind: typeof data.selectedKind === "string" ? data.selectedKind : "All",
    hiddenKinds: readKinds(data.hiddenKinds),
    ignoreHiddenDefaults: data.ignoreHiddenDefaults === true,
    hideChildlessReplicaSets: data.hideChildlessReplicaSets !== false,
    debugLogging: data.debugLogging === true,
  };
  if (JSON.stringify(next) === JSON.stringify(config)) return;
  config = next;
  for (const stream of streams) stream.update();
});

function observeStream(stream, refreshUrl) {
  let latest;
  let lastDelivered;
  let refreshed = false;
  const nativeClose = stream.close.bind(stream);

  function maybeRefresh() {
    if (!config?.enabled || stream.readyState !== NativeEventSource.OPEN || refreshed || latest) return;
    refreshed = true;
    // Some Argo CD versions wait for a reconcile before sending the first tree.
    fetch(refreshUrl, { credentials: "same-origin", redirect: "error", cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (config.debugLogging) console.debug("[argocd-ui-enhancer] Requested initial tree refresh");
      })
      .catch((error) => {
        if (config.debugLogging) console.warn("[argocd-ui-enhancer] Tree refresh failed", error);
      });
  }

  function filteredData(event) {
    if (!config?.enabled) return event.data;
    try {
      const payload = JSON.parse(event.data);
      const result = payload?.result;
      if (!result || (!Array.isArray(result.nodes) && !Array.isArray(result.orphanedNodes))) return event.data;
      const tree = filterTree(result, config);
      return tree === result ? event.data : JSON.stringify({ ...payload, result: tree });
    } catch (error) {
      if (config.debugLogging) console.warn("[argocd-ui-enhancer] Could not filter resource tree", error);
      return event.data;
    }
  }

  function dispatch(event, data) {
    stream.dispatchEvent(new MessageEvent("message", {
      data,
      origin: event.origin,
      lastEventId: event.lastEventId,
    }));
  }

  // Use native listener dispatch so once, removal, and onmessage behave normally.
  stream.addEventListener("message", (event) => {
    if (!event.isTrusted || config?.enabled === false) return;
    latest = event;
    lastDelivered = filteredData(event);
    if (lastDelivered === event.data) return;
    event.stopImmediatePropagation();
    dispatch(event, lastDelivered);
  }, true);

  const handle = {
    update() {
      maybeRefresh();
      if (!latest) return;
      const data = filteredData(latest);
      if (data !== lastDelivered) dispatch(latest, data);
      lastDelivered = config.enabled ? data : undefined;
      if (!config.enabled) latest = undefined;
    },
  };
  streams.add(handle);

  stream.addEventListener("open", maybeRefresh);
  stream.addEventListener("error", () => {
    if (stream.readyState === NativeEventSource.CLOSED) streams.delete(handle);
  });
  stream.close = () => {
    streams.delete(handle);
    nativeClose();
  };
}

window.EventSource = new Proxy(NativeEventSource, {
  construct(target, args, newTarget) {
    const stream = Reflect.construct(target, args, newTarget);
    const refreshUrl = refreshUrlFor(stream.url, location.origin);
    if (refreshUrl) observeStream(stream, refreshUrl);
    return stream;
  },
});
