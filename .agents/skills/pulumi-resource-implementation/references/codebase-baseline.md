# Codebase Baseline

Facts to establish before implementing. Treat every line as **VERIFIED against the
working tree** at the time this reference was written (`master`, `8b9b3a8`); re-check
paths and counts after any change. Counts recorded here are a starting map, never a
substitute for reconciling the description, registry and dispatch yourself.

## Package identity

- Name: `@sinehypernova-0718/n8n-nodes-pulumi`
- Version: `0.1.0` (re-read `package.json`; it moves)
- Package manager: `pnpm@12.4.2` (see the `packageManager` field; **CI still uses npm** —
  see the CI section)
- Node API version: `1` (`n8n.n8nNodesApiVersion`)
- Strict mode: `n8n.strict: true`
- Published files: `dist` only
- Peer dependency: `n8n-workflow`
- Dev tooling: `@n8n/node-cli` (`*`), ESLint 9.39.4, Prettier 3.8.3, TypeScript 5.9.3,
  release-it 20.2.0
- Scripts: `build`, `build:watch`, `dev`, `lint`, `lint:fix`, `release`,
  `release:local`, `typecheck` (`tsc --noEmit`), `prepublishOnly`
- **No `test` script and no test job.** CI runs `pnpm install --frozen-lockfile` →
  `pnpm run lint` → `pnpm run typecheck` → `pnpm run build`. Verify gates from
  `package.json` and the workflow files on every task, and report a missing/unrun gate
  as **not run**, never as passed.

## Node and credentials

| Item              | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Node class        | `Pulumi implements INodeType`                                    |
| Node file         | `nodes/Pulumi/Pulumi.node.ts`                                    |
| Node name         | `pulumi`                                                         |
| Display name      | `Pulumi`                                                         |
| Node version      | `1` (version 1 only — there is no v1/v2 optional grouping)       |
| Group             | `['input']`                                                      |
| `usableAsTool`    | `true`                                                           |
| Inputs/outputs    | `NodeConnectionTypes.Main`                                       |
| Auth parameter    | `authentication`: `accessToken` \| `oAuth2`                      |
| Access-token cred | `pulumiApi` (`PulumiApi implements ICredentialType`)             |
| OAuth2 cred       | `pulumiOAuth2Api` (`PulumiOAuth2Api implements ICredentialType`) |
| Access-token test | `GET /api/user` (401/403/404/429/503/504 rules)                  |
| Base URL default  | `https://api.pulumi.com`                                         |

`credentials/PulumiApi.credentials.ts`: `accessToken` (password, required) and
`baseUrl` (default `https://api.pulumi.com`). Authentication sends
`Authorization: token <token>`, `Accept: application/vnd.pulumi+8` and
`Content-Type: application/json` via the credential's generic `authenticate`.

`credentials/PulumiOAuth2Api.credentials.ts`: `organization`, `subjectToken`
(password), `requestedType` (four RFC 8693 token-type URNs), `scope`, `expiration`
(default 7200), `baseUrl`. The transport exchanges the OIDC subject token for a
short-lived Pulumi access token on **every** request (`POST /api/oauth/token`). The
subject token must never be logged, echoed into errors, or included in output.

## Resource counts and operation sets

| Resource value | Description file                          | Registry symbol               | Operations |
| -------------- | ----------------------------------------- | ----------------------------- | ---------: |
| `organization` | `descriptions/OrganizationDescription.ts` | `organizationRequestBuilders` |          3 |
| `user`         | `descriptions/UserDescription.ts`         | `userRequestBuilders`         |          2 |
| `stack`        | `descriptions/StackDescription.ts`        | `stackRequestBuilders`        |          9 |
| `stackTag`     | `descriptions/StackTagDescription.ts`     | `stackTagRequestBuilders`     |          4 |
| `stackConfig`  | `descriptions/StackConfigDescription.ts`  | `stackConfigRequestBuilders`  |          3 |
| **Total**      |                                           |                               |     **21** |

Exact operation sets (registry keys in `requests/<resource>/index.ts`):

- `organization`: `get`, `getMetadata`, `listMembers`
- `user`: `getCurrentUser`, `listStacks`
- `stack`: `create`, `get`, `delete`, `export`, `import`, `getOutputs`,
  `getLatestResources`, `getLatestMetadata`, `getLatestUpdate`
- `stackTag`: `replaceAll`, `add`, `update`, `delete`
- `stackConfig`: `get`, `update`, `delete`

Reconcile on every implementation:

```text
count(action: entries in <Resource>Description.ts)
  == count(keys in <resource>RequestBuilders, requests/<resource>/index.ts)
  == operations dispatched for that resource in Pulumi.node.ts
```

No test enforces this. A single drift is a defect.

## Layered architecture map

- `nodes/Pulumi/Pulumi.node.ts` — class `Pulumi implements INodeType`.
  - `nodeProperties` = `authentication` + `resource` selectors, then spreads
    `...organizationDescription, ...userDescription, ...stackDescription,
...stackTagDescription, ...stackConfigDescription`.
  - `resourceRequestBuilders: Record<string, Record<string, PulumiRequestBuilder>>`
    maps each resource value to its own registry (dispatch is per resource, so an
    operation value of one resource can never reach another resource's builder).
  - `resourceLabels: Record<string, string>` holds the singular display labels
    (`Organization`, `User`, `Stack`, `Stack Tag`, `Stack Config`).
  - `asNodeError(node, error, itemIndex)` passes `NodeApiError`/`NodeOperationError`
    through and wraps everything else.
  - `LIST_OPERATIONS: Record<string, { listKey, pageSize }>` — the only paginated
    operations: `user:listStacks` (`stacks`, pageSize true) and
    `organization:listMembers` (`members`, pageSize false).
  - `fetchPaginatedList(...)` — continuation-token pagination: keeps requesting with
    `continuationToken`, sends `maxResults` only when `pageSize` is true and Return All
    is off, caps pages at `MAX_PAGINATION_PAGES` (1000), fails on a repeated token,
    honours `limit` exactly, validates the `listKey` array and each entry.
  - `singleResponseItems(...)` — `undefined`/`null`/`''` (a `204`) becomes
    `[{ success: true }]`; a plain object is returned as-is; anything else is rejected.
  - `continueOnFailOutput(error)` — keeps the API body from the error context next to
    an `{ error: ... }` message (message always wins).
  - `execute()`: reads `resource`/`operation`, resolves the builder, dispatches
    paginated ops via `LIST_OPERATIONS` else sends the `PulumiRequest` through
    `pulumiApiRequest`; honours `continueOnFail()`.
- `nodes/Pulumi/descriptions/` — flat: `OrganizationDescription.ts`,
  `UserDescription.ts`, `StackDescription.ts`, `StackTagDescription.ts`,
  `StackConfigDescription.ts`; `index.ts` is the barrel. Each exports a
  `<resource>Description` array. No sibling field modules and no
  `parameterCollections.ts` — the node is version 1 only, with no v1/v2 optional
  grouping. Optional parameters are plain `collection` / `fixedCollection` fields
  inside the resource description (`filters`, `tags`, `teams`, `state`, `features`).
- `nodes/Pulumi/requests/` — one `<operation>.ts` per operation;
  `<resource>/index.ts` exports `<resource>RequestBuilders`; `requests/index.ts` is the
  barrel; `requests/types.ts` defines `PulumiRequest`
  (`{ method, path, qs?, body? }`) and `PulumiRequestBuilder`
  (`(this: IExecuteFunctions, itemIndex: number) => Promise<PulumiRequest>`).
- `nodes/Pulumi/shared/` — `apiRequest.ts` (`pulumiApiRequest`, the single transport:
  auth via credential or OAuth2 exchange, `returnFullResponse` +
  `ignoreHttpStatusErrors`, `204` → `undefined`, error mapping),
  `parameterParsing.ts` (`readRequiredString`, `readOptionalString`, `readBoolean`,
  `readPositiveInteger`, `parseJsonParameter`, `readJsonParameter`, `readTagEntries`,
  `readOrganizationBasePath`, `readStackBasePath` — all user values pass through
  `encodeURIComponent`).
- `nodes/Pulumi/errors/` — `index.ts`, `mapApiError.ts`
  (`mapPulumiApiError`, `mapPulumiHttpError`, `sanitizeMessage`, `describeHttpStatus`).
- `nodes/Pulumi/constants.ts` — `PULUMI_CREDENTIAL_TYPE`, `PULUMI_OAUTH2_CREDENTIAL_TYPE`,
  `DEFAULT_PULUMI_API_URL = 'https://api.pulumi.com'`, `REQUEST_TIMEOUT_MS = 30_000`,
  `DEFAULT_LIST_LIMIT = 50`, `MAX_PAGINATION_PAGES = 1_000`.
- `nodes/Pulumi/Pulumi.node.json` — codex metadata: categories `["Development",
"Utility"]`, aliases, documentation URLs.

## Transport invariant

Every Pulumi API call goes through `pulumiApiRequest(ctx, method, path, options,
itemIndex)` in `shared/apiRequest.ts`. Never call `ctx.helpers.httpRequest` /
`httpRequestWithAuthentication` anywhere else — authentication, the OAuth2 exchange,
the `Accept`/`Content-Type` headers, the timeout and the error surface exist exactly
once, there. The OAuth2 exchange's own `httpRequest` lives inside `apiRequest.ts`, so
it is part of the transport, not a bypass.

Behaviour (authoritative; re-read `shared/apiRequest.ts` before quoting details):

- Access-token mode: the credential's generic `authenticate` supplies
  `Authorization: token <token>` plus `Accept: application/vnd.pulumi+8` and
  `Content-Type: application/json`; the transport never reads or rewrites the token.
- OAuth2 mode: the transport calls `POST {baseUrl}/api/oauth/token` (RFC 8693 token
  exchange) with `grant_type`, `audience: urn:pulumi:org:<org>`, `subject_token`,
  `subject_token_type`, `requested_token_type` (plus optional `scope`, `expiration`),
  then authenticates the request with the issued access token. Runs on **every**
  request — including every page of a paginated list.
- A `2xx` returns the parsed body; `204` returns `undefined`; a failed response becomes
  a `NodeApiError` preserving the HTTP status, the Pulumi message, and the body
  (sanitized).
- **There is no retry policy and no `retrySafety` concept in this package.** Reads are
  single-attempt; `REQUEST_TIMEOUT_MS` caps a request. Do not search for a retry/rate-
  limit module — its absence is by design.

## Special execution cases

| Case                                                                   | Where                                                        | Behaviour                                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `user:listStacks`                                                      | `LIST_OPERATIONS` + `fetchPaginatedList` in `Pulumi.node.ts` | Continuation-token pagination (`stacks`, `pageSize: true` → `maxResults` when limited).  |
| `organization:listMembers`                                             | `LIST_OPERATIONS` + `fetchPaginatedList`                     | Continuation-token pagination (`members`, `pageSize: false` → no `maxResults`).          |
| `204` operations (stack delete, stack-tag writes, stack-config delete) | `singleResponseItems`                                        | `undefined` → `[{ success: true }]`.                                                     |
| Unknown resource                                                       | `execute()` guard                                            | `NodeOperationError` naming the unsupported resource.                                    |
| Unknown operation                                                      | `execute()` registry lookup                                  | `NodeOperationError` "…is not implemented yet" with `{ itemIndex }`.                     |
| Continue On Fail                                                       | `continueOnFailOutput`                                       | `{ error, ...apiBody }` item; the error message wins over a body field of the same name. |

## Config and CI

- `tsconfig.json`: `strict`, `noImplicitAny`, `noUnusedLocals`, `noImplicitReturns`,
  `strictNullChecks`, `commonjs`, `target: es2019`, `outDir: ./dist/`, declarations +
  sourcemaps; `include` covers `credentials/**`, `nodes/**`, `nodes/**/*.json`,
  `package.json` (no test tree is type-checked).
- `.prettierrc.js`: tabs (width 2), single quotes, semicolons, `trailingComma: 'all'`,
  `printWidth: 100`, `endOfLine: 'lf'`, `arrowParens: 'always'`. Scope Prettier checks
  to touched files; never reformat a file the task did not change.
- `.github/workflows/ci.yml` (working tree): PRs + pushes to `master`;
  `pnpm install --frozen-lockfile` → `pnpm run lint` → `pnpm run typecheck` →
  `pnpm run build`. There is no test job. Note: the committed initial state
  (`8b9b3a8`) ran `npm ci` on `main` without `typecheck`; the workflow files are part
  of the in-progress conversion and were modified in the working tree, so re-read them
  on every task and state which state you verified.
- `.github/workflows/publish.yml`: publishes to npm on `*.*.*` tags with provenance
  (`pnpm run release`).
- Default branch is `master`. Node.js ≥ 22.

## What this baseline does not prove

- That Pulumi accepts any endpoint or field. Only the pinned official reference proves
  that.
- That the descriptions match the builders. You must trace both.
- That a doc's counts or resource list match the code (they can lag — see D2).
- That lint/build/typecheck green implies contract correctness. It does not.

## Related references

- Layer build map: [`implementation-map.md`](implementation-map.md)
- Contract semantics: [`contracts-and-patterns.md`](contracts-and-patterns.md)
- Defect classes: [`defect-patterns.md`](defect-patterns.md)
- Verification counterpart skill: `../pulumi-resource-verification/SKILL.md`
