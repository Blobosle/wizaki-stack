<img width="1536" height="512" alt="banner" src="https://github.com/user-attachments/assets/88234da5-551a-4415-a068-db6d1b5f4d91" />

# wizaki stack

The following are the set of agent skills built using a bottom-up approach that have proven useful to overcome real development hurdles.

Feel free to do whatever you feel like it with these.

## What the skills?

| skills | what it do? |
|---|---|
| `propose-design` | Given a bounded design to build, it will provide an interface to evaluate, iterate and develop your ideas in an iterative maner. |


## Install

With node.js 22.20 or later, run the command for your agent to install all skills globally.

**Codex**

```sh
npx skills add Blobosle/wizaki-stack --skill '*' -a codex -g
```

**Claude Code**

```sh
npx skills add Blobosle/wizaki-stack --skill '*' -a claude-code -g
```

To install only for one project, remove `-g` and run the command from that project's root.

## Development

Run `node tests/smoke.mts` from the repository root. It creates a temporary preview, installs dependencies, runs the template tests, builds the fixtures and checks the HTTP endpoints.

The preview build checks browser and Node code separately. To typecheck the standalone initializer and smoke script, install their development types at the repository root.

```sh
npm install --no-save --no-package-lock typescript@5.9 @types/node@22 vite@8 playwright
npx tsc --noEmit --strict --skipLibCheck --target ES2022 --module NodeNext --erasableSyntaxOnly skills/propose-design/scripts/init.mts tests/smoke.mts
```

Set `PLAYWRIGHT` to the absolute path of the Playwright package to include browser checks. Set `CHROMIUM` to use a specific Chromium executable.

