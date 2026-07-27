# AAAi IDE Context for VS Code

This extension sends the active editor context to the locally running AAAi app at
`http://127.0.0.1:18480/api/context/ide`.

The payload contains the active file, owning workspace folder, language, selection,
and 1-based cursor/selection positions. Updates are debounced by 500ms. Delivery is
best-effort, so editing is unaffected when AAAi is not running.

## Development

```powershell
npm install
npm run check
npm run compile
```

Press `F5` in VS Code to run an Extension Development Host, or package the extension
with `npm run package`.
