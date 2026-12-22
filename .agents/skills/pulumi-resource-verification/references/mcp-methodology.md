# MCP and Connector Methodology

How to use the available connectors for research and code navigation without
over-trusting any single source.

Tool availability is **session-dependent**. Discover what is mounted before relying on
a namespace, and fall back to native tools when a namespace is absent. Never report a
connector call you did not make.

This repository's `AGENTS.md` and `.agents/*.md` are the routing authority (which
server owns which job). This file is the verification-specific recipe layer on top of
them.

## Discovery

In Code Mode, query the global `search()` function before using an unfamiliar namespace,
with a capped `limit`, and shape the result to the minimum fields you need:

```js
search({ namespace: 'serena' });
search({ namespace: 'github' });
search({ namespace: 'exa' });
search({ namespace: 'context7' });
search({ namespace: 'fff' });
search({ namespace: 'sequential-thinking' });
```

Call only tool paths that `search()` returned **in this session**; inventories change
between sessions. An empty namespace in one session does not prove the server is
universally unavailable — it means this session cannot use it; use the native fallback
(`rg`, `fd`, shell `git`, direct reads) and record which path you used. Reuse discovery
results for the rest of the session; never re-enumerate a namespace already listed.

If Serena's semantic access is unavailable in a session, verify with a symbol you know
exists (e.g. `pulumiApiRequest`) before trusting empty results, and fall back to `fff` +
direct reads. Say so in the report when it happens.

## Sequential thinking (structure the audit)

Use the sequential-thinking tool as the audit's spine, not as evidence:

1. **Decompose** — one thought per phase: inventory → contract research → twelve-layer
   trace → gates → report. State the estimated thought count up front.
2. **Revise explicitly** — when evidence contradicts an assumption (e.g. a README count
   disagrees with the tree), record a revision thought rather than silently editing
   course.
3. **Branch sparingly** — only for genuinely competing hypotheses (e.g. "the reference
   is right, the node over-sends" vs "the reference is incomplete"); resolve branches
   with sources, not preferences.
4. **Close** — the final thought states the design of the report: findings, tiers run,
   and what remains unverified.

Thinking never upgrades a claim's label. Only read sources do that.

## Pulumi contract research

### Official reference (primary)

The Pulumi Cloud service is **closed-source**, so there is no upstream repository or
`openapi.yaml` to fetch at a pinned tag (unlike the Coolify node's upstream). The
authoritative contract is the published reference. Fetch at a **pinned URL with the
date checked** — never "the docs" without recording the URL/date. Record:

- the URL and the date checked;
- method, path (relative, `/api/` prefix), path/query/body parameters;
- required vs optional, enums, defaults, constraints;
- response shape and status codes, including `204`;
- auth/scope requirements (access token vs OAuth2 token exchange);
- version-specific notes (report which reference the node targets).

Key URLs (from the code/README):

- Cloud REST API reference: `https://www.pulumi.com/docs/reference/cloud-rest-api/`
- OAuth token exchange: `https://www.pulumi.com/docs/reference/cloud-rest-api/oauth-token-exchange/`
- Access tokens: `https://www.pulumi.com/docs/administration/concepts/access-tokens/`

When the reference and the node disagree, record both and mark **UNRESOLVED** — do not
silently prefer the code (or the docs). The reference wins for "what is published".

### Exa

Use for discovery and "what changed" questions:

- web search — find the endpoint page, changelog, or release note.
- web fetch — read a known page as prose.

Exa is good for broad coverage; it is not a substitute for the pinned official
reference.

### Firecrawl

Use for structured extraction from `pulumi.com`:

- scrape one page; map the docs tree; search within the site.

Firecrawl is the most context-expensive server here — reach for it when structure
matters, not for cheap lookups. If it is unavailable, use `webfetch` on the exact URL.

### Published docs

Good for auth, token exchange, rate limits and error shapes; weakest for exact field
sets. Never let a third-party page override the official reference without marking the
conflict.

## Repository navigation

### Serena

Preferred for symbol-level work when the project is active (`n8n-nodes-pulumi`):

- symbol overviews before reading a file;
- definition lookup (`include_body: false`, `depth: 0` first);
- referencing symbols before judging a shared symbol (e.g. `pulumiApiRequest`,
  `readStackBasePath`, `singleResponseItems`);
- diagnostics for touched files;
- pattern search for strings/config;
- memories — orientation only; verify every fact against the tree (see D2).

In the `ide` context some filesystem tools are removed; use native reads and shell for
those. If semantic queries return nothing for a symbol you know exists, the project is
not active — say so; do not conclude the symbol is missing.

### fff

Fast indexed search over the git-tracked checkout:

- `grep` — content with context;
- `find_files` — paths;
- `multi_grep` — one OR search over several identifiers.

fff results are **pointers, not proof**: on a no-exact-hit query it auto-broadens and
fuzzy-matches, so a returned line can be an approximation. Read the file before
asserting a symbol, type, field or line number, and never treat an "approximate" hit
as evidence.

### Native fallbacks

`rg` for content, `fd` for filenames, shell `git` for status/diff/log (local VCS is
`git`'s job; the `git` MCP namespace may be empty in a given session — fall back and
say so). On Windows use PowerShell syntax, quote paths with spaces, and avoid recursive
`Get-ChildItem` over `node_modules`.

## Hosted repository context

### GitHub MCP

Use for **this repo only** (`sinehypernova-0718/n8n-nodes-pulumi`): issues, PRs,
actions, releases, and the workflow files under `.github/workflows/`. There is no
public upstream Pulumi source repo to research — do not search for one. Authentication
is not authorisation: confirm scope before any mutating call. Never use it for local
history (shell `git` owns that).

## n8n API questions

### Context7

Version-accurate `n8n-workflow` documentation: `IExecuteFunctions` helpers,
`INodeProperties` field types, `returnJsonArray`, `constructExecutionMetaData`,
`httpRequestWithAuthentication`, error classes (`NodeApiError`, `NodeOperationError`).
If Context7 is unavailable, read the installed types under `node_modules/n8n-workflow`
directly.

## Browser verification (rare, deliberate)

### Playwright

Only for real-browser checks: the n8n editor rendering a resource, collection
behaviour in the UI, or a Pulumi Cloud page. This repo's checks are unit/build-level;
do not reach for Playwright to answer a contract question a reference page answers
better. Any live-instance use is Tier 3 (explicit authorization, exact mutation list,
cleanup) — see the tiers in `SKILL.md`.

## Context reduction

### context-mode (optional)

Use only when the payload is bulky **and** you need an aggregate or repeated queries
(large grep/log output, a reference page you will query many times). Summaries are
maps, never evidence: read the exact code before implementing or asserting against it.
For a file you are about to edit, or a single symbol, inline reads are cheaper.

## Cross-checking

- Use one server for the job; add a second only when it adds information.
- Cross-check a critical claim with at least two independent sources.
- Do not ask another agent "is it correct?" instead of reading the code and the
  contract yourself.
- Web snippets, AI output and docs are never authoritative.
- Record which connector produced each fact, especially when the answer is
  **UNRESOLVED**.

## Order of authority

```text
Official Pulumi Cloud REST API reference (URL + date checked)
  > Published Pulumi docs (token exchange, access tokens)
  > Working tree (descriptions, builders, registries, dispatch, transport, errors)
  > Repository docs (README, CHANGELOG, Pulumi.node.json)
  > Search snippets / third-party examples / assumptions
```

A lower source never overrides a higher one. A disagreement is a finding.

## Practical recipes

### "Is this endpoint path correct?"

1. Fetch the pinned reference page for the operation.
2. Read the builder.
3. Compare method, relative path (`/api/` prefix), params, body, response.
4. If they differ, record expected vs observed. Grep the builder for `https?://`, a
   missing `/api/` prefix, or unencoded interpolation (D4/D5).

### "Does this field reach the request?"

1. Find the description field by `name`.
2. Find the builder's `getNodeParameter` / `read*` helper read with the same string.
3. Confirm `displayOptions.show.operation` includes the operation that reads it, and
   the send/omit rule matches the contract (empty, boolean, JSON-shape — see
   [`verification-matrix.md`](verification-matrix.md)).

### "Is the pagination correct?"

1. Confirm from the pinned reference whether the endpoint paginates (today only
   `user:listStacks` and `organization:listMembers` do).
2. Read `LIST_OPERATIONS` + `fetchPaginatedList` in `Pulumi.node.ts`: bounds, sequential
   loop, token dedupe, exact limit.
3. Read the builder's page/filter handling and the description's `returnAll`/`limit`.
4. For single-response operations, confirm no pagination fields were invented (D3).

### "Is the authentication right?"

1. Read the `authentication` selector and both credentials.
2. Access-token mode: confirm the token stays in the credential and the transport
   never reads/logs it.
3. OAuth2 mode: read `exchangeAccessToken` in `shared/apiRequest.ts` against the
   official token-exchange page — URL, body, requestedType/scope validation.
4. Confirm the subject token is never logged, echoed into errors or output (D8/D10).

### "Is this error handling safe?"

1. Find the catch path in `execute()` (`asNodeError`) and inside the transport.
2. Confirm only `NodeApiError` / `NodeOperationError` (with `{ itemIndex }`) surface.
3. Confirm permanent failures keep Pulumi's status/body and that `sanitizeMessage`
   still strips credential-looking strings.
4. Confirm `continueOnFailOutput` keeps the API body next to `{ error: ... }` (D7).

### "Were the selectors, registry and dispatch reconciled?"

1. Count `action:` entries in `<Resource>Description.ts`.
2. Count keys in `<resource>RequestBuilders` (`requests/<resource>/index.ts`).
3. Confirm the resource in `resourceRequestBuilders`, `resourceLabels` and
   `nodeProperties` (`Pulumi.node.ts`).
4. Report all three numbers, or name the exact missing/extra item (D1).

## What not to do

- Do not assume Serena, Firecrawl, Playwright or the `git` namespace is mounted —
  discover first, fall back, and record the path used.
- Do not use a web snippet as the sole proof of an API contract.
- Do not run mutating GitHub or git operations during a read-only audit.
- Do not contact a live Pulumi Cloud instance (Tier 3) without explicit authorization
  and a written mutation/cleanup list — destructive operations need the most care.
- Do not silently prefer the code (or the docs) when sources disagree; report
  **UNRESOLVED**.
- Do not claim a build/lint/typecheck/test ran if the command was not executed — and
  there is no `test` script to run (D9).

## Related references

- Evidence labels: [`evidence-and-reporting.md`](evidence-and-reporting.md)
- Layers and checklist: [`verification-matrix.md`](verification-matrix.md)
- Defect classes: [`defect-patterns.md`](defect-patterns.md)
