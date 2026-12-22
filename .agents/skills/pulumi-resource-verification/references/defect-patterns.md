# Defect Patterns and Regression Risks

Each pattern is a **general rule** followed by a **verified instance** from this repo
(where one exists) and an **audit rule**. Treat the instance as evidence of the shape,
not as the only possible occurrence.

## D1 — Description / registry / dispatch drift

**General.** The operation options in the description, the keys of the
`<resource>RequestBuilders` registry, and the dispatch wiring in `Pulumi.node.ts` are
three separate lists. They must agree exactly.

**Verified instance.** At `master` (`8b9b3a8`, initial commit) they reconcile: 21
`action:` entries across the five description files equal the 21 registry keys
(9 stack, 4 stackTag, 3 organization, 3 stackConfig, 2 user). Re-derive this on every
audit; do not inherit the number.

**Audit rule.** Reconcile three counts per resource. An option without a registry key
throws "…is not implemented yet" at runtime; a registry key without an option is dead
code; a resource missing from `resourceLabels` degrades the not-implemented message.

## D2 — Documentation drift ahead of (or behind) the code

**General.** Docs and changelogs can describe resources that are not in the tree under
audit, or omit ones that are. The omission direction is the dangerous one: unverified
surface area.

**Verified instance.** `README.md` §Version history states 21 operations, matching the
tree; but note the standing drift candidates: `README.md`'s scripts table and
`package.json` use pnpm while `.github/workflows/ci.yml` installs with `npm` and
triggers on `main`, and the repo's default branch is `master` (see D9). Also the
README's "Minimum n8n version" is a TODO, and `CHANGELOG.md` should be re-read each
audit.

**Audit rule.** Verify the resource inventory from the tree under audit, never from a
doc. Record drift as a docs finding (usually low/info for docs, higher when the stale
text is a procedure someone will follow), and state which source you treated as
authoritative and why.

## D3 — Pagination invented, or pagination missing

**General.** Pagination is endpoint-specific. Adding `returnAll`/`limit` to a
single-response operation invents UI the contract doesn't support; leaving a
paginated endpoint unpaginated truncates data silently.

**Verified instance.** `user:listStacks` (`stacks`, `pageSize: true` → `maxResults`)
and `organization:listMembers` (`members`, `pageSize: false` → no `maxResults`) are
the only paginated operations, dispatched via `LIST_OPERATIONS` + `fetchPaginatedList`
in `Pulumi.node.ts`. All other operations (including `organization:get` and the stack
read family) return single objects and expose no pagination fields.

**Audit rule.** Confirm the envelope from the pinned reference before judging. For the
two list ops, verify: bounded loop (`MAX_PAGINATION_PAGES`), sequential requests,
termination on exhaustion or a repeated token, limit honoured exactly, loud failure on
overflow. For every other operation, verify no pagination fields were invented.

## D4 — Path/base-URL leakage, or a missing/extra `/api/` prefix

**General.** Builder paths are relative to the credential base URL and start with
`/api/` (`requests/types.ts` documents this). `buildRequestUrl` joins
`${baseUrl}/${path}` after stripping leading slashes. A path carrying a full URL, a
wrong prefix, or a trailing resource-style segment double-prefixes or 404s at runtime.

**Verified instance.** The shared helpers `readOrganizationBasePath`
(`/api/orgs/${encodeURIComponent(orgName)}`) and `readStackBasePath`
(`/api/stacks/{org}/{project}/{stack}`) exist precisely to keep every builder path
uniform. Tag names are encoded inline
(`/tags/${encodeURIComponent(tagName)}`).

**Audit rule.** Grep every builder `path:` value: it must start with `/api/`, contain
no `https?://`, and interpolate only `encodeURIComponent`-encoded values or helper
results. Flag anything else.

## D5 — Unencoded user values in paths

**General.** Raw interpolation of a user value allows malformed URLs or path
traversal; every segment must go through `encodeURIComponent`.

**Verified instance.** `orgName`/`projectName`/`stackName` flow through
`readRequiredString` → `readOrganizationBasePath`/`readStackBasePath`
(`encodeURIComponent`); `tagName` is encoded inline in `updateStackTag` and
`deleteStackTag`.

**Audit rule.** Classify every interpolated path segment: encoded via a shared helper
or `encodeURIComponent`, or validated against a tight whitelist. Flag anything else.

## D6 — Transport bypass

**General.** Authentication, the OAuth2 exchange, request shaping, the timeout and the
error surface exist exactly once, in `pulumiApiRequest`. Any direct
`helpers.httpRequest`/`httpRequestWithAuthentication` (or a builder reading
credentials) forks that contract — usually losing the `204` mapping or the sanitized
error surface.

**Verified instance.** `shared/apiRequest.ts` owns both auth modes; the OAuth2 token
exchange calls `ctx.helpers.httpRequest` from inside that same module, which is part of
the transport. Builders never touch the transport or credentials.

**Audit rule.** Grep the whole `nodes/` tree for `httpRequest` outside
`shared/apiRequest.ts` and for credential access outside the transport and the
credential modules. Any hit outside the transport is at least a potential defect;
check whether it also loses auth or the `204`/error contract before rating severity.

## D7 — `204` / response-shape mishandling

**General.** A `204 No Content` is reported as `undefined` by the transport and must
surface as `{ success: true }`. Single-operation responses must be plain objects; list
responses must be plain objects carrying the `listKey` array. Misreading any of these
silently drops or mangles data.

**Verified instance.** `singleResponseItems` maps `undefined`/`null`/`''` →
`[{ success: true }]`, returns a plain object as-is, and throws on anything else.
`fetchPaginatedList` validates the `listKey` array and every entry. `204` operations
today: stack delete, stack-tag writes, stack-config delete (per `README.md`).

**Audit rule.** For each operation, determine from the pinned reference whether it can
answer `204`. Verify the builder's response path matches; verify `continueOnFailOutput`
keeps the API body next to `{ error: ... }`.

## D8 — OAuth2 token-exchange defects

**General.** The experimental OAuth2 credential exchanges an OIDC subject token for a
short-lived access token on **every** request — including every page of a paginated
list. Wrong endpoint/body, missing `requestedType`/`scope` validation, or the subject
token leaking into errors/logs/output are all defects.

**Verified instance.** `exchangeAccessToken` in `shared/apiRequest.ts` validates
`organization`/`subjectToken`/`requestedType`/`scope`, builds the RFC 8693 body, and
the request then authenticates with the issued token. `sanitizeMessage`
(`errors/mapApiError.ts`) strips credential-looking strings from error messages.

**Audit rule.** Verify the exchange URL/body against the official OAuth token exchange
page; confirm the subject token is never logged/echoed (grep + read); confirm the
per-request cost is acknowledged in docs (it is experimental for a reason).

## D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates

**General.** CI proves types and style, not the API contract. Worse, a gate can be
documented in prose (or installed) in a way that does not match what CI actually runs.

**Verified instance.** `package.json` scripts include `typecheck` (`tsc --noEmit`), but
`.github/workflows/ci.yml` runs `npm ci` → `npm run lint` → `npm run build` only, never
typecheck, and triggers on `main` while the repo's default branch is `master`. The
package is pnpm-managed (`packageManager: pnpm@12.4.2`) but CI installs with `npm`.
There is no `test` script and no test job.

**Audit rule.** Report gates from `package.json`/CI, run `pnpm run lint`, `pnpm run
build` and `pnpm run typecheck` for real, and state plainly that no test suite exists
and that CI's npm/`main` setup is a standing drift. Never write "tests pass" for this
package.

## D10 — Credential/secret leakage

**General.** The access token and the OAuth2 subject token must never reach errors,
logs, output items, docs, or the `continueOnFail` body. Redaction (`sanitizeMessage`)
exists to prevent this; bypassing it is a blocker.

**Audit rule.** Grep for the credential parameter names and the token variables across
`nodes/` and `credentials/`; read every error/description string for interpolated
secrets; verify `sanitizeMessage` still covers token/bearer patterns.

## D11 — Required-field enforcement drift

**General.** Required identifiers (org/project/stack/tag names, `environment`,
`deployment`) must be enforced locally via `readRequiredString`/`readJsonParameter`
(`required: true`), throwing `NodeOperationError` with `{ itemIndex }` — not left to
the API, and never sent as empty strings.

**Verified instance.** `readRequiredString` throws "…is required" with a description;
`readJsonParameter` with `required: true` throws on an unset deployment.
`readPositiveInteger` guards `limit`-style values.

**Audit rule.** For every `required: true` field: confirm the builder reads it with a
validating helper; confirm an empty string can never reach qs/body.

## D12 — Cross-field validation omission

**General.** Some API constraints are cross-field: sending one filter without its
prerequisite produces a request the API rejects. Dropping the check is a silent
runtime failure lint cannot see.

**Verified instance.** `listUserStacksRequest` throws "Tag Value requires Tag Name"
when `tagValue` is set without `tagName` — a deliberate local guard mirroring the
API's documented constraint.

**Audit rule.** For every pair of dependent parameters (filters, `createManagedEnvironment`

- `environment`, `returnAll` + `limit`), confirm the builder enforces the same
  dependency the reference documents, and that the UI (`displayOptions`) exposes them
  consistently.

## Using these patterns

- Start from the general rule, then look for the repo instance.
- Do not report a pattern as a defect without the expected contract and the observed
  code.
- When a pattern is intentional and documented, classify it as an **accepted
  limitation** (for example, deprecated `secretsProvider`/`encryptedKey`/
  `encryptionSalt` fields intentionally not exposed).
- When the source is missing, classify as **UNVERIFIED**, not as a defect.

## Related references

- Layers and checklist: [`verification-matrix.md`](verification-matrix.md)
- Reporting template: [`evidence-and-reporting.md`](evidence-and-reporting.md)
- Baseline: [`codebase-baseline.md`](codebase-baseline.md)
