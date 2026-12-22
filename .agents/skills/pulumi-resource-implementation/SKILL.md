---
name: pulumi-resource-implementation
description: "Use when implementing, extending, completing or repairing a Pulumi resource or operation in n8n-nodes-pulumi — adding a new resource, a new operation to an existing one, creating request builders, parameter helpers, editor descriptions, pagination wiring, or the registration and dispatch wiring — from a verified Pulumi Cloud REST API contract through to lint/build/typecheck clean code. Trigger whenever the user asks to add, build, implement, wire up or finish Pulumi API support in this node. Write-mode: follows AGENTS.md's investigate → plan → explicit approval → implement → verify → report gate, and never ships an endpoint or field that is not verified against the official Pulumi Cloud REST API reference."
---

# Pulumi Resource Implementation

The write-mode counterpart of `pulumi-resource-verification`: that skill proves an
existing resource is correct end to end; this one builds a new resource or operation
from a verified Pulumi Cloud REST API contract, and leaves it lint/build/typecheck
clean.

The repository's `AGENTS.md` is the **binding rulebook**: mandatory workflow
(investigate → plan → explicit approval → implement only the approved scope → verify →
report), Serena-first navigation, MCP routing, code conventions, the n8n lint rules,
and the security invariants. This skill supplements it for implementation only; it
never overrides the approval gate. If the two conflict, `AGENTS.md` wins.

## Working mode

Implementation is **write-mode but approval-gated**:

1. **Investigate (read-only)** — no edits until the plan is approved. Read the tree, the
   official reference page, and a comparable resource's files first.
2. **Plan — concise and evidence-based** — what you found (file + symbol), what will
   change, which files, how it will be verified, open questions. Every Pulumi endpoint,
   field, header or accepted value you propose must be backed by evidence: this repo's
   verified contracts, or the official Pulumi Cloud REST API reference at a pinned URL
   with the date checked.
3. **Stop and wait for explicit approval.** Silence, a pending tool call, or your own
   draft is not approval. An ambiguous request is asked about, never assumed.
4. **Implement only the approved scope** — no opportunistic refactors, renames,
   reformatting, dependency bumps or extra files. If the plan turns out wrong mid-flight,
   stop and report.
5. **Verify** — run the checks the changed area requires (see "Finish with evidence"),
   inspect the diff.
6. **Report** — files changed, behavioural changes, commands actually executed with real
   results, and remaining risks. A check you did not run is **not run**, never "passed".

## Verification standards (binding)

1. A green `pnpm run lint` / `pnpm run build` / `pnpm run typecheck` proves types and
   style, **never** API correctness. The request contract itself must be checked against
   the verified Pulumi contract (method, path, qs, body keys, field set).
2. Following a convention proves consistency, **not** correctness — a wrong-but-
   consistent builder passes every convention check.
3. Establish the intended endpoint contract from the **official Pulumi Cloud REST API
   reference** (per-endpoint page at `pulumi.com/docs/reference/cloud-rest-api/`) at a
   pinned URL with the date checked. Pulumi Cloud is **closed-source**: there is no
   upstream `openapi.yaml` or controller source to fetch at a pinned tag. Never infer an
   API field from another resource or from the node's own builder.
4. Verify **every operation individually**; two operations of one resource rarely share
   a contract (creation variants, partial updates and plain reads differ).
5. Never invent an endpoint, parameter, header, accepted value, type, default, response
   shape, status code or permission model. If a detail cannot be verified, state the gap
   in the plan and do not implement it.
6. Never claim a command ran unless it actually ran. Report the rest as **not run**.
7. Separate **confirmed gap**, **unverified contract area**, and **accepted limitation**
   in the plan and the final report.
8. Prefer evidence: path, symbol, line, reference URL/date.
9. There is **no test suite and no `test` script** in this package; do not add a
   framework for a resource change, and never claim tests passed. The real check of a
   request is a compiled-builder diff against the pinned reference.

## Repository baseline (working tree is the truth)

The node currently exposes **five resources** and **21 operations**:

| resource value | label        | description file                          | registry symbol               | operations |
| -------------- | ------------ | ----------------------------------------- | ----------------------------- | ---------: |
| `organization` | Organization | `descriptions/OrganizationDescription.ts` | `organizationRequestBuilders` |          3 |
| `user`         | User         | `descriptions/UserDescription.ts`         | `userRequestBuilders`         |          2 |
| `stack`        | Stack        | `descriptions/StackDescription.ts`        | `stackRequestBuilders`        |          9 |
| `stackTag`     | Stack Tag    | `descriptions/StackTagDescription.ts`     | `stackTagRequestBuilders`     |          4 |
| `stackConfig`  | Stack Config | `descriptions/StackConfigDescription.ts`  | `stackConfigRequestBuilders`  |          3 |

Reconcile on every implementation: `action:` entries in a description file must equal
keys in its `<resource>RequestBuilders` registry, and the resource must appear in
`resourceRequestBuilders`, `resourceLabels` and `nodeProperties`. No test enforces
this; a single drift is a defect (see D1). Never trust counts in memories/docs —
re-derive them from the tree.

Full tree, symbols, transport invariants and gate reality:
[`references/codebase-baseline.md`](references/codebase-baseline.md).
Per-layer build map and what to add at each layer:
[`references/implementation-map.md`](references/implementation-map.md).

## Source-of-truth hierarchy

Highest first; a lower source never overrides a higher one. Unlike Coolify, Pulumi
Cloud is **closed-source**, so there is **no upstream `openapi.yaml` or controller
source to fetch at a pinned tag** — the published reference is the contract.

1. **Official Pulumi Cloud REST API reference** — `pulumi.com/docs/reference/cloud-rest-api/`
   (per-endpoint pages). The published contract: method, path, params, body, response,
   errors. Pin by URL + date checked; never "the docs" without them.
2. **Official Pulumi OAuth token exchange page** —
   `pulumi.com/docs/reference/cloud-rest-api/oauth-token-exchange/` (RFC 8693 exchange
   used by the experimental OAuth2 credential) and the access-tokens page.
3. **The working tree** — existing verified contracts (builders, registries,
   descriptions), `AGENTS.md`, this skill's references.
4. **Repository docs** (`README.md`, `CHANGELOG.md`, `Pulumi.node.json`) — orientation
   only; may lag (and the CI/branch drift in D9 shows they do).
5. **Search snippets, third-party examples, AI output, assumptions** — never
   authoritative.

When the reference and the code disagree, record both sides in the plan (and later in
the verification report) as **UNRESOLVED** rather than silently picking one: the
reference wins for "what is published", and a field the node sends that the reference
does not publish is a finding either way. Always pin the source: "checked against the
Pulumi Cloud REST API reference on 2026-12-21 (`GET /api/stacks/{org}/{project}/{stack}`)"
is a fact; "the API says" is not.

## The complete implementation path

Every new resource/operation is built through the same layered chain. The exact
file-by-file checklist is in [`references/new-resource-checklist.md`](references/new-resource-checklist.md);
the per-layer map (what to add, what can break) is in
[`references/implementation-map.md`](references/implementation-map.md). In short:

1. **Contract** — record method, relative path (starts with `/api/`, never a full URL),
   path/query/body parameters, requiredness, enums, API defaults, constraints, response
   shape, status codes (including `204`), destructive effects, and whether the endpoint
   paginates with a continuation token.
2. **Parameter helpers** (`shared/parameterParsing.ts`) — reuse the established
   `read*` helpers (`readRequiredString`, `readOptionalString`, `readBoolean`,
   `readPositiveInteger`, `readJsonParameter`, `readTagEntries`,
   `readOrganizationBasePath`, `readStackBasePath`). Add a new shared helper here only
   when several operations need the same validation or path shape.
3. **Builders** (`requests/<resource>/<operation>.ts`) — pure `PulumiRequestBuilder`
   functions returning `{ method, path, qs?, body? }`; never touch the transport or
   credentials.
4. **Registry + barrel** — `<resource>RequestBuilders` in
   `requests/<resource>/index.ts`; re-export from `requests/index.ts`.
5. **Editor description** (`descriptions/<Resource>Description.ts`) — operation
   selector (`action`, `noDataExpression: true`) + operation fields with
   `displayOptions.show` naming both `resource` and `operation`.
6. **Dispatch wiring** (`Pulumi.node.ts`) — resource option in the `resource` selector,
   `...<resource>Description` in `nodeProperties`, registry in `resourceRequestBuilders`,
   label in `resourceLabels`.
7. **Pagination** — only when the verified contract paginates: add the operation to
   `LIST_OPERATIONS` (with its `listKey` and `pageSize`), and add the
   `returnAll`/`limit` fields to the description; `fetchPaginatedList` handles the loop.
8. **Special execution** — only when the verified contract requires it (`204`
   responses are handled automatically by `singleResponseItems`; there is no other
   special case today).

Preserve the project invariants (details in
[`references/contracts-and-patterns.md`](references/contracts-and-patterns.md)):

- A builder describes a `PulumiRequest`; it does not read credentials or call HTTP. All
  API traffic goes through `pulumiApiRequest`.
- Paths are relative to the credential base URL and start with `/api/`; user values go
  through `encodeURIComponent` (`readOrganizationBasePath`, `readStackBasePath`, inline
  tag names).
- Optional values follow the omission rules: never an empty string, empty list or
  invented default; a boolean is sent when switched on; JSON parameters are validated
  for shape and element type; an untouched `fixedCollection`/`collection` is absent
  from the request.
- There is **no retry policy and no `retrySafety`** in this package; reads are
  single-attempt. Do not add a retry module — its absence is by design.
- The resource description lists only implemented operations; operation values equal
  registry keys.
- Destructive operations state their effect in the operation description, and make data
  removal an explicit choice (stack delete's `force`, stack-tag `replaceAll`,
  stack-config `delete`) — never the side effect of an empty input.
- Required identifiers (org/project/stack/tag names, `environment`, `deployment`) are
  enforced locally with `read*` helpers and `NodeOperationError` with `{ itemIndex }`,
  never left to the API and never sent as empty strings.
- Cross-field constraints are enforced locally (e.g. `listUserStacks` requires
  `tagName` before `tagValue`).
- Only `NodeApiError` / `NodeOperationError` with `{ itemIndex }` are surfaced;
  `asNodeError` passes them through; `continueOnFailOutput` keeps the API body next to
  `{ error }`.
- Headers are the transport's job: `Accept: application/vnd.pulumi+8` and
  `Content-Type: application/json` are set exactly once.

## Connector-assisted methodology (incl. sequential thinking)

Pick one server per job; add a second only when it adds information. Recipes:
[`references/mcp-methodology.md`](references/mcp-methodology.md).

- **Sequential thinking** — structure the work (contract → plan → implement → verify →
  report), one thought per phase, explicit revisions when evidence contradicts an
  assumption. Never a substitute for reading sources.
- **Serena** — symbols/references/diagnostics, memories for orientation only. **fff** —
  indexed content/file search; results are pointers, not proof. **git** — local status/
  diff/log. **GitHub** — this repo's issues/PRs only (there is no public upstream Pulumi
  source repo). **Exa/Firecrawl** — docs discovery/extraction from `pulumi.com`.
  **Context7** — `n8n-workflow` API. **Playwright** — only real-browser UI checks.
  **Context-mode** — only bulky-payload aggregation.

Tool availability is session-dependent: discover namespaces with Code Mode `search()`
before relying on them; fall back to native tools (`rg`, `fd`, shell `git`, reads) when
absent, and record which path you used.

## Finish with evidence

1. Compare each built request's method, path, query keys, and body keys with the
   verified contract — run a compiled builder where behaviour is in doubt and diff the
   result.
2. Compare the rendered description fields with the fields the builder reads and sends;
   confirm no field leaks into another operation.
3. Reconcile the description's operation values with the registry keys (all three
   counts: description options, registry keys, dispatch entries).
4. Confirm the field contract's property set equals the endpoint's property set in the
   pinned reference — a missing or extra field is a defect.
5. Run the gates: `pnpm run typecheck`, `pnpm run lint`, `pnpm run build` (commands
   from `package.json`); Prettier check scoped to changed files only. Report real
   output. Gate reality: the working-tree CI (`.github/workflows/ci.yml`) runs pnpm
   install → lint → typecheck → build on `master`; there is still **no `test` script
   and no test job**, so "tests pass" is always false. The workflow files are part of
   an in-progress conversion — the committed `8b9b3a8` state ran npm on `main` without
   typecheck — so re-read them on every task and state which state you verified (D9).
6. Inspect `git diff` / `git status` — only the approved files changed.
7. Report files changed, behavioural changes, commands with real results, and remaining
   risks or open questions.

There is no test suite and no `test` script in this package; do not add a framework for
a resource change, and never claim tests passed.

## Defect patterns to avoid

These are the ways a new implementation most often goes wrong. Full list with repo
evidence: [`references/defect-patterns.md`](references/defect-patterns.md).

- **D1 — Description/registry/dispatch drift.** Option without a registry key throws
  "…is not implemented yet"; a registry key without an option is dead code.
- **D2 — Contract invented from the reference or another resource.** Adding a field the
  published reference does not list, or a default the API does not apply.
- **D3 — Pagination invented or missing.** `returnAll`/`limit` added to a
  single-response operation, or a continuation-token list left out of `LIST_OPERATIONS`.
- **D4 — Path/base-URL leakage or a missing `/api/` prefix.** Paths are base-relative
  and start with `/api/`; a full URL or a wrong prefix breaks `buildRequestUrl`.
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
- **D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates.** CI proves types
  and style, not the contract; the workflow files are mid-conversion (the committed
  `8b9b3a8` state ran npm on `main` without `typecheck`; the working tree runs pnpm on
  `master` with it) — report which state you verified; there is no `test` script or
  test job in either.
- **D10 — Credential/secret leakage.** Token or subject token reaching errors, logs,
  output, or the `continueOnFail` body; sanitization bypassed.
- **D11 — Required-field enforcement drift.** Required fields (org/project/stack/tag
  names, `environment`, `deployment`) enforced locally via `read*` helpers, not left to
  the API; empty strings never sent.
- **D12 — Cross-field validation omission.** E.g. `listUserStacks`' Tag Value filter
  requires Tag Name; dropping such a check sends a request the API rejects.

## Reporting format

After an approved implementation, report:

```text
Files changed:      <path> — <one-line behavioural change>
Request contract:   <method> <path> — <qs/body keys> vs <pinned reference URL + date>
Field contract:     <field set> == <endpoint property set in the reference>
Commands executed:  pnpm run typecheck → <real output>
                    pnpm run lint → <real output>
                    pnpm run build → <real output>
Not executed:       <command> → <why>
Diff reviewed:      <what you checked>
Open questions:     <risks, assumptions, follow-ups>
```

Rules: cite file + symbol per code claim, source + URL/date per API claim; state what
you did **not** verify; never "all green" without naming what was inspected and ran.
Rubric and claim rules: [`references/contracts-and-patterns.md`](references/contracts-and-patterns.md).

## Reference files

| File                                                                           | Read it for                                                               |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| [`references/new-resource-checklist.md`](references/new-resource-checklist.md) | Ordered file-by-file workflow for a new resource or operation.            |
| [`references/codebase-baseline.md`](references/codebase-baseline.md)           | Exact tree, counts, symbols, transport invariants, gate reality.          |
| [`references/implementation-map.md`](references/implementation-map.md)         | Per-layer build map: what to add at each layer, what can break.           |
| [`references/contracts-and-patterns.md`](references/contracts-and-patterns.md) | Request-builder contract, optional-field semantics, pagination, errors.   |
| [`references/defect-patterns.md`](references/defect-patterns.md)               | Implementation defect classes with verified repo examples.                |
| [`references/mcp-methodology.md`](references/mcp-methodology.md)               | Connector-by-connector usage, discovery, fallbacks, Pulumi docs research. |

Related skills: `pulumi-resource-verification` (the read-only counterpart).
