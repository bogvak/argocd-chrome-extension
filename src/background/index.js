import { syncSites } from "./registrations.js";
import { MESSAGES } from "../shared/messages.js";
import { readKinds, sameKind, SETTING_KEYS } from "../shared/settings.js";

let pending = Promise.resolve();

// Keep registration changes and list read/modify/write operations in one worker queue.
function enqueue(operation) {
  const result = pending.then(operation);
  pending = result.catch((error) => console.error("[argocd-ui-enhancer]", error));
  return result;
}

async function updateHiddenKind({ kind, hide }) {
  if (typeof kind !== "string" || !kind.trim() || typeof hide !== "boolean") {
    throw new Error("Enter a resource kind.");
  }
  const key = SETTING_KEYS.hiddenKinds;
  const stored = await chrome.storage.local.get(key);
  const current = readKinds(stored[key]);
  const name = kind.trim();
  const otherKinds = current.filter((entry) => !sameKind(entry, name));
  if (hide && otherKinds.length !== current.length) return;
  await chrome.storage.local.set({ [key]: hide ? [...current, name] : otherKinds });
}

function reconcile() {
  enqueue(syncSites);
}

chrome.runtime.onInstalled.addListener(reconcile);
chrome.runtime.onStartup.addListener(reconcile);
chrome.permissions.onAdded.addListener(reconcile);
chrome.permissions.onRemoved.addListener(reconcile);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  let operation;
  if (message?.type === MESSAGES.sites) operation = syncSites;
  if (message?.type === MESSAGES.hiddenKind) operation = () => updateHiddenKind(message);
  if (!operation) return;

  enqueue(operation).then(
    (value) => sendResponse({ ok: true, value }),
    (error) => sendResponse({ ok: false, error: error.message }),
  );
  return true;
});
