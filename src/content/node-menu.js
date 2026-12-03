const NODE_SELECTOR = ".application-resource-tree__node";
const ANCHOR_SELECTOR = ".application-resource-tree__node-menu .argo-dropdown__anchor";
const MENU_SELECTOR = ".argo-dropdown__content.is-menu.opened ul";
const ITEM_CLASS = "argocd-ext-hide-by-default-item";
let pending;

export function trackNodeMenu(event, hideKind) {
  const anchor = event.target.closest?.(ANCHOR_SELECTOR);
  if (!anchor) {
    if (!event.target.closest?.(MENU_SELECTOR)) pending = undefined;
    return;
  }
  clearNodeMenu();
  const title = anchor.closest(NODE_SELECTOR)?.title;
  const kind = /^kind:\s*([^\r\n]+)/im.exec(title ?? "")?.[1].trim();
  if (kind) pending = { kind, hideKind };
}

export function clearNodeMenu() {
  pending = undefined;
  for (const item of document.querySelectorAll(`.${ITEM_CLASS}`)) item.remove();
}

export function updateNodeMenu() {
  if (!pending) return;
  // Argo CD renders the menu in a portal and fills the list asynchronously.
  const menu = document.querySelector(MENU_SELECTOR);
  if (!menu?.children.length) return;

  const { kind, hideKind } = pending;
  pending = undefined;
  const item = document.createElement("li");
  item.className = `application-details__action-menu ${ITEM_CLASS}`;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `Hide ${kind} by default`;
  button.addEventListener("click", async (event) => {
    event.stopPropagation();
    button.disabled = true;
    try {
      await hideKind(kind);
      document.body.click();
    } catch (error) {
      button.textContent = "Could not save. Try again.";
      button.title = error.message;
      button.disabled = false;
    }
  });
  item.append(button);
  menu.append(item);
}
