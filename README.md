<img width="1536" height="512" alt="banner-1" src="https://github.com/user-attachments/assets/cb4d8dd9-8d0d-421f-af88-5e361203690c" />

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

