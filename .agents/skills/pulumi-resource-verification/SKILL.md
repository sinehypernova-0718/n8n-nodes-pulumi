---
name: pulumi-resource-verification
description: "Use when verifying, auditing, reviewing, QA-ing or sanity-checking a Pulumi resource or operation in n8n-nodes-pulumi against the working tree and the official Pulumi Cloud REST API contract — for example 'is this operation right?', comparing descriptions, builders, registries and dispatch, or checking pagination, error handling, OAuth2 token exchange, field contracts or the 204-output contract before a release. Read-only: produces an evidence-labelled defect report and never edits code."
---

# Pulumi Resource Verification

Audit playbook for `@sinehypernova-0718/n8n-nodes-pulumi` — the read-only counterpart
of `pulumi-resource-implementation` (where one exists): that skill builds a resource;
this one proves whether an existing one is correct end to end, and reports what it
found.

A verification task is **read-only**: never edit code/docs/memories/config, and never
commit/push/publish/release without explicit authorization. Describe fixes under
"Correction"; do not apply them. `AGENTS.md` and `.agents/*.md` remain the binding
rulebook (approval gates, conventions, security); this skill supplements them for
verification only.

## Evidence labels

Use exactly one label on every claim:

- **VERIFIED** — read in the working tree (path + symbol) or the fetched authoritative
  source/spec. State which.
- **INFERRED** — deduced from VERIFIED facts. State the deduction.
- **UNRESOLVED** — sources conflict or unconfirmable. Report both sides; never pick
  silently.
- **UNVERIFIED** — assumed or not checked. Say so.

A memory, README table or changelog is never evidence: code and the official contract
win, and their disagreement with a doc is itself a finding.

## Verification standards (binding)

1. A green `pnpm run lint` / `pnpm run build` proves types and style, **never** API
   correctness. `pnpm run typecheck` proves types only.
2. Following a convention proves consistency, **not** correctness — a
   wrong-but-consistent builder passes every convention check.
3. Check the official Pulumi Cloud REST API contract independently of the code. Never
   derive an endpoint, field or default from the node's own builder.
4. Verify **every operation individually**; two operations of one resource rarely share
   a contract.
5. Never invent an endpoint, parameter, header, accepted value, type, default,
   response shape, status code or permission model.
6. Never claim a command ran unless it actually ran. Report the rest as **not run**.
7. Separate **confirmed defect**, **potential defect**, **unverified behaviour** and
   **accepted limitation**.
8. Prefer evidence: path, symbol, line, source.
9. State the Pulumi API reference (URL + date checked) and repo state (branch + commit)
   audited.
10. No test suite exists. "Add coverage" means: say the layer is absent, exercise the
    behaviour by reading type-checked code against the contract, flag the gap. Never
    invent a framework or a `test` script.

## Repository baseline (working tree is the truth)

The node currently exposes **five resources** and **21 operations**:

| resource value | label        | description file                          | registry symbol               | operations |
| -------------- | ------------ | ----------------------------------------- | ----------------------------- | ---------: |
| `organization` | Organization | `descriptions/OrganizationDescription.ts` | `organizationRequestBuilders` |          3 |
| `user`         | User         | `descriptions/UserDescription.ts`         | `userRequestBuilders`         |          2 |
| `stack`        | Stack        | `descriptions/StackDescription.ts`        | `stackRequestBuilders`        |          9 |
| `stackTag`     | Stack Tag    | `descriptions/StackTagDescription.ts`     | `stackTagRequestBuilders`     |          4 |
| `stackConfig`  | Stack Config | `descriptions/StackConfigDescription.ts`  | `stackConfigRequestBuilders`  |          3 |

Reconcile by hand on every audit: `action:` entries in a description file must equal
keys in its `<resource>RequestBuilders` registry, and the resource must appear in
`resourceRequestBuilders`, `resourceLabels` and `nodeProperties`. No test enforces
this; one drift is a finding. Never trust counts in docs/README/CHANGELOG — re-derive
them from the tree.

Layered map (details in [`references/codebase-baseline.md`](references/codebase-baseline.md)):

- `Pulumi.node.ts` — `execute()` resolves `resourceRequestBuilders[resource][operation]`,
  checks `LIST_OPERATIONS` and either calls `fetchPaginatedList` or sends the
  `PulumiRequest` through `pulumiApiRequest`; `singleResponseItems` turns `204`
  responses into `{ success: true }`. `asNodeError` / `continueOnFailOutput` own the
  error surface.
- `descriptions/<Resource>Description.ts` — one file per resource (flat, no sibling
  field modules); the `resource` selector lives in `Pulumi.node.ts`.
- `requests/<resource>/` — one builder per operation, `<resource>RequestBuilders`
  registry in `index.ts`; `requests/index.ts` is the barrel; `requests/types.ts`
  defines `PulumiRequest { method, path, qs?, body? }` with paths relative to the
  credential base URL, starting with `/api/`.
- `shared/` — `apiRequest.ts` (`pulumiApiRequest`, the single transport; owns access-
  token and OAuth2 token-exchange auth; `204` → `undefined`; error mapping),
  `parameterParsing.ts` (`readRequiredString`, `readOptionalString`, `readBoolean`,
  `readPositiveInteger`, `parseJsonParameter`, `readJsonParameter`, `readTagEntries`,
  `readOrganizationBasePath`, `readStackBasePath` — every user value goes through
  `encodeURIComponent`).
- `errors/mapApiError.ts` — `mapPulumiApiError` / `mapPulumiHttpError` preserve
  status/message/body and sanitize credential-looking strings.
- `credentials/` — `PulumiApi.credentials.ts` (`pulumiApi`, access token + base URL,
  `test: GET /api/user`), `PulumiOAuth2Api.credentials.ts` (`pulumiOAuth2Api`,
  OIDC token exchange inputs).
- `constants.ts` — `PULUMI_CREDENTIAL_TYPE`, `PULUMI_OAUTH2_CREDENTIAL_TYPE`,
  `DEFAULT_PULUMI_API_URL`, `REQUEST_TIMEOUT_MS`, `DEFAULT_LIST_LIMIT`,
  `MAX_PAGINATION_PAGES`.
- `package.json` — **no `test` script**; a `typecheck` script exists
  (`tsc --noEmit`) but **CI does not run it**; CI uses **npm** and pushes to
  **`main`** while the repo is pnpm-managed and the default branch is **`master`**
  (see D9). Verify gates from `package.json` and the workflow files on every audit.

## Source-of-truth hierarchy

Highest first; a lower source never overrides a higher one. Unlike Coolify, the Pulumi
Cloud service is closed-source, so there is **no upstream `openapi.yaml` or controller
source to fetch at a pinned tag** — the published reference is the contract.

1. **Official Pulumi Cloud REST API reference** — `pulumi.com/docs/reference/cloud-rest-api/`
   (per-endpoint pages). The published contract for method, path, params, body,
   response, errors. Pin by URL + date.
2. **Official Pulumi OAuth token exchange page** —
   `pulumi.com/docs/reference/cloud-rest-api/oauth-token-exchange/` (RFC 8693 exchange
   used by the experimental OAuth2 credential) and the access-tokens page.
3. **The working tree** — descriptions, builders, registries, dispatch, transport,
   errors, credentials.
4. **Repository docs** (`README.md`, `CHANGELOG.md`, `Pulumi.node.json`) — orientation
   only; may lag (and the CI/branch drift in D9 shows they do).
5. **Search snippets, third-party examples, AI output, assumptions** — never
   authoritative.

Docs vs implementation is a first-class finding: record both sides as **UNRESOLVED**
rather than picking one, and when the node sends a field the docs don't publish, say
whether the node over-sends or the docs are incomplete — when provable. Always pin the
source: "checked against the Pulumi Cloud REST API reference on 2026-12-19
(`/api/stacks/{org}/{project}/{stack}`)" is a fact; "the API says" is not.

## Per-operation verification matrix

For every operation, verify each cell against the hierarchy above (full worksheet in
[`references/verification-matrix.md`](references/verification-matrix.md)):

- HTTP method and exact path relative to the credential base URL; path params via
  `encodeURIComponent` (`readOrganizationBasePath` / `readStackBasePath`, tag names
  inline); query/body keys; required headers (`Accept: application/vnd.pulumi+8`,
  `Content-Type: application/json` when a body exists).
- Required vs optional; enums (e.g. member `type`); types; defaults; constraints
  (positive integers, JSON-array-of-strings teams/features, JSON-object
  deployment/state).
- Response shape and status codes (`204 No Content` → `{ success: true }`); auth
  (access token vs OAuth2 exchange); pagination (continuation token); version-specific
  behaviour; side effects and destructiveness (delete/force, `replaceAll` tags).

## Trace every operation through twelve layers

| #   | Layer                        | Inspect                                                                                                                             | Inconsistency signal                                                                                           |
| --- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Resource/operation selectors | `resource` options, `resourceRequestBuilders`/`resourceLabels` (`Pulumi.node.ts`); `operation` options (`<Resource>Description.ts`) | operation shown without a registry key; label not singular/title-cased; `noDataExpression` missing             |
| 2   | Editor fields                | field objects in `<Resource>Description.ts`                                                                                         | field shown but never read, or read but never shown; missing `displayOptions.show` keys                        |
| 3   | Display conditions           | `displayOptions.show`, `returnAll` gating the `limit`, collections (`filters`, `tags`)                                              | field visible for the wrong operation; `limit` shown while `returnAll` is on; collection key mismatch          |
| 4   | Input validation             | `readRequiredString`/`readOptionalString`/`readBoolean`/`readPositiveInteger`/`parseJsonParameter`/`readTagEntries`                 | required id enforced only by the API; empty string sent; wrong shape/type accepted                             |
| 5   | Request builder              | `requests/<resource>/<operation>.ts`                                                                                                | wrong method/path; path without the `/api/` prefix; raw interpolation; invented defaults                       |
| 6   | Field contract / body        | builder reads (`getNodeParameter` + `read*` helpers) vs `PulumiRequest.body`/`qs`                                                   | editor field missing from the request or vice versa; create/update semantics swapped                           |
| 7   | Exports/registration         | `requests/<resource>/index.ts`, `requests/index.ts`, `resourceRequestBuilders`                                                      | registry key ≠ operation value; exported but not registered, or vice versa                                     |
| 8   | Execution dispatch           | `Pulumi.execute()`, `LIST_OPERATIONS`, `fetchPaginatedList`                                                                         | wrong builder mapped; resource missing from a map; list op not paginated or non-list paginated                 |
| 9   | Transport/auth               | `shared/apiRequest.ts`, `credentials/*.credentials.ts`                                                                              | call bypassing `pulumiApiRequest`; builder reading credentials; token logged                                   |
| 10  | Response handling            | `execute()` return path, `singleResponseItems`, `returnJsonArray`, `continueOnFailOutput`                                           | `204` mishandled; array/object mishandled; response reshaped                                                   |
| 11  | Errors/pagination            | `errors/mapApiError.ts`, `asNodeError`, `fetchPaginatedList`                                                                        | raw errors surfaced; status/body lost; unbounded or token-repeating pagination loop                            |
| 12  | Docs/tests/CI                | `README.md`, `CHANGELOG.md`, `Pulumi.node.json`, `.github/workflows/ci.yml` + `publish.yml`                                         | counts/behaviour disagree; claiming nonexistent coverage; gate not run; npm-vs-pnpm / `main`-vs-`master` drift |

## Universal verification checklist

Run every group for every resource; the expanded, checkable version is in
[`references/verification-matrix.md`](references/verification-matrix.md). In short:
contract (method/path/keys/enums/defaults/constraints vs the pinned official
reference); UI ↔ request consistency (every shown field read, every sent element
shown, both `displayOptions` keys, `required` exactly where the API requires); field
semantics (unset optionals omitted — no empty string/list or invented defaults;
booleans sent only when on; JSON params validated for shape and element type); retry
absence (there is **no** retry policy or `retrySafety` in this package — do not look
for one; a retry would be a design change, not a defect); pagination only where the
endpoint paginates (`user:listStacks`, `organization:listMembers`), bounded,
sequential, token-deduped, cap `MAX_PAGINATION_PAGES`; auth (access-token mode keeps
the token in the credential; OAuth2 exchange runs on **every** request including every
page, subject token never logged); n8n (version 1 only, `usableAsTool`, selectors
`noDataExpression: true`); errors (only `NodeApiError` / `NodeOperationError` with
`{ itemIndex }`, `continueOnFail()` honoured, sanitization intact); security (token
never read/logged/echoed/committed); gates (`pnpm run lint`, `pnpm run build`,
`pnpm run typecheck` run — but report that CI itself runs **npm** lint+build on
**`main`**, that the default branch is `master`, and that no `test` script exists);
docs/compatibility (README/CHANGELOG counts and labels match code, no silent renames).

## Connector-assisted methodology (incl. sequential thinking)

Pick one server per job; add a second only when it adds information. Cross-check —
never ask another agent "is it correct?" instead of reading code and contract.
Recipes: [`references/mcp-methodology.md`](references/mcp-methodology.md).

- **Sequential thinking** — structure the audit (inventory → contract → trace → gates →
  report), one thought per phase, explicit revisions when evidence contradicts an
  assumption. Never a substitute for reading sources.
- **Serena** — symbols/references/diagnostics, memories for orientation only. **fff** —
  indexed content/file search; results are pointers, not proof. **GitHub** — this
  repo's issues/PRs only (there is no public upstream Pulumi source repo). **Exa/
  Firecrawl** — docs discovery/extraction from `pulumi.com`. **Context7** —
  `n8n-workflow` API. **Playwright** — only real-browser UI checks. **Context-mode** —
  only bulky-payload aggregation.

Tool availability is session-dependent: discover namespaces with Code Mode `search()`
before relying on them; fall back to native tools (`rg`, `fd`, shell `git`, reads) when
absent, and record which path you used.

## Audit procedure

1. **Identify** the resource; enumerate operations from selector, registry and README;
   reconcile the three counts.
2. **Inspect the tree**: `git status`, `git diff`, recent `git log`, branch + commit.
3. **Establish the baseline** from [`references/codebase-baseline.md`](references/codebase-baseline.md)
   and the actual code — re-derive counts, never copy them from a doc or memory.
4. **Research every operation** against the pinned official reference (URL + date).
5. **Build a contract → code mapping**: one row per operation (method, path, qs, body,
   required, response, auth mode, pagination) → builder file/symbol.
6. **Trace every operation** through the twelve layers.
7. **Compare** with an equivalent resource to separate legitimate differences (e.g.
   `organization:listMembers` pages without `maxResults` while `user:listStacks` pages
   with it) from defects.
8. **Audit UI behaviour**: display options, requiredness, defaults, `returnAll`/`limit`
   gating, collections.
9. **Inspect types, edge cases, errors, pagination, security, OAuth2 exchange**.
10. **Review tests/coverage**: record the absence of a suite; fabricate none.
11. **Run the gates**: `pnpm run lint`, `pnpm run build`, `pnpm run typecheck`; optional
    Prettier check scoped to touched files. Report real output.
12. **Review docs and the final diff** — the audit itself must have changed nothing.
13. **Produce the report** using the template below.

### End-to-end verification tiers

- **Tier 1 — static trace (default):** every operation through all twelve layers against
  the pinned contract. This is what "fully verified" means for a read-only audit.
- **Tier 2 — compiled-output checks:** lint/build/typecheck, plus exercising a compiled
  builder where its behaviour is in doubt and comparing method/path/qs/body to the
  contract. Still no live calls.
- **Tier 3 — live instance (explicit authorization only):** a credentialed Pulumi Cloud
  (or self-hosted) instance, a written list of exact mutations/deletions, and cleanup.
  Never a side effect of an audit. Destructive operations (stack delete with/without
  `force`, stack-tag `replaceAll`/`delete`, stack-config `delete`) are the ones that
  need the most care.

## Defect patterns to look for

Investigation prompts, not conclusions. Full list with repo examples in
[`references/defect-patterns.md`](references/defect-patterns.md):

- **D1 — Selector/registry/dispatch drift.** Option without a registry key, or key
  without an option.
- **D2 — Documentation drift.** README/CHANGELOG describing resources/counts the code
  lacks, or omitting ones it has.
- **D3 — Pagination invented or missing.** `returnAll`/`limit` invented for a
  non-paginated endpoint, or a paginated list left unpaginated.
- **D4 — Path/base-URL leakage or missing `/api/` prefix.** Paths are base-relative and
  start with `/api/`; a full URL or a wrong prefix breaks `buildRequestUrl`.
- **D5 — Unencoded user values in paths.** User input must go through
  `encodeURIComponent` (`readOrganizationBasePath`, `readStackBasePath`, inline tag
  names); raw interpolation allows malformed URLs.
- **D6 — Transport bypass.** Any `httpRequest` outside `shared/apiRequest.ts`, or a
  builder reading credentials.
- **D7 — `204` / response-shape mishandling.** `204` must become `{ success: true }`;
  non-object single responses must be rejected; list responses must be plain objects
  with the `listKey` array.
- **D8 — OAuth2 token-exchange defects.** Exchange per request (including pagination
  pages), requested-type/scope validation, subject token never logged or echoed.
- **D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates.** CI runs
  **npm** lint+build on **`main`**; the repo is pnpm-managed and the default branch is
  **`master`**; `typecheck` exists in `package.json` but CI does not run it; no `test`
  script exists.
- **D10 — Credential/secret leakage.** Token or subject token reaching errors, logs,
  output, or the `continueOnFail` body; sanitization bypassed.
- **D11 — Required-field enforcement drift.** Required fields (org/project/stack/tag
  names, `environment`, `deployment`) enforced locally via `readRequiredString`, not
  left to the API; empty strings never sent.
- **D12 — Cross-field validation omission.** E.g. `listUserStacks`' Tag Value filter
  requires Tag Name; dropping such a check sends a request the API rejects.

## Reporting format

One block per finding:

```text
Severity:      blocker | high | medium | low | info
Category:      confirmed defect | potential defect | unverified behaviour | accepted limitation
Resource/op:   <resource>:<operation>  (or "cross-cutting")
Location:      <exact path> — <symbol>  (line where useful)
Evidence:      <what you read/fetched; the source and its URL/date>
Expected:      <the authoritative contract, with the source>
Observed:      <what the code does>
Impact:        <runtime effect on a workflow>
Correction:    <minimal recommended change>  (do NOT apply in a read-only audit)
Verification:  VERIFIED | INFERRED | UNRESOLVED | UNVERIFIED
```

Rules: cite file + symbol per code claim, source + URL/date per API claim; state what
you did **not** verify; never "no issues" without naming what was inspected and ran;
not-run is reported as **not run** with the reason. Rubric and worked example in
[`references/evidence-and-reporting.md`](references/evidence-and-reporting.md).

## Reference files

| File                                                                           | Read it for                                                               |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| [`references/codebase-baseline.md`](references/codebase-baseline.md)           | Exact tree, counts, symbols, operation sets, gate reality, auth modes.    |
| [`references/verification-matrix.md`](references/verification-matrix.md)       | Per-operation worksheet and expanded checklist.                           |
| [`references/evidence-and-reporting.md`](references/evidence-and-reporting.md) | Labels, severity, report template, claim rules.                           |
| [`references/defect-patterns.md`](references/defect-patterns.md)               | Pulumi defect classes with verified repo examples.                        |
| [`references/mcp-methodology.md`](references/mcp-methodology.md)               | Connector-by-connector usage, discovery, fallbacks, Pulumi docs research. |
