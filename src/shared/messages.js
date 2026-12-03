export const MESSAGES = {
  sites: "sync-sites",
  hiddenKind: "update-hidden-kind",
};

export async function request(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error ?? "The extension did not respond. Reload it and try again.");
  return response.value;
}

export const CONFIG_CHANNEL = "argocd-ext";
