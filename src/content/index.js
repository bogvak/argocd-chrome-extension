import { CONFIG_CHANNEL, MESSAGES, request } from "../shared/messages.js";
import { HOSTS_KEY, readSettings, SETTING_KEYS, watchStorage } from "../shared/settings.js";
import { createWidget, loadPreference } from "./widget.js";
import { clearNodeMenu, trackNodeMenu, updateNodeMenu } from "./node-menu.js";

const TREE_SELECTOR = ".application-resource-tree, .application-resource-tree__node";
const APPLICATION_PATH = /\/applications\/[^/]+(?:\/[^/]+)?\/?$/;
let enabled = false;
let widget;
let settings;
const selection = {
  selectedKind: "All",
  ignoreHiddenDefaults: loadPreference("ignore-hidden") === true,
};

function postConfig() {
  window.postMessage({
    source: CONFIG_CHANNEL,
    type: "filter-config",
    enabled,
    ...settings,
    ...selection,
  }, location.origin);
}

function updatePage() {
  const treeVisible = enabled && APPLICATION_PATH.test(location.pathname) && document.querySelector(TREE_SELECTOR);
  if (treeVisible && !widget) {
    widget = createWidget(selection, postConfig);
    document.body.append(widget);
  } else if (!treeVisible && widget) {
    widget.remove();
    widget = undefined;
    clearNodeMenu();
  }
  if (treeVisible) updateNodeMenu();
}

document.addEventListener("click", (event) => {
  if (widget) trackNodeMenu(event, (kind) => request({ type: MESSAGES.hiddenKind, kind, hide: true }));
}, true);

let scheduled = false;
new MutationObserver(() => {
  if (scheduled || !enabled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    updatePage();
  });
}).observe(document.body, { childList: true, subtree: true });

watchStorage([HOSTS_KEY, ...Object.values(SETTING_KEYS)], (values) => {
  enabled = Array.isArray(values[HOSTS_KEY]) && values[HOSTS_KEY].includes(location.hostname);
  settings = readSettings(values);
  updatePage();
  postConfig();
}).catch((error) => console.error("[argocd-ui-enhancer] Could not read preferences", error));
