export function refreshUrlFor(streamUrl, pageOrigin) {
  const url = new URL(streamUrl);
  const match = /^(.*\/api\/v1)\/stream\/applications\/([^/]+)\/resource-tree$/.exec(url.pathname);
  if (url.protocol !== "https:" || url.origin !== pageOrigin || !match) return null;

  const refresh = new URL(url.origin);
  refresh.pathname = `${match[1]}/applications/${match[2]}`;
  const namespace = url.searchParams.get("appNamespace");
  if (namespace) refresh.searchParams.set("appNamespace", namespace);
  refresh.searchParams.set("refresh", "normal");
  return refresh;
}
