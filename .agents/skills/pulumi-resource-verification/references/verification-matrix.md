# Verification Matrix

The expanded audit surface. Use it as a worksheet: one row per operation, one pass per
group.

## Per-operation worksheet

Copy this table and fill it for each operation under audit. Leave a cell `UNVERIFIED`
rather than guessing.

| Cell                            | Source used | Value observed | Contract says | Match? |
| ------------------------------- | ----------- | -------------- | ------------- | ------ |
| HTTP method                     |             |                |               |        |
| Path (relative, starts `/api/`) |             |                |               |        |
| Path params (encoded)           |             |                |               |        |
| Query params                    |             |                |               |        |
| Required headers                |             |                |               |        |
| Body fields                     |             |                |               |        |
| Required vs optional            |             |                |               |        |
| Enums / accepted values         |             |                |               |        |
| Types                           |             |                |               |        |
| Defaults                        |             |                |               |        |
| Constraints                     |             |                |               |        |
| Response shape                  |             |                |               |        |
| Success status (incl. `204`)    |             |                |               |        |
| Documented errors               |             |                |               |        |
| Auth mode / scope               |             |                |               |        |
| Pagination                      |             |                |               |        |
| Version-specific                |             |                |               |        |
| Side effects / destructiveness  |             |                |               |        |

## Twelve-layer trace

For every operation, walk the whole chain. At each layer: what to inspect, and the
signal of an inconsistency.

| #   | Layer                          | Inspect                                                                                                                                | Inconsistency signal                                                                                             |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Resource/operation definitions | `resource` options, `resourceRequestBuilders`, `resourceLabels` in `Pulumi.node.ts`; `operation` options in `<Resource>Description.ts` | operation listed without a registry key; label not singular/title-cased; `noDataExpression` missing              |
| 2   | Editor descriptions            | field objects in `<Resource>Description.ts`                                                                                            | field shown but never read; sent but never shown; missing `displayOptions.show.resource`/`.operation`            |
| 3   | Display conditions             | `displayOptions.show`, `returnAll` gating `limit`, collections (`filters`, `tags`)                                                     | field visible for the wrong operation; `limit` shown while `returnAll` is on; collection key mismatch            |
| 4   | Input validation               | `readRequiredString`/`readOptionalString`/`readBoolean`/`readPositiveInteger`/`parseJsonParameter`/`readTagEntries`                    | required id enforced only by the API; empty string sent; wrong regex/range/shape accepted                        |
| 5   | Request builders               | `requests/<resource>/<operation>.ts`                                                                                                   | wrong method/path; path without `/api/` prefix; raw unencoded path interpolation; invented defaults              |
| 6   | Field contract / body          | builder reads (`getNodeParameter` + `read*` helpers) vs `PulumiRequest.body`/`qs`                                                      | editor field missing from the request or vice versa; create/update semantics swapped                             |
| 7   | Exports/registration           | `requests/<resource>/index.ts`, `requests/index.ts`, `resourceRequestBuilders`                                                         | registry key ≠ operation value; builder exported but not registered, or vice versa                               |
| 8   | Execution dispatch             | `Pulumi.execute()`, `LIST_OPERATIONS`, `fetchPaginatedList`                                                                            | resource missing from a registry/label map; wrong builder mapped; list op not paginated or non-list op paginated |
| 9   | Transport/auth                 | `shared/apiRequest.ts`, `credentials/*.credentials.ts`                                                                                 | call bypassing `pulumiApiRequest`; builder reading credentials; token logged                                     |
| 10  | Response handling/output       | `execute()` return path, `singleResponseItems`, `returnJsonArray`, `continueOnFailOutput`                                              | `204` mishandled; array vs object mishandled; response reshaped                                                  |
| 11  | Errors, pagination             | `errors/mapApiError.ts`, `asNodeError`, `fetchPaginatedList`                                                                           | raw error surfaced; status/body lost; unbounded or token-repeating pagination loop                               |
| 12  | Docs/tests/CI                  | `README.md`, `CHANGELOG.md`, `Pulumi.node.json`, `.github/workflows/ci.yml` + `publish.yml`                                            | counts/behaviour disagree; claiming coverage that does not exist; gate not run; npm/`main` drift                 |

## Contract group

- [ ] Method matches the pinned official reference (pulumi.com Cloud REST API docs,
      URL + date recorded).
- [ ] Path matches, is relative to the credential base URL, and starts with `/api/`.
- [ ] Path parameters are built with `encodeURIComponent` (`readOrganizationBasePath`,
      `readStackBasePath`, inline tag names); no raw interpolation of a user value.
- [ ] Query keys use the API's exact names and casing; values use documented types.
- [ ] Body keys use the API's exact names and casing.
- [ ] Required fields are always sent; optional fields are conditional.
- [ ] Enums contain exactly the documented values (e.g. member `type`:
      `backend`/`frontend`/`service-principal`).
- [ ] Defaults match the API, not just the editor.
- [ ] Constraints (positive integers, JSON-array-of-strings `teams`/`features`,
      JSON-object `deployment`/`state`) enforced locally or deliberately left to the
      API — either way, verified against the source, not assumed.
- [ ] Response shape understood (object, `204`, or paginated envelope).
- [ ] Success (`2xx`, `204`) and error status codes understood; docs-vs-behaviour
      differences recorded as UNRESOLVED, not silently resolved.
- [ ] Auth/scope requirements understood for both authentication modes.

## UI ↔ request consistency

- [ ] Every editor field for the operation is read by the builder (directly or via the
      `read*` helpers) and reaches qs/body/path.
- [ ] Every value the builder sends has a corresponding editor field for that operation.
- [ ] `displayOptions.show` names both `resource` and `operation` on every field.
- [ ] `required: true` is present exactly where the API requires the value.
- [ ] No field is visible in two operations with different semantics (same `name` reused
      across operations must be gated per operation).
- [ ] The `limit` field is hidden when `returnAll` is on (`returnAll: [false]`).
- [ ] Description lint rules satisfied (final-period rule, "Whether…" for booleans,
      title-cased names, sorted options at 5+, explicit "none" option for unset
      options, no `required` on collection items) — `pnpm run lint` proves these, so
      run it and report real output.

## Field contract and optional-field semantics

- [ ] Text sent only when non-empty; lists only when non-empty; numbers only when a
      number. Never an empty string/list or an invented default to "fill" the body.
- [ ] A boolean is sent only when switched on (e.g. `createManagedEnvironment`,
      `force`, `includeSuspended`).
- [ ] JSON params (`teams`, `features`, `state`, `deployment`) are validated for shape
      and element type before being placed in the body.
- [ ] `readTagEntries` turns an empty collection into an empty object — the builder
      then omits `tags` entirely (distinguish "no tags" from "tags removed").
- [ ] Update/delete operations never send create defaults; `replaceAll` semantics
      (a complete tag map that removes unlisted tags) are stated in the description and
      carried by a `notice`-style warning where destructive.
- [ ] Destructive operations state their effect in the operation description (stack
      delete with/without `force`, stack-tag `replaceAll`/`delete`, stack-config
      `delete`).

## Types and style

- [ ] `pnpm run build` and `pnpm run typecheck` are clean under `strict`,
      `noUnusedLocals`, `noImplicitReturns`, `noImplicitAny`, `strictNullChecks`.
- [ ] `import type` is used for type-only imports; no `any` leaks; `unknown` narrowed
      before use.
- [ ] Named exports; constants `UPPER_SNAKE_CASE`; functions `camelCase`; TSDoc on
      exported functions explaining _why_.
- [ ] Prettier check scoped to touched files passes (repo-wide failures on untouched
      files are reported, not "fixed" by reformatting).

## Request shaping

- [ ] Builders are pure: no I/O, no credentials, no logging — they return a
      `PulumiRequest` and never call the transport.
- [ ] `path` is relative and starts with `/api/` (see D4).
- [ ] Required identifiers are validated locally (`readRequiredString`) and throw
      `NodeOperationError` with `{ itemIndex }`.
- [ ] `qs`/`body` omitted entirely when the endpoint takes none.
- [ ] No response reshaping in builders — the API body is returned as sent.

## Pagination and limits

- [ ] Pagination exists only where the endpoint paginates — today `user:listStacks`
      and `organization:listMembers` (`LIST_OPERATIONS` + `fetchPaginatedList`).
      Single-response operations take no invented `returnAll`/`limit`.
- [ ] The loop is bounded (`MAX_PAGINATION_PAGES`), sequential (never parallel),
      terminating on exhaustion or a repeated continuation token, and fails loudly on
      overflow instead of truncating silently.
- [ ] `limit` is honoured exactly (remaining-results-per-page math), defaulting to
      `DEFAULT_LIST_LIMIT`.
- [ ] `organization:listMembers` sends no `maxResults` (`pageSize: false`) while
      `user:listStacks` does — verify the contract for each.

## Errors, robustness and security

- [ ] Every API call goes through `pulumiApiRequest`; no `httpRequest` anywhere else
      (grep to prove absence before claiming it — the OAuth2 exchange inside
      `apiRequest.ts` is part of the transport).
- [ ] Only `NodeApiError` / `NodeOperationError` (with `{ itemIndex }`) are surfaced; a
      caught error is never re-thrown unchanged (`asNodeError` wraps everything else).
- [ ] `continueOnFail()` emits `{ error, ...apiBody }` per item and continues.
- [ ] Permanent failures surface immediately preserving Pulumi's status, message and
      body (`mapPulumiApiError` / `mapPulumiHttpError`); no retry policy exists, so a
      "safe to retry" claim is meaningless here — do not invent one.
- [ ] `sanitizeMessage` still strips credential-looking strings from error messages;
      the token/subject token never reaches errors, logs, output or docs.
- [ ] Non-JSON/unexpected bodies are handled, not assumed; `returnFullResponse` /
      `ignoreHttpStatusErrors` in the transport are deliberate (the status feeds the
      error mapper).
- [ ] OAuth2 exchange: runs per request, validates `requestedType`/`scope`, and only
      sends the subject token to the Pulumi API.

## n8n compatibility

- [ ] `version: 1`, `usableAsTool: true`, and the `authentication`/`resource`/`operation`
      selectors keep `noDataExpression: true`; resource label is singular and
      title-cased.
- [ ] The node is version 1 only — no v1/v2 optional-field machinery exists to check
      (unlike the Coolify node); do not expect `groupOptionalParameters` or collection
      fallbacks here.
- [ ] Credential selection follows `authentication` (`accessToken` → `pulumiApi`,
      `oAuth2` → `pulumiOAuth2Api`); the OAuth2 credential is marked experimental and
      `testedBy: 'Pulumi'`.

## Docs

- [ ] README feature/operation tables match the code (resources, counts, labels).
- [ ] CHANGELOG records behaviour changes; version numbers match `package.json`.
- [ ] `Pulumi.node.json` categories/aliases match the node's actual behaviour.
- [ ] CI documentation matches reality: `ci.yml` is npm-based and triggers on `main`,
      while the repo is pnpm-managed and the default branch is `master` (D9).

## Recording results

- A checked-and-correct item is **VERIFIED** with the source.
- A checked-and-wrong item is a **confirmed defect** with expected vs observed.
- A suspicious-but-unproven item is a **potential defect**.
- A source conflict is **UNRESOLVED** with both sides.
- An unchecked item is **UNVERIFIED** / **not run**, with the reason.
- A reconciled count is reported with all three numbers (description options, registry
  keys, dispatch entries), not as a bare "consistent".

## Related references

- Baseline: [`codebase-baseline.md`](codebase-baseline.md)
- Evidence labels and report template: [`evidence-and-reporting.md`](evidence-and-reporting.md)
- Defect classes: [`defect-patterns.md`](defect-patterns.md)
