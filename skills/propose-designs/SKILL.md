---
name: propose-designs
description: Propose and compare interactive design alternatives, then refine selected designs. Called manually by the user.
---

# Propose designs

Keep production read-only. Work only inside the chosen prototype. Never edit the installed template or use test fixtures as design references. Use this workflow independently of other design skills.

Neither the coordinator nor any subagent may use browser tools or browser automation. Pass this restriction to every agent. Use source inspection, tests, builds and HTTP checks.

## Agree on the brief

Read the relevant frontend first. Trace the route, components, terminology, user tasks, assets and styling conventions. Look for an existing exploration and read its `BRIEF.md` before asking questions. Carry forward applicable preferences unless the current request overrides them. Treat explicit delegation as an answer.

Ask only unanswered questions together. Ask explicitly about design direction and fresh subagents, including their count, when unspecified. Wait for any requested answers before generating.

Use this format for each question. Number questions sequentially and separate them with `---`. A question may have a suggested way to ask the MCQ, you need to adapt that information to the context of the user's request.

```
❓ **Q1** - **<question title>**: <brief question with lettered choices>

A. <first choice>
B. <second choice>
...

➡️ <your recommended answer>
```

1. Which feature or route should we explore, if unclear?

2. What directory do you want your design proposals to be stored? (Always propose using absolute path, A: `<project>/beta/<feature-slug>`/or previously directory where the user did design proposals in, B: other)

3. What design directions or references should guide this round? Accept a general brief, per-design directions, or both. Offer concrete ideas based on the product. Let the user explicitly delegate choices.

4. Should you use the exact coding stack used to create the proposals as the actual project?

4. What must stay unchanged or be included? Offer to infer essential tasks.

5. Use fresh subagents for each iteration? Default yes. If yes, how many per iteration? Default one. Ask both in the same prompt.

Default to five designs per new round. Infer the framework and tools unless specified. Honor per-design overrides.

## Prepare the exploration

For a new project run `node "<skill-directory>/scripts/init.mts" "<absolute-destination>"` using the directory containing this file. Run `npm ci` there. If the target is nonempty and unrelated, offer a new sibling path. Never overwrite it.

For an existing project read its iterations and .iterate/favorites.json if present. Never reinitialize. Keep all existing designs, IDs and shared resources intact. Append the next round using the highest existing round plus one. Allocate sequential IDs above the highest existing directory number. Review every previous proposal before adding distinct directions.

For variations use explicitly named parents, otherwise use marked IDs from .iterate/favorites.json. If none exist ask for selections. Create three variations per parent unless directed otherwise. Preserve each parent's identity and label its variations with the parent ID.

Read [the entry contract](references/iteration.md). Keep the approved brief and per-round decisions in BRIEF.md in the prototype. Prepare realistic shared mock data, types and local assets in shared/. Version changed fixtures when older designs rely on them.

## Build

Assign distinct navigation, information hierarchy, layout, typography and interaction ideas consistent with the brief. Color changes alone are insufficient. Keep content and tasks comparable. Preserve requested sections faithfully. Use responsive layouts, accessible controls and working local state for primary flows. No live backend.

Coordinate dependencies, shared files and configuration yourself. Give each fresh agent the brief, its direction, the entry contract and its assigned directory only. Run independent work concurrently within available limits, in batches as needed. With multiple agents per design, assign one integration owner and separate file ownership for each contributor. If disabled or unavailable, implement directly and disclose any fallback. Never share sample designs with agents.

Run `npm test` and `npm run build` in the prototype. Fix failures, then start `npm run dev` locally or reuse its running server. Run `npm run verify -- <base-url>` with the actual local URL. For older prototypes without this script, fetch the shell and each `/iterations/NNN/index.html` over HTTP and check the returned HTML against each entry's module or content. An HTTP 200 serving the shell in place of a design fails verification.

Report the absolute directory, local URL, restart command, one sentence per design and simulated interactions. Stop for feedback.
