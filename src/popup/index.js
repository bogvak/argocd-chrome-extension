import { hostPattern, normalizeHost } from "../shared/hosts.js";
import { MESSAGES, request } from "../shared/messages.js";

const currentSiteLabel = document.getElementById("currentSiteLabel");
const enableCurrent = document.getElementById("enableCurrentBtn");
const form = document.getElementById("hostForm");
const hostInput = document.getElementById("hostInput");
const status = document.getElementById("status");
const error = document.getElementById("error");
const hostList = document.getElementById("hostList");
const empty = document.getElementById("emptyMsg");
const controls = [enableCurrent, hostInput, document.getElementById("addBtn")];
let activeHost;
let hosts = [];
let busy = true;

function show(element, message = "") {
  element.textContent = message;
  element.hidden = !message;
}

function render() {
  const alreadyEnabled = hosts.includes(activeHost);
  currentSiteLabel.textContent = activeHost ? `Current site: ${activeHost}` : "Open an HTTPS Argo CD tab to enable this site.";
  enableCurrent.textContent = alreadyEnabled ? "Site enabled" : "Enable on this site";
  for (const control of controls) control.disabled = busy;
  enableCurrent.disabled = busy || !activeHost || alreadyEnabled;
  empty.hidden = hosts.length > 0;
  hostList.replaceChildren(...hosts.map((host) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = host;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${host}`);
    remove.disabled = busy;
    remove.addEventListener("click", () => changeAccess(host, false));
    item.append(name, remove);
    return item;
  }));
}

async function syncSites() {
  hosts = await request({ type: MESSAGES.sites });
}

async function changeAccess(host, grant) {
  if (busy) return;
  show(error);
  show(status);
  if (!host) {
    show(error, "Enter a valid HTTPS hostname, such as argocd.example.com.");
    return;
  }

  busy = true;
  render();
  try {
    const permission = { origins: [hostPattern(host)] };
    if (grant && !await chrome.permissions.request(permission)) {
      show(error, "Chrome site access was declined.");
      return;
    }
    if (!grant && !await chrome.permissions.remove(permission) && await chrome.permissions.contains(permission)) {
      throw new Error("Chrome could not revoke access for this host.");
    }
    await syncSites();
    if (grant) hostInput.value = "";
    show(status, grant
      ? `Enabled on ${host}. Reload the Argo CD tab to start filtering.`
      : `Removed access to ${host}.`);
  } catch (failure) {
    show(error, `Could not update site access. ${failure.message}`);
  } finally {
    busy = false;
    render();
  }
}

enableCurrent.addEventListener("click", () => changeAccess(activeHost, true));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  changeAccess(normalizeHost(hostInput.value), true);
});
document.getElementById("openOptions").addEventListener("click", () => {
  chrome.runtime.openOptionsPage().catch((failure) => show(error, failure.message));
});

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeHost = tab?.url?.startsWith("https://") ? normalizeHost(tab.url) : null;
  await syncSites();
}

render();
init().catch((failure) => show(error, `Could not load sites. ${failure.message}`)).finally(() => {
  busy = false;
  render();
});
