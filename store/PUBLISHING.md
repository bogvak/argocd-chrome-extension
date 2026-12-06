# Chrome Web Store release checklist

## Package

1. Use Node.js 22 or later. Update `version` in [assets/manifest.json](../assets/manifest.json). For an existing item, use a version higher than the last uploaded package.
2. Run `npm ci`, then `npm run package` from the repository root. Packaging runs the tests, builds the extension, verifies the ZIP, and prints its path and SHA-256 digest.
3. Before uploading, extract that ZIP to a temporary directory. In `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the extracted directory containing `manifest.json`. Enable an HTTPS Argo CD host, reload its tab, and verify filtering, Options, and removal of site access.
4. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) with your publisher account. For the first release, click **Add new item** and upload the ZIP. For an update, open your item and use the **Package** tab to upload it. [Chrome publishing guide](https://developer.chrome.com/docs/webstore/publish)

## Store Listing

- **Name** — ArgoCD UI Enhancer
- **Category** — Developer Tools
- **Language** — English
- **Icon** — [128 × 128 PNG](../assets/icons/icon128.png)
- **Screenshot** — [1280 × 800 resource tree screenshot](resource-tree.png) from the public Argo CD guestbook demo
- **Small promotional tile** — [440 × 280 PNG](small-promo.png)

### Description

Make the Argo CD Application resource tree easier to scan. Filter by kind while keeping its descendants visible. For example, select Deployment to keep its ReplicaSets and Pods in view.

Add custom kinds, hide kinds you rarely need, and hide childless ReplicaSets. The floating filter panel can move or collapse, and remembers its layout for each site.

Choose which HTTPS Argo CD hosts to enable in the toolbar popup. Reload the tab after granting access. The extension processes resource-tree data in your browser and uses your Argo CD server for its normal tree refresh. This is an independent extension for Argo CD.

## Privacy

Publish [the privacy policy](../PRIVACY.md) at a publicly accessible URL and use that URL in the dashboard. The privacy disclosures should cover local processing of the enabled site hostname, Argo CD resource-tree content, and preferences, plus the same-origin normal refresh. Answer the dashboard's certifications based on those data flows. [Chrome privacy fields guide](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)

**Single purpose** — Help users focus on relevant Kubernetes resources in the Argo CD Application resource tree.

| Permission | Suggested justification |
| --- | --- |
| `storage` | Store enabled hostnames, hidden kinds, and extension preferences in the local Chrome profile. |
| `scripting` | Register a resource-tree filter and widget on each user-enabled host. The filter must run before the page opens its tree stream. |
| `activeTab` | Read the current tab's hostname when the user opens the toolbar popup so they can enable that host. |
| Optional HTTPS host access | Argo CD can be self-hosted on different domains. The popup asks Chrome for access to one specific HTTPS hostname chosen by the user. |

All executable files are bundled in the ZIP. The extension loads no remote code.

## Test instructions

1. Open the [public Argo CD guestbook demo](https://cd.apps.argoproj.io/applications/argocd/example.guestbook).
2. In the extension popup, click **Enable on this site**, approve the prompt, and reload the tab.
3. In the resource tree, select **Deployment** in the floating **Kind filter**. Verify that the deployment keeps its ReplicaSet and Pod and the unrelated Service disappears.
4. In Options, add `Pod` under **Hidden by default**. Verify that the Pod disappears, then select **Show hidden-by-default kinds** in the widget to bring it back.
5. Remove the host in the popup and verify that the widget disappears.

Confirm demo availability before submitting. If the demo cannot supply a filtered stream during review, use an HTTPS test instance with a sample application, a reviewer account, and permission to perform a normal refresh. Supply access details in the dashboard.

## Distribution and submission

Choose visibility and regions in **Distribution**, confirm the publisher contact and privacy URL, then use **Submit for review**. Use the dashboard's deferred publishing option if you want to decide when an approved version goes live. [Chrome publishing guide](https://developer.chrome.com/docs/webstore/publish)
