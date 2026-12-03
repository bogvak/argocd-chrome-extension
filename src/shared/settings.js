export const HOSTS_KEY = "hosts";

export const SETTING_KEYS = {
  hiddenKinds: "argocd-ext-hidden-kinds",
  hideChildlessReplicaSets: "argocd-ext-hide-childless-replicasets",
  debugLogging: "argocd-ext-debug-logging",
};

export function readKinds(value) {
  return Array.isArray(value) ? value.filter((kind) => typeof kind === "string" && kind.trim()) : [];
}

export function sameKind(first, second) {
  return first.toLowerCase() === second.toLowerCase();
}

export function readSettings(values) {
  return {
    hiddenKinds: readKinds(values[SETTING_KEYS.hiddenKinds]),
    hideChildlessReplicaSets: values[SETTING_KEYS.hideChildlessReplicaSets] !== false,
    debugLogging: values[SETTING_KEYS.debugLogging] === true,
  };
}

export function watchStorage(keys, callback) {
  const values = {};
  const changedKeys = new Set();
  let initialized = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    let updated = false;
    for (const key of keys) {
      if (!Object.hasOwn(changes, key)) continue;
      values[key] = changes[key].newValue;
      if (!initialized) changedKeys.add(key);
      updated = true;
    }
    if (initialized && updated) callback(values);
  });
  return chrome.storage.local.get(keys).then((stored) => {
    for (const key of keys) {
      if (!changedKeys.has(key)) values[key] = stored[key];
    }
    changedKeys.clear();
    initialized = true;
    callback(values);
  });
}
