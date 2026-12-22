# MCP and Connector Methodology

How to use the available connectors for release work without over-trusting any single
source. `AGENTS.md` §3 is the routing authority; this file is the release-specific recipe
layer.

Tool availability is **session-dependent**. Discover what is mounted before relying on a
namespace, and fall back to native tools when a namespace is absent. Never report a
connector call you did not make.

## Discovery

In Code Mode, query the global `search()` function before using an unfamiliar namespace,
with a capped `limit`, and shape the result to the minimum fields you need:

```js
search({ namespace: 'serena' });
search({ namespace: 'git' });
search({ namespace: 'github' });
search({ namespace: 'exa' });
search({ namespace: 'context7' });
search({ namespace: 'fff' });
search({ namespace: 'sequential-thinking' });
```

Call only tool paths that `search()` returned **in this session**. An empty namespace in
one session does not prove the server is universally unavailable — use the native
fallback (`rg`, `fd`, shell `git`, direct reads) and record which path you used. Reuse
discovery results for the rest of the session; never re-enumerate a namespace already
listed.

## Sequential thinking (structure the release)

Use the sequential-thinking tool as the release's spine, not as evidence:

1. **Decompose** — one thought per phase: audit → report → approval → release → verify.
   State the estimated thought count up front.
2. **Revise explicitly** — when a check contradicts an assumption (e.g. `nodeVersion`
   differs from the node version), record a revision thought rather than silently
   editing course.
3. **Branch sparingly** — only for genuinely competing interpretations (e.g. "registry
   lag" vs "publish failed"); resolve branches with the workflow conclusion, not
   preference.
4. **Close** — the final thought states the design of the report: version, blockers,
   approval status, verification.

Thinking never upgrades a claim's status. Only read sources and run checks do that.

## Local version control — `git` / shell

The `git` MCP (or shell `git`) owns local VCS: `status`, `diff`, `log`, `show`, `branch`,
`tag`, `ls-remote`. Use it for:

- `git status --short` — the clean-tree check (Phase 3 requires it empty).
- `git describe --tags --abbrev=0` — the previous tag; **fails while no tags exist** —
  that is the first-release signal, not an error to paper over.
- `git log --oneline <tag>..HEAD` — the commits to release; with no tag, `git log` of the
  whole branch.
- `git rev-list --left-right --count origin/master...HEAD` — the sync check (must be
  `0 0`).
- `git tag --points-at HEAD` / `git ls-remote --tags origin v<version>` — post-release
  tag verification.

Never use GitHub MCP for local history — shell `git` owns that.

## Hosted repository — GitHub MCP

Use for hosted-repo work on `sinehypernova-0718/n8n-nodes-pulumi`:

- issues, PRs, reviews — to know what a release will contain;
- releases — to verify a GitHub Release exists (`gh release view` is a shell
  alternative);
- actions — to read the CI and Publish workflow conclusions (`gh run list` via shell is
  the direct route);
- secrets (when the session can view them) — to confirm `NPM_TOKEN` is configured; the
  workflow's `Verify NPM_TOKEN` step also fails closed on its own.

Authentication is not authorisation: before any mutating call (creating a release,
commenting), confirm the action is inside the approved scope. A release is an
outward-facing action that requires the Phase 2 approval.

## n8n publishing requirements — Context7 / Exa / Firecrawl

The release's external requirements come from n8n's own docs (community nodes
submission: standards, publishing to npm, node codex files). Use:

- **Context7** — `n8n-workflow` API questions (usually not needed for a release; the
  requirements are about packaging, not the runtime API).
- **Exa** — "what changed" questions about n8n publishing rules (e.g. the May 2026
  provenance requirement), finding the relevant docs page.
- **Firecrawl** — structured extraction from `docs.n8n.io` when a page must be read in
  full (publishing requirements, codex file format). Cheaper lookups use `webfetch`.

Never let a web snippet override the verified facts in this repo (the codex file, the
workflow guards, the installed node-cli version).

## Context reduction — context-mode (optional)

Use only when the payload is bulky **and** you need an aggregate or repeated queries
(e.g. a long changelog you will query many times, a wide build log). Summaries are maps,
never evidence: read the exact code or output before asserting against it.

## Cross-checking

- Use one server for the job; add a second only when it adds information.
- Cross-check a critical claim (version, tag, workflow conclusion) with at least two
  independent sources: `git` + `gh`/GitHub, `package.json` + the rebuilt `dist/`.
- Do not ask another agent "is it ready?" instead of running the checks yourself.
- Record which connector produced each fact, especially when the answer is
  **UNVERIFIED**.

## Order of authority

```text
The working tree + verified output (package.json, codex file, workflows, rebuilt dist)
  > n8n official publishing docs (provenance, codex format, community-node standards)
  > Published docs / release notes
  > Search snippets / third-party examples / assumptions
```

A lower source never overrides a higher one. A disagreement is a finding. The tree beats
stale facts in other skills and docs (see R11).

## Practical recipes

### "Is the tree ready to release?"

1. `git status --short` — empty.
2. `git rev-parse --abbrev-ref HEAD` — `master`; `git rev-list --left-right --count
origin/master...HEAD` — `0 0`.
3. Run the full [`readiness-checks.md`](readiness-checks.md) matrix, including a rebuild
   so the `dist/` copy is what will ship.

### "What will this release contain?"

1. `git describe --tags --abbrev=0` — the previous tag, or the first-release signal.
2. `git log --oneline <tag>..HEAD` (whole branch if no tag) — the commits.
3. Cross-check each commit appears in the changelog block (or is pending `after:bump`).

### "Was the publish successful?"

1. `gh run list --limit 2` — read the Publish workflow conclusion.
2. `git ls-remote --tags origin v<version>` — the tag is on the remote.
3. `npm view @sinehypernova-0718/n8n-nodes-pulumi version` — may lag; the Publish step
   conclusion is authoritative.

### "Is NPM_TOKEN configured?"

1. The workflow's `Verify NPM_TOKEN` step fails closed before any publish attempt.
2. `gh secret list` (if the session can view secrets) confirms it without printing the
   value.

## What not to do

- Do not assume Serena, GitHub, Firecrawl or the `git` namespace is mounted — discover
  first, fall back, and record the path used.
- Do not run a mutating GitHub call (release creation, comments) before the Phase 2
  approval.
- Do not treat `npm view` lag as publish failure (R5).
- Do not create tags by hand outside release-it (R6).
- Do not claim a check ran if the command was not executed — and a group you skipped is
  **not run**, never "passed".
- Do not let `npx auto-changelog` prompt hang the release; verify resolution first (R10).

## Related references

- Worksheet: [`readiness-checks.md`](readiness-checks.md)
- Runbook: [`release-execution.md`](release-execution.md)
- Baseline: [`codebase-baseline.md`](codebase-baseline.md)
- Failure classes: [`defect-patterns.md`](defect-patterns.md)
