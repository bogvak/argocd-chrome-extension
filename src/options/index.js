import { MESSAGES, request } from "../shared/messages.js";
import { readSettings, SETTING_KEYS, watchStorage } from "../shared/settings.js";

const list = document.getElementById("kind-list");
const form = document.getElementById("kind-form");
const input = document.getElementById("kind-input");
const error = document.getElementById("settings-error");
const hideChildless = document.getElementById("hide-childless-rs-checkbox");
const debugLogging = document.getElementById("debug-logging-checkbox");

function showError(message = "") {
  error.textContent = message;
  error.hidden = !message;
}

function render(values) {
  const settings = readSettings(values);
  list.replaceChildren(...settings.hiddenKinds.map((kind) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = kind;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-btn";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${kind}`);
    remove.addEventListener("click", () => save(() => request({ type: MESSAGES.hiddenKind, kind, hide: false })));
    item.append(name, remove);
    return item;
  }));
  hideChildless.checked = settings.hideChildlessReplicaSets;
  debugLogging.checked = settings.debugLogging;
}

async function save(operation) {
  showError();
  try {
    await operation();
  } catch (failure) {
    showError(`Could not save your settings. ${failure.message}`);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const kind = input.value.trim();
  if (!kind) {
    showError("Enter a resource kind.");
    return;
  }
  save(async () => {
    await request({ type: MESSAGES.hiddenKind, kind, hide: true });
    if (input.value.trim() === kind) input.value = "";
  });
});

for (const [checkbox, key] of [
  [hideChildless, SETTING_KEYS.hideChildlessReplicaSets],
  [debugLogging, SETTING_KEYS.debugLogging],
]) {
  checkbox.addEventListener("change", () => {
    const checked = checkbox.checked;
    save(async () => {
      try {
        await chrome.storage.local.set({ [key]: checked });
      } catch (failure) {
        if (checkbox.checked === checked) checkbox.checked = !checked;
        throw failure;
      }
    });
  });
}

watchStorage(Object.values(SETTING_KEYS), render)
  .catch((failure) => showError(`Could not load your settings. ${failure.message}`));
