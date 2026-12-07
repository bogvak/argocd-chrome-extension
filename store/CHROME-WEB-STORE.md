# ArgoCD UI Enhancer — Chrome Web Store submission

## Privacy practices

Open the extension item in the Chrome Web Store Developer Dashboard and select **Privacy practices**. The answers below match the version 0.4.0 manifest and code. [Chrome privacy fields guide](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)

### Required privacy policy URL

Paste the existing public policy URL into the **Privacy policy** field and save the tab. [Published privacy policy](https://github.com/bogvak/argocd-chrome-extension/blob/master/PRIVACY.md)

```text
https://github.com/bogvak/argocd-chrome-extension/blob/master/PRIVACY.md
```

Chrome requires a privacy policy for extensions that handle user data locally. ArgoCD UI Enhancer reads the current tab's URL to identify its hostname, stores enabled hostnames, and processes Argo CD resource-tree responses in the browser. The developer receives no telemetry. Keep the data disclosures that match this behavior. The policy requirement applies regardless of the checkbox selections. [Chrome Web Store user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) · [Chrome Web Store privacy policy requirement](https://developer.chrome.com/docs/webstore/program-policies/policies#privacy-policy)

### Single purpose description

> ArgoCD UI Enhancer helps users focus on relevant Kubernetes resources by filtering the Argo CD Application resource tree by kind while keeping related descendants visible on the HTTPS Argo CD sites they enable.

### `activeTab` justification

> When the user opens the toolbar popup, the extension uses temporary access to read the current tab's URL and identify its HTTPS hostname. This lets the user see which site is open and enable it with one click. Chrome requests separate approval before granting ongoing access to that hostname.

### `scripting` justification

> The extension uses the Scripting API to register its bundled resource-tree filter and widget on each HTTPS hostname the user enables. The filter starts at document load so it can observe Argo CD's resource-tree stream when the page opens it. The extension updates the registrations when Chrome site access changes.

### `storage` justification

> The extension uses Chrome's local extension storage to remember enabled hostnames, resource kinds hidden by default, the setting for hiding childless ReplicaSets, and the debug logging preference. These settings are shared across the toolbar popup, Options, and enabled Argo CD tabs and are available after Chrome restarts.

### Optional HTTPS host access justification

Use this if the dashboard shows a **Host permission** field for `https://*/*`.

> Argo CD is self-hosted, so its hostname varies by deployment. The optional HTTPS pattern lets users select their own instance. The extension asks Chrome for access to one specific HTTPS hostname at a time, registers scripts only after the user grants access, and lets the user revoke access through the toolbar popup.

### Remote code

- **Remote code** — Select **No**. The ZIP contains all extension scripts and styles. The extension processes Argo CD response data in the browser.

### Data usage and certification

For the category checkboxes, **Website content** covers the Argo CD resource-tree responses processed in memory. **Web history** is the conservative choice for the current tab URL and enabled hostnames. The extension uses the URL to identify the hostname when the popup opens and saves the hostnames the user enables. It does not keep a log of visited pages. Google's guidance calls for disclosing data handled locally, including website content and URLs. [Chrome Web Store user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)

The extension uses `chrome.storage.local` for enabled hostnames and global preferences, and the site's browser storage for widget preferences. It can request a normal refresh from the same HTTPS Argo CD instance. Chrome can include the existing session credentials in that request, and the extension does not directly read or store them. The publisher, analytics providers, and advertisers receive no extension data.

The publisher should review the data-use declarations against the uploaded ZIP and the public privacy policy, then confirm each applicable certification in the dashboard. The certifications cover sale or transfer of user data, use or transfer outside the single purpose, and use or transfer for creditworthiness or lending. Save the **Privacy practices** tab after completing the declarations. [Privacy fields and certification](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy#certify-your-data-use-practices) · [Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)

## Store Listing screenshot

Upload [resource-tree.png](../store/resource-tree.png) under **Store Listing → Screenshots**. The existing RGB PNG is 1280 × 800 and shows the public guestbook demo with **Deployment** selected and its ReplicaSet and Pod still visible. It meets Chrome's screenshot dimensions and covers the required screenshot. [Chrome Web Store image requirements](https://developer.chrome.com/docs/webstore/images#screenshots)

## Publisher contact email

1. In the Developer Dashboard, select the publisher that owns the item and open **Settings**. Google's guide refers to this as the **Account** page.
2. Select **Add email** under the publisher contact settings. Enter an address you control and want displayed in the extension's contact information.
3. Select **Verify email** and open the verification link Chrome Web Store sends to that address. Return to the dashboard and confirm that it shows as verified. [Google's email verification instructions](https://developer.chrome.com/docs/webstore/set-up-account#verify-your-email-address)

## Package and submission

The [version 0.4.0 ZIP](../dist/argocd-ui-enhancer-0.4.0.zip) is available in this checkout after running `npm run package`. All nine tests passed and the build verified the ZIP. Use a higher version if version 0.4.0 has already been uploaded and you need to replace that upload. The existing [release checklist](../store/PUBLISHING.md) includes an interactive Argo CD smoke test and reviewer instructions. [Chrome Web Store publishing guide](https://developer.chrome.com/docs/webstore/publish)
