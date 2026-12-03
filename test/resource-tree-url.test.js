import assert from "node:assert/strict";
import test from "node:test";
import { refreshUrlFor } from "../src/content/resource-tree-url.js";
import { enabledHosts, normalizeHost } from "../src/shared/hosts.js";

const origin = "https://argocd.example.com";

test("creates a refresh URL from a namespaced stream under an Argo CD base path", () => {
  const stream = `${origin}/tools/argo/api/v1/stream/applications/web/resource-tree?appNamespace=team-a&watch=true`;
  assert.equal(refreshUrlFor(stream, origin).href,
    `${origin}/tools/argo/api/v1/applications/web?appNamespace=team-a&refresh=normal`);
});

test("ignores other streams, unrelated paths, and cross-origin targets", () => {
  for (const stream of [
    `${origin}/api/v1/applications/web/logs`,
    `${origin}/api/v1/applications/web/resource-tree`,
    `${origin}/not-argo/stream/applications/web/resource-tree`,
    "https://example.com/api/v1/stream/applications/web/resource-tree",
  ]) {
    assert.equal(refreshUrlFor(stream, origin), null);
  }
});

test("normalizes exact HTTPS hosts and excludes wildcard permissions", () => {
  assert.equal(normalizeHost(" https://ArgoCD.Example.com/argo/applications "), "argocd.example.com");
  assert.equal(normalizeHost("http://argocd.example.com"), null);
  assert.equal(normalizeHost("https://*.example.com/*"), null);
  assert.equal(normalizeHost("https://argocd.example.com:8443"), null);
  assert.deepEqual(enabledHosts(["https://*/*", `${origin}/*`, `${origin}/*`, "http://example.com/*"]), ["argocd.example.com"]);
});
