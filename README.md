# propose-design

Compare interactive designs locally and mark favorites across rounds.

```text
$propose-design Explore five layouts for the applications dashboard.
```

## Install

Requires Node.js 22.12+ and npm. From the repository root, run

```sh
ln -s "$PWD" ~/.agents/skills/propose-design
```

## Start a blank prototype

```sh
node scripts/init.mjs ./prototype
cd prototype
npm ci
npm run dev
```

[Add designs and use the switcher](references/iteration.md)

## Tests

```sh
node --test assets/template/tests/*.test.mjs
node tests/smoke.mjs
```
