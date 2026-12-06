# ArgoCD UI Enhancer

A Chrome extension that makes the [Argo CD](https://argo-cd.readthedocs.io/) Application resource tree easier to scan.

- Filter by resource kind and keep its descendants. Selecting Deployment still shows its ReplicaSets and Pods.
- Hide resource kinds by default from Options or a resource's menu. Temporarily reveal those kinds through the widget or select one explicitly.
- Hide childless ReplicaSets by default. Change the preference in Options or add ReplicaSet as a custom kind and select it to see them all.
- Add custom kinds and drag or collapse the widget. Chrome remembers those widget preferences per origin.
- Enable the extension only on the HTTPS Argo CD hosts you choose.

## Build and install locally

Requires Node.js 22 or later, npm, and Chrome 102 or later.

```sh
npm ci
npm run build
```

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Select **Load unpacked** and choose `dist/unpacked` in this repository.
3. Open an Argo CD tab and choose **Enable on this site** in the toolbar popup. You can also enter the hostname in the popup.
4. Approve Chrome's site prompt, reload the Argo CD tab, and open an Application resource tree.

Moving an existing unpacked installation from the repository root to `dist/unpacked` creates a new Chrome extension ID. Disable your old copy, grant your sites in the new copy, and reapply global Options if needed. Per-origin widget preferences use the existing storage keys.

## Develop and debug

Run `npm run check` to execute the regression tests and build with source maps. VS Code provides install, debug build, check, and package tasks under **Terminal → Run Task**. The debug build is the default build task.

After editing, rebuild, click **Reload** on the extension's `chrome://extensions` card, and reload the Argo CD tab. Use the extension card's **service worker** link for registration errors, right-click the popup and select **Inspect** for popup errors, and open the Argo CD tab's DevTools for content script diagnostics. In Options, enable **Enable debug logging** to see messages tagged `[argocd-ui-enhancer]` in the Argo CD console.

## Build a Chrome Web Store package

1. Set the release version in [assets/manifest.json](assets/manifest.json). For an existing listing, use a version higher than the last uploaded package.
2. From the repository root, run these commands or the corresponding VS Code tasks.

   ```sh
   npm ci
   npm run package
   ```

3. Find the verified `dist/argocd-ui-enhancer-<version>.zip` printed by the command. The archive has `manifest.json` at its root.
4. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Choose **Add new item** for a first upload or **Package** for an existing listing, then upload that ZIP.
5. Complete the listing, privacy, distribution, and reviewer instructions before submitting. Use the [release checklist and listing copy](store/PUBLISHING.md).

If you're extending the tree integration, see [LLM.md](LLM.md) for the architecture and known limitations.
