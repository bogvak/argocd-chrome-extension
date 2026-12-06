import { enabledHosts, hostPattern } from "../shared/hosts.js";
import { HOSTS_KEY } from "../shared/settings.js";

// Keep the IDs used by the previous release so Chrome updates registrations in place.
export const CONTENT_SCRIPTS = [
  {
    id: "argocd-kind-filter-page-interceptor",
    js: ["content/page-interceptor.js"],
    world: "MAIN",
    runAt: "document_start",
  },
  {
    id: "argocd-kind-filter",
    js: ["content/index.js"],
    css: ["content/index.css"],
    world: "ISOLATED",
    runAt: "document_idle",
  },
];

export async function syncSites() {
  const { origins } = await chrome.permissions.getAll();
  const hosts = enabledHosts(origins);
  // Open tabs use this mirror to stop filtering after permission is revoked.
  await chrome.storage.local.set({ [HOSTS_KEY]: hosts });

  const ids = CONTENT_SCRIPTS.map(({ id }) => id);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids });
  const existingIds = new Set(existing.map(({ id }) => id));
  if (!hosts.length) {
    if (existingIds.size) await chrome.scripting.unregisterContentScripts({ ids: [...existingIds] });
    return hosts;
  }

  const matches = hosts.map(hostPattern);
  const scripts = CONTENT_SCRIPTS.map((script) => ({ ...script, matches, persistAcrossSessions: true }));
  const toUpdate = scripts.filter(({ id }) => existingIds.has(id));
  const toRegister = scripts.filter(({ id }) => !existingIds.has(id));
  if (toUpdate.length) await chrome.scripting.updateContentScripts(toUpdate);
  if (toRegister.length) await chrome.scripting.registerContentScripts(toRegister);
  return hosts;
}
