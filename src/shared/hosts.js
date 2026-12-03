// Site access is requested for a single HTTPS DNS hostname at a time.
export function normalizeHost(input) {
  const value = input?.trim();
  if (!value) return null;

  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const host = url.hostname;
    if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
    const dnsName = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
    return dnsName.test(host) ? host : null;
  } catch {
    return null;
  }
}

export function hostPattern(host) {
  return `https://${host}/*`;
}

export function enabledHosts(origins = []) {
  return [...new Set(origins.flatMap((origin) => {
    const host = normalizeHost(origin);
    return host && origin === hostPattern(host) ? [host] : [];
  }))].sort();
}
