<img width="1536" height="512" alt="banner-1" src="https://github.com/user-attachments/assets/cb4d8dd9-8d0d-421f-af88-5e361203690c" />

# Wizaki Stack

## Skills

[propose-design](skills/propose-design/SKILL.md) builds interactive alternatives for a page or feature in a separate prototype. Compare designs in a local preview, mark your favorites and ask for variations. The skill leaves production code untouched.

Try this prompt in Codex.

```text
$propose-design Explore three layouts for the checkout page. Keep the order summary visible on mobile.
```

## Link a local checkout

Run these commands from the repository root on macOS or Linux. The link lets Codex use your local edits.

```sh
mkdir -p "$HOME/.agents/skills"
ln -s "$PWD/skills/propose-design" "$HOME/.agents/skills/"
```

## Test propose-design

Run `node tests/smoke.mjs` with Node.js and npm. The test creates a temporary prototype, runs the template tests, builds the examples and checks the local preview over HTTP.

## Add a skill

Create `skills/<name>/SKILL.md` and link it under [Skills](#skills). Keep any references, scripts and assets in the same skill directory.
