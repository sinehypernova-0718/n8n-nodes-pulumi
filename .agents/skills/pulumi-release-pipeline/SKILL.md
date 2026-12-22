---
name: pulumi-release-pipeline
description: 'Use when preparing, auditing readiness for, or cutting a release of n8n-nodes-pulumi — verifying that package.json, the node codex file (nodeVersion and codexVersion), the changelog, the README version history and the GitHub Actions publish path are correct, then stopping for explicit approval before running release-it and creating the GitHub release. Also use it when the user says "release it", "cut a release", "bump the version", "prepare a release", or asks whether this package is ready to publish, even if they do not name the release pipeline explicitly.'
---

# Pulumi Release Pipeline

Cutting a release of `@sinehypernova-0718/n8n-nodes-pulumi`. The order is fixed:
**audit (read-only) → report → explicit approval → release → verify**. A release commits,
tags, pushes, triggers an npm publish with provenance, and writes a GitHub Release. A
published npm version can never be reused, so a wrong publish is permanent.

## Iron rules

1. The audit is **read-only**: no edits, no commit, no tag, no push, no `npm publish`, no
   `release-it`. Fixes found during the audit are reported, not applied, unless the user
   asks for them separately. Dependency commands count as edits: `pnpm install
--lockfile-only` and `pnpm add` rewrite `pnpm-lock.yaml` and dirty a tree that was
   clean. `node_modules` is already installed; the audit does not need it refreshed.
2. **Never release without explicit approval in the current conversation.** "Release it"
   said before the audit report is not approval for the version the audit revealed — the
   report changes what is being released. Silence, a pending tool call, or your own summary
   is not approval.
3. The version being released must be **stated in the approval request** (for example
   `0.1.1`) along with every commit it will contain.
4. The codex `nodeVersion` is derived from the node's own `version`, **never** from
   `package.json`. The n8n review rejects a mismatch.
5. **Do not edit `CHANGELOG.md` while preparing a release.** The `after:bump` hook runs
   `npx auto-changelog -p` after release-it updates `package.json` to the release version.
   An upcoming version block may be absent during the readiness audit; report it as
   generated during release. Never hand-write the block or run the generator before the
   version bump.
6. This package has **no tags yet** (as of the baseline): the first release has no previous
   tag, so the "commits to release" range is the whole default branch, and the changelog
   compare-link check is not applicable. Re-derive from the tree on every audit; never
   assume a prior tag exists.

| Excuse                                                            | Reality                                                                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| "The user already said release it"                                | They approved a state, not the state the audit found. Ask again with the version.                                  |
| "Checks pass, so it's ready"                                      | `lint`, `typecheck` and `build` say nothing about the codex, the changelog or the publish guards.                  |
| "The registry still shows the old version, so the publish failed" | Registry propagation lags minutes. The workflow step conclusion is the source of truth.                            |
| "`codexVersion` should follow the package version"                | It is the codex **file format** version and stays `"1.0"`.                                                         |
| "No GitHub Release means nothing was published"                   | npm publishing triggers on the **tag push**, not on a GitHub Release.                                              |
| "The verification skill says CI uses npm/lint+build"              | Its baseline is stale on CI. The tree's `ci.yml` uses **pnpm** and runs lint, typecheck and build. Trust the tree. |

## Phase 1 — readiness audit

Run every check in `references/readiness-checks.md`. For each, record the command, the
expected value and the observed value. Anything that does not match is a blocker; never
round a mismatch into "probably fine".

The checks that actually fail in practice, in order of how often they are missed:

- **Codex version** — `nodeVersion` must equal the node's `version` (highest, or
  `defaultVersion` when set), rendered as a decimal string. `Pulumi.node.ts` declares
  `version: 1` (no `defaultVersion`), so `Pulumi.node.json` must carry `"1.0"`.
  `codexVersion` stays `"1.0"`. The filename must match the node base filename.
- **What ships, not what exists** — verification runs against `dist/`, because `files` is
  `["dist"]`. Rebuild first, then read `dist/nodes/Pulumi/Pulumi.node.json`.
- **Changelog completeness** — if the upcoming version block already exists, verify that
  every commit in the release range appears with its hash link. Otherwise, report the
  block as generated by `after:bump`; do not edit `CHANGELOG.md` or run its generator.
  With no prior tag, the range is the whole default branch and the block may already
  exist (as `0.1.0` does) or be pending.
- **README version history** — the version being released needs a `### v<version>` entry.
- **Hook keys** — release-it resolves hooks as `hooks[name.join(':')]`, so only
  `before:init`, `after:bump`, `after:release` fire. `afterBump` is silently ignored.
- **auto-changelog resolution** — `auto-changelog` is **not** a devDependency here: the
  `.release-it.json` hooks call `npx auto-changelog`, which downloads on demand and can
  prompt in a non-interactive shell. Pin it (`pnpm add -D auto-changelog`) before the
  release, or confirm the npx call works non-interactively.
- **Publish auth** — unlike tokenless OIDC publishing, `publish.yml` publishes with
  `NPM_TOKEN` via `NODE_AUTH_TOKEN` and a `registry-url`; the `NPM_TOKEN` secret must be
  configured, and the workflow verifies it and fails closed.

## Phase 2 — approval gate

Print the audit as a table (check · expected · observed · verdict), list the blockers and
the version about to be released, and then stop. The approval request names the version and
the outward-facing actions it authorises: commit, tag, push, npm publish via CI, and GitHub
Release creation.

## Phase 3 — release execution

Only after explicit approval:

```bash
# 1. Commit any remaining work (release-it requires a clean tree).
node -p "require('./package.json').version"   # confirm the starting version
git status --short                            # must be empty before this point

# 2. Release. release-it needs GITHUB_TOKEN for the GitHub Release step; this shell has gh.
GH_TOKEN="$(gh auth token)" pnpm exec release-it --ci --increment=<patch|minor|major>
```

`release-it` bumps `package.json`, runs `before:init` (lint + build), runs `after:bump`
(`npx auto-changelog -p`), commits the bump and the regenerated changelog as
`Release <version>`, tags `v<version>` and pushes. The tag push is what triggers
`publish.yml`.

Notes:

- `release-it` only reads `GITHUB_TOKEN`, not `GH_TOKEN`. Without it the GitHub Release step
  warns and falls back to a browser link while the commit, tag, push and npm publish all
  still happen. Complete the release with `gh release create` in Phase 4.
- `npm.publish` is `false` in `.release-it.json` on purpose: the local run never publishes
  directly; CI publishes with provenance.
- `npx auto-changelog` in a non-interactive shell may prompt to install. If it fails, the
  approved fix is to add `auto-changelog` as a devDependency first (a separate, explicit
  approval).

## Phase 4 — verification and the GitHub Release

```bash
git log --oneline -1                       # "Release <version>"
git tag --points-at HEAD                   # v<version>
git ls-remote --tags origin v<version>     # tag is on the remote
gh run list --limit 2                      # CI + Publish concluded "success"
npm view @sinehypernova-0718/n8n-nodes-pulumi version   # may lag; the Publish step is authoritative
```

Then, if no GitHub Release exists:

```bash
gh release view v<version> || \
gh release create v<version> --title "Release <version>" --notes-file <notes.md>
```

The notes are produced by the `git.changelog` command in `.release-it.json` (`npx
auto-changelog --stdout --unreleased --commit-limit false -u --hide-credit`), which renders
the release commits as an auto-changelog markdown section. Confirm with `gh release view`.

Report: the version published, the commit and tag, the CI and Publish conclusions, the npm
version once visible, and the GitHub Release URL.

## Known post-release state

The changelog block generated at release time omits its own `Release <version>` commit,
because the tag and that commit are created moments after `after:bump`. It appears at the
next regeneration. The block does carry the release date (auto-changelog format, as the
existing `## [0.1.0] - 2026-12-18` shows). This is expected; do not hand-edit the block.

## Reference files

| File                                                                 | Read it for                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`references/readiness-checks.md`](references/readiness-checks.md)   | The full check matrix A–F, with commands, expected and report shape.           |
| [`references/codebase-baseline.md`](references/codebase-baseline.md) | Where everything lives: package, tooling, codex file, workflows, tag history.  |
| [`references/release-execution.md`](references/release-execution.md) | The ordered runbook: audit → approval → release → verify, with exact commands. |
| [`references/defect-patterns.md`](references/defect-patterns.md)     | Release failure classes (R1–R11) with verified repo instances.                 |
| [`references/mcp-methodology.md`](references/mcp-methodology.md)     | Connector-by-connector usage for release work, discovery, fallbacks.           |

Related skills: `pulumi-resource-implementation` (builds the code this skill ships),
`pulumi-resource-verification` (proves it correct before it ships).
