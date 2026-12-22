# Developing propose-designs

Run these commands from `skills/propose-designs/` with Node.js 22.20 or later.

## Smoke test

```sh
node tests/smoke.mts
```

The smoke test creates a temporary preview, installs dependencies, runs the template tests, builds the fixtures and checks the HTTP endpoints.

Set `PLAYWRIGHT` to the absolute path of the Playwright package to include browser checks. Set `CHROMIUM` to use a specific Chromium executable.

## Typechecking

The preview build checks browser and Node code separately. To typecheck the standalone initializer and smoke script, run these commands.

```sh
npm install --no-save --no-package-lock typescript@5.9 @types/node@22 vite@8 playwright
npx tsc --noEmit --strict --skipLibCheck --target ES2022 --module NodeNext --erasableSyntaxOnly scripts/init.mts tests/smoke.mts
```
