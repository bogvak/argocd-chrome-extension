import { readKinds, sameKind } from "../shared/settings.js";

const BUILT_IN_KINDS = ["All", "Deployment", "Service", "ConfigMap", "StatefulSet"];
const PREFIX = "argocd-ext-kf";

export function loadPreference(key) {
  try {
    return JSON.parse(localStorage.getItem(`${PREFIX}-${key}`));
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(`${PREFIX}-${key}`, JSON.stringify(value));
  } catch {
    // Keep working in the current tab if this site disallows local storage.
  }
}

function element(tag, classSuffix, text) {
  const node = document.createElement(tag);
  if (classSuffix) node.className = `${PREFIX}__${classSuffix}`;
  if (text) node.textContent = text;
  return node;
}

function button(classSuffix, text, label) {
  const node = element("button", classSuffix, text);
  node.type = "button";
  node.setAttribute("aria-label", label);
  return node;
}

function makeDraggable(handle, box) {
  let drag;

  function move(left, top) {
    box.style.left = `${Math.max(0, Math.min(left, window.innerWidth - box.offsetWidth))}px`;
    box.style.top = `${Math.max(0, Math.min(top, window.innerHeight - box.offsetHeight))}px`;
    box.style.right = "auto";
  }

  const position = loadPreference("pos");
  if (position) {
    const left = Number.parseFloat(position.left);
    const top = Number.parseFloat(position.top);
    if (Number.isFinite(left) && Number.isFinite(top)) {
      requestAnimationFrame(() => { if (box.isConnected) move(left, top); });
    }
  }

  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag || event.target.closest("button")) return;
    const { left, top } = box.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    if (event.pointerId === drag?.id) move(event.clientX - drag.x, event.clientY - drag.y);
  });
  handle.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId !== drag?.id) return;
    drag = undefined;
    savePreference("pos", { left: box.style.left, top: box.style.top });
  });
}

export function createWidget(selection, onChange) {
  let customKinds = readKinds(loadPreference("custom-kinds"));
  const box = element("aside");
  box.id = "argocd-ext-kind-filter";
  box.setAttribute("aria-label", "Argo CD resource tree filter");
  const header = element("div", "header");
  const body = element("div", "body");
  body.id = "argocd-ext-kind-filter-body";

  const collapse = button("collapse", "", "Collapse kind filter");
  collapse.setAttribute("aria-controls", body.id);
  function setCollapsed(collapsed) {
    box.classList.toggle("is-collapsed", collapsed);
    collapse.textContent = collapsed ? "▸" : "▾";
    collapse.setAttribute("aria-expanded", String(!collapsed));
    collapse.setAttribute("aria-label", collapsed ? "Expand kind filter" : "Collapse kind filter");
  }
  setCollapsed(loadPreference("collapsed") === true);
  collapse.addEventListener("click", () => {
    const collapsed = collapse.getAttribute("aria-expanded") === "true";
    setCollapsed(collapsed);
    savePreference("collapsed", collapsed);
  });
  header.append(element("span", "title", "Kind filter"), collapse);

  const select = element("select");
  select.setAttribute("aria-label", "Resource kind");
  select.addEventListener("change", () => {
    selection.selectedKind = select.value;
    onChange();
  });
  const ignoreRow = element("label", "ignore-hidden-row");
  const ignore = element("input");
  ignore.type = "checkbox";
  ignore.checked = selection.ignoreHiddenDefaults;
  ignore.addEventListener("change", () => {
    selection.ignoreHiddenDefaults = ignore.checked;
    savePreference("ignore-hidden", ignore.checked);
    onChange();
  });
  ignoreRow.append(ignore, " Show hidden-by-default kinds");

  const addForm = element("form", "add-row");
  const input = element("input");
  input.type = "text";
  input.placeholder = "Add kind (e.g. Job)";
  input.setAttribute("aria-label", "Custom kind");
  const add = button(undefined, "+", "Add kind");
  add.type = "submit";
  addForm.append(input, add);

  const list = element("ul", "kind-list");
  function renderKinds() {
    const kinds = [...BUILT_IN_KINDS, ...customKinds];
    select.replaceChildren(...kinds.map((kind) => new Option(kind === "All" ? "All kinds" : kind, kind)));
    if (!kinds.includes(selection.selectedKind)) selection.selectedKind = "All";
    select.value = selection.selectedKind;
    list.replaceChildren(...customKinds.map((kind) => {
      const item = element("li");
      const remove = button("kind-remove", "×", `Remove ${kind}`);
      remove.addEventListener("click", () => {
        customKinds = customKinds.filter((entry) => entry !== kind);
        savePreference("custom-kinds", customKinds);
        renderKinds();
        onChange();
      });
      item.append(element("span", undefined, kind), remove);
      return item;
    }));
  }
  input.addEventListener("input", () => input.setCustomValidity(""));
  addForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const kind = input.value.trim();
    if (!kind || [...BUILT_IN_KINDS, ...customKinds].some((entry) => sameKind(entry, kind))) {
      input.setCustomValidity(kind ? "This kind is already in the list." : "Enter a resource kind.");
      input.reportValidity();
      return;
    }
    customKinds.push(kind);
    savePreference("custom-kinds", customKinds);
    input.value = "";
    renderKinds();
  });
  renderKinds();
  body.append(select, ignoreRow, addForm, list);
  box.append(header, body);
  makeDraggable(header, box);
  return box;
}
