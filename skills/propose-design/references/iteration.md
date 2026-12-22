# Iteration contract

Each design lives in iterations/NNN/ with a permanent positive integer ID padded to at least three digits. Include a standalone index.html with viewport metadata and a relative module script. Mount the app inside that document. Use relative paths for local resources.

Add metadata.json last. Give it a short name, positive round number and the numeric parent ID or null.

```json
{"name":"Proposal name","round":1,"parent":null}
```

The React shell discovers metadata automatically. Each entry runs in a fresh same-origin iframe. Switching resets state. Keep styles and navigation inside the frame. Never modify the parent, intercept shell shortcuts or use production APIs.

If a shared section comes first, put `data-iteration-focus` and `tabindex="-1"` on the first redesigned section. The shell waits for that element, including after asynchronous rendering, then scrolls to it and focuses it. Leave focus handling to the shell.

## Frameworks

Use any Vite-compatible client framework. Default to the product framework when compatible, otherwise use React and explain the choice. Ask before substituting an explicitly requested unsupported framework.

All entries share one Vite server and build. Tell the coordinator which runtimes and compilers your entry requires. The coordinator installs them in the prototype root and registers any required plugins in its `vite.config.mjs`. For example, Vue single-file components require `@vitejs/plugin-vue` alongside `vue`. Scope transforms to the relevant files, preserve the shell's React JSX settings, HTML inputs and feedback plugin, and add framework-specific checks where `tsc` lacks coverage.

## Navigation

The shell opens the latest round at /. Direct links use /ID. The Marked collection uses /marked/N where N is the one-based position sorted by ID across rounds. Read permanent IDs from .iterate/favorites.json. Use the three-dot menu for collection selection, jumps and hiding. Alt+Shift+Left or Right cycles designs. Alt+Shift+H toggles the switcher.

The grid button opens previews of the selected round or Marked collection. Select a preview to open that design or press Escape to return to the current one.
