import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, dirname, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { unzipSync, zipSync } from "fflate";
import { CONTENT_SCRIPTS } from "../src/background/registrations.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const outdir = resolve(root, "dist/unpacked");
const packaging = process.argv.includes("--zip");
const manifestBytes = await readFile(resolve(root, "assets/manifest.json"));
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.manifest_version, 3);
assert.match(manifest.version, /^(0|[1-9]\d{0,4})(\.(0|[1-9]\d{0,4})){0,3}$/);
assert.ok(manifest.version.split(".").every((part) => +part <= 65535) && !/^0(\.0)*$/.test(manifest.version),
  "Manifest version must be a nonzero Chrome version");
assert.match(manifest.minimum_chrome_version, /^\d+$/);

const files = new Map([["manifest.json", manifestBytes]]);
const icons = { ...manifest.icons, ...manifest.action.default_icon };
for (const [size, path] of Object.entries(icons)) {
  const png = await readFile(resolve(root, "assets", path));
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", path);
  assert.equal(png.readUInt32BE(16), Number(size), path);
  assert.equal(png.readUInt32BE(20), Number(size), path);
  files.set(path, png);
}

for (const [path, source] of Object.entries({
  "content/index.css": "src/content/content.css",
  "popup/index.css": "src/popup/popup.css",
  "popup/index.html": "src/popup/index.html",
  "options/index.css": "src/options/options.css",
  "options/index.html": "src/options/index.html",
})) {
  files.set(path, await readFile(resolve(root, source)));
}

for (const [format, entryPoints] of [
  ["iife", {
    "content/index": "src/content/index.js",
    "content/page-interceptor": "src/content/interceptor.js",
  }],
  ["esm", {
    "background/index": "src/background/index.js",
    "options/index": "src/options/index.js",
    "popup/index": "src/popup/index.js",
  }],
]) {
  const result = await build({
    absWorkingDir: root,
    entryPoints,
    bundle: true,
    format,
    target: `chrome${manifest.minimum_chrome_version}`,
    outdir,
    sourcemap: !packaging && "inline",
    write: false,
  });
  for (const file of result.outputFiles) {
    files.set(file.path.slice(outdir.length + 1).replaceAll("\\", "/"), file.contents);
  }
}

const entryPages = [manifest.action.default_popup, manifest.options_ui.page];
const resources = [
  ...entryPages,
  manifest.background.service_worker,
  ...CONTENT_SCRIPTS.flatMap(({ js, css = [] }) => [...js, ...css]),
];
for (const path of resources) {
  assert.ok(files.has(path), `Missing extension resource ${path}`);
}

for (const path of entryPages) {
  const html = files.get(path).toString("utf8");
  for (const [, url] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)) {
    const asset = posix.join(posix.dirname(path), url);
    assert.ok(files.has(asset), `Missing local asset ${url} referenced by ${path}`);
  }
}

if (packaging) {
  const payload = Object.fromEntries([...files].sort(([first], [second]) => first.localeCompare(second, "en")));
  const archive = zipSync(payload, { mtime: new Date(2000, 0, 1) });
  const entries = unzipSync(archive);
  assert.deepEqual(Object.keys(entries).sort(), Object.keys(payload).sort());
  for (const [path, contents] of files) {
    assert.ok(Buffer.from(entries[path]).equals(Buffer.from(contents)), `ZIP entry differs: ${path}`);
  }

  const filename = resolve(root, `dist/argocd-ui-enhancer-${manifest.version}.zip`);
  await mkdir(dirname(filename), { recursive: true });
  await writeFile(filename, archive);
  console.log(`Verified ${filename}`);
  console.log(`SHA-256 ${createHash("sha256").update(archive).digest("hex")}`);
} else {
  for (const [path, contents] of files) {
    const target = resolve(outdir, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents);
  }
  console.log(`Built ${files.size} files in ${outdir}`);
}
