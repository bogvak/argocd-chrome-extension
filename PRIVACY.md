# ArgoCD UI Enhancer Privacy Policy

ArgoCD UI Enhancer filters the Kubernetes resources displayed in the Argo CD Application resource tree on HTTPS hosts you enable.

## Data the extension uses

- When you open the toolbar popup, Chrome lets the extension read the active tab's URL to identify its hostname. The extension stores the list of enabled hostnames and your global filter preferences in the local Chrome profile.
- Widget position, collapse state, custom kinds, and the hidden-kind override are stored in the enabled site's local browser storage. Scripts on that site can read its own storage.
- On an enabled site, the extension uses resource-tree response data such as resource kinds, groups, names, namespaces, and parent relationships to render the filtered tree. It keeps the most recent stream event in browser memory while the stream is open.
- The extension can request Argo CD's normal refresh from the same HTTPS origin. Chrome sends the instance's existing session credentials as it would for its own same-origin request. The extension does not read or store passwords, tokens, or cookies.

## Sharing and control

The extension sends no data to the developer, analytics providers, or advertisers. Data processing happens in Chrome. The only server requests it initiates go to the enabled Argo CD instance for the resource-tree refresh.

To revoke access, remove a host from the toolbar popup. To clear that site's saved widget preferences, clear its site data in Chrome. Uninstalling the extension clears its Chrome extension storage.

The use of information received from Google APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.

For privacy questions, use the [project issue tracker](https://github.com/bogvak/argocd-chrome-extension/issues).
