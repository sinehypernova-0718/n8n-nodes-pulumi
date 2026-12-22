# Defect Patterns and Regression Risks

Each pattern is a **general rule** followed by a **verified instance** from this repo
(where one exists) and an **implementation rule**. Treat the instance as evidence of
the shape, not as the only possible occurrence. These are the ways a new implementation
most often goes wrong — the write-side mirror of the verification skill's defect
classes.

## D1 — Description / registry / dispatch drift

**General.** The operation options in the description, the keys of the
`<resource>RequestBuilders` registry, and the dispatch wiring in `Pulumi.node.ts` are
three separate lists. They must agree exactly.

**Verified instance.** At `master` (`8b9b3a8`, initial commit) they reconcile: 21
`action:` entries across the five description files equal the 21 registry keys
(9 stack, 4 stackTag, 3 organization, 3 stackConfig, 2 user). Re-derive this on every
implementation; do not inherit the number.

**Implementation rule.** When you add an operation, add it to all three places in the
same change: the operation selector (`action:` entry), the registry
(`requests/<resource>/index.ts`), and the resource entry in `resourceRequestBuilders`.
An option without a registry key throws "…is not implemented yet"; a registry key
without an option is dead code; a resource missing from `resourceLabels` degrades the
not-implemented message.

## D2 — Contract invented from the reference or another resource

**General.** Adding a field, default, or accepted value that the published reference
does not list — derived from another resource, the node's own builder, or assumption —
over-sends or mis-sends the request.

**Verified instance.** The tree records deliberate non-exposures (e.g.
`createStackRequest` leaves out the deprecated `secretsProvider`, `encryptedKey`, and
`encryptionSalt` stack-config fields). These are decisions backed by the reference,
not a licence to add unlisted fields elsewhere.

**Implementation rule.** For every field you add, confirm it is in the pinned
reference page's property set for the endpoint. A field the API accepts but the
reference does not publish stays out of the editor. A default you add must be the
API's default, not the editor's convenience.

## D3 — Pagination invented, or pagination missing

**General.** Pagination is endpoint-specific. Adding `returnAll`/`limit` to a
single-response operation invents UI the contract doesn't support; leaving a
continuation-token list out of `LIST_OPERATIONS` truncates data silently.

**Verified instance.** `user:listStacks` (`stacks`, `pageSize: true` → `maxResults`)
and `organization:listMembers` (`members`, `pageSize: false` → no `maxResults`) are
the only paginated operations, dispatched via `LIST_OPERATIONS` + `fetchPaginatedList`.
All other operations expose no pagination fields.

**Implementation rule.** Confirm the envelope from the pinned reference before adding
`returnAll`/`limit`. For a continuation-token endpoint, register the operation in
`LIST_OPERATIONS` (correct `listKey` and `pageSize`) and add the two fields; the
builder itself reads no pagination parameters. For a single-response endpoint, add no
pagination fields and no special-casing.

## D4 — Path/base-URL leakage, or a missing/extra `/api/` prefix

**General.** Builder paths are relative to the credential base URL and start with
`/api/` (`requests/types.ts` documents this). `buildRequestUrl` joins
`${baseUrl}/${path}` after stripping leading slashes. A path carrying a full URL, a
wrong prefix, or a trailing resource-style segment double-prefixes or 404s at runtime.

**Verified instance.** The shared helpers `readOrganizationBasePath`
(`/api/orgs/${encodeURIComponent(orgName)}`) and `readStackBasePath`
(`/api/stacks/{org}/{project}/{stack}`) exist precisely to keep every builder path
uniform. Tag names are encoded inline (`/tags/${encodeURIComponent(tagName)}`).

**Implementation rule.** Grep every builder `path:` value you add: it must start with
`/api/`, contain no `https?://`, and interpolate only `encodeURIComponent`-encoded
values or helper results. Flag anything else.

## D5 — Unencoded user values in paths

**General.** Raw interpolation of a user value allows malformed URLs or path
traversal; every segment must go through `encodeURIComponent`.

**Verified instance.** `orgName`/`projectName`/`stackName` flow through
`readRequiredString` → `readOrganizationBasePath`/`readStackBasePath`
(`encodeURIComponent`); `tagName` is encoded inline in `updateStackTag` and
`deleteStackTag`.

**Implementation rule.** Classify every interpolated path segment: encoded via a
shared helper or `encodeURIComponent`, or validated against a tight whitelist. Flag
anything else.

## D6 — Transport bypass

**General.** Authentication, the OAuth2 exchange, request shaping, the timeout and the
error surface exist exactly once, in `pulumiApiRequest`. Any direct
`helpers.httpRequest`/`httpRequestWithAuthentication` (or a builder reading
credentials) forks that contract — usually losing the `204` mapping or the sanitized
error surface.

**Verified instance.** `shared/apiRequest.ts` owns both auth modes; the OAuth2 token
exchange calls `ctx.helpers.httpRequest` from inside that same module, which is part of
the transport. Builders never touch the transport or credentials.

**Implementation rule.** Grep the whole `nodes/` tree for `httpRequest` outside
`shared/apiRequest.ts` and for credential access outside the transport and the
credential modules. Any hit you add outside the transport is at least a potential
defect.

## D7 — `204` / response-shape mishandling

**General.** A `204 No Content` is reported as `undefined` by the transport and must
surface as `{ success: true }`. Single-operation responses must be plain objects; list
responses must be plain objects carrying the `listKey` array. Misreading any of these
silently drops or mangles data.

**Verified instance.** `singleResponseItems` maps `undefined`/`null`/`''` →
`[{ success: true }]`, returns a plain object as-is, and throws on anything else.
`fetchPaginatedList` validates the `listKey` array and every entry. `204` operations
today: stack delete, stack-tag writes, stack-config delete.

**Implementation rule.** For each operation you build, determine from the pinned
reference whether it can answer `204`. Verify the builder's response path matches the
shared handling; never return a reshaped response or handle the body in the builder.

## D8 — OAuth2 token-exchange defects

**General.** The experimental OAuth2 credential exchanges an OIDC subject token for a
short-lived access token on **every** request — including every page of a paginated
list. Wrong endpoint/body, missing `requestedType`/`scope` validation, or the subject
token leaking into errors/logs/output are all defects.

**Verified instance.** `exchangeAccessToken` in `shared/apiRequest.ts` validates
`organization`/`subjectToken`/`requestedType`/`scope`, builds the RFC 8693 body, and
the request then authenticates with the issued token. `sanitizeMessage`
(`errors/mapApiError.ts`) strips credential-looking strings from error messages.

**Implementation rule.** Never add an auth path to a builder or resource. If you touch
the exchange, verify the URL/body against the official OAuth token exchange page and
confirm the subject token is never logged/echoed (grep + read).

## D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates

**General.** CI proves types and style, not the API contract. Worse, a gate can be
invoked in prose that does not match what CI actually runs, and a workflow can be
mid-conversion — the committed state and the working tree can differ.

**Verified instance.** The working-tree `ci.yml` runs `pnpm install --frozen-lockfile`
→ `pnpm run lint` → `pnpm run typecheck` → `pnpm run build` on `master`, while the
committed initial state (`8b9b3a8`) ran `npm ci` → `npm run lint` → `npm run build` on
`main` without `typecheck`. There is no `test` script and no test job in either state.

**Implementation rule.** Report gates from `package.json`/the workflow files as they
are **in the working tree you are editing**, state which CI state you verified
(committed vs working tree), run `pnpm run lint`, `pnpm run build` and
`pnpm run typecheck` for real, and state plainly that no test suite exists. Never
write "tests pass" for this package.

## D10 — Credential/secret leakage

**General.** The access token and the OAuth2 subject token must never reach errors,
logs, output items, docs, or the `continueOnFail` body. Redaction (`sanitizeMessage`)
exists to prevent this; bypassing it is a blocker.

**Implementation rule.** Grep for the credential parameter names and the token
variables across `nodes/` and `credentials/`; read every error/description string you
add for interpolated secrets; verify `sanitizeMessage` still covers token/bearer
patterns.

## D11 — Required-field enforcement drift

**General.** Required identifiers (org/project/stack/tag names, `environment`,
`deployment`) must be enforced locally via `readRequiredString`/`readJsonParameter`
(`required: true`), throwing `NodeOperationError` with `{ itemIndex }` — not left to
the API, and never sent as empty strings.

**Verified instance.** `readRequiredString` throws "…is required" with a description;
`readJsonParameter` with `required: true` throws on an unset deployment.
`readPositiveInteger` guards `limit`-style values.

**Implementation rule.** For every `required: true` field you add: confirm the builder
reads it with a validating helper; confirm an empty string can never reach qs/body.

## D12 — Cross-field validation omission

**General.** Some API constraints are cross-field: sending one filter without its
prerequisite produces a request the API rejects. Dropping the check is a silent
runtime failure lint cannot see.

**Verified instance.** `listUserStacksRequest` throws "Tag Value requires Tag Name"
when `tagValue` is set without `tagName` — a deliberate local guard mirroring the
API's documented constraint.

**Implementation rule.** For every pair of dependent parameters you add (filters,
`createManagedEnvironment` + `environment`, `returnAll` + `limit`), confirm the builder
enforces the same dependency the reference documents, and that the UI
(`displayOptions`) exposes them consistently.

## Using these patterns

- Start from the general rule, then look for the repo instance.
- Do not report a pattern as a defect without the expected contract and the observed
  code.
- When a pattern is intentional and documented, classify it as an **accepted
  limitation** (for example, deprecated `secretsProvider`/`encryptedKey`/
  `encryptionSalt` fields intentionally not exposed).
- When the source is missing, classify as **UNVERIFIED**, not as a defect.

## Related references

- Baseline: [`codebase-baseline.md`](codebase-baseline.md)
- Layer build map: [`implementation-map.md`](implementation-map.md)
- Contract semantics: [`contracts-and-patterns.md`](contracts-and-patterns.md)
- Ordered checklist: [`new-resource-checklist.md`](new-resource-checklist.md)
