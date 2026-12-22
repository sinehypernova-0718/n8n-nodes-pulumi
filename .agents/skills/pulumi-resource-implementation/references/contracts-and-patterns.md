# Contracts and Patterns

The binding semantics of a Pulumi node implementation: the request-builder contract,
the optional-field rules, pagination, response handling, auth, errors, and how to
report what you built. `AGENTS.md` is authoritative for conventions; this file is the
implementation-specific reading of them.

## The request builder

- One file per operation: `requests/<resource>/<operation>.ts`, exporting
  `export async function <verb><Resource>Request(this: IExecuteFunctions,
itemIndex: number): Promise<PulumiRequest>`.
- `PulumiRequest` is `{ method, path, qs?, body? }` (`requests/types.ts`). A builder
  **describes** the request and **never** calls the transport or reads credentials;
  the node sends it through `pulumiApiRequest`.
- Parameters are read with the `read*` helpers from `shared/parameterParsing.ts`
  (`readRequiredString`, `readOptionalString`, `readBoolean`, `readPositiveInteger`,
  `readJsonParameter`, `readTagEntries`) or `getNodeParameter(name, itemIndex, default)`.
- `qs`/`body` are omitted entirely when the endpoint takes none. A `qs` object with no
  keys is not attached.
- The response is returned as the API sends it. Do not reshape it and do not invent a
  response schema.

## Path and URL construction

- `PulumiRequest.path` is **relative to the credential base URL** and starts with
  `/api/` (`requests/types.ts` documents this). `buildRequestUrl` joins
  `${baseUrl}/${path}` after stripping leading slashes. A path carrying a full URL, a
  missing prefix, or a trailing resource-style segment double-prefixes or 404s at
  runtime (D4).
- User-provided identifiers become path segments through `encodeURIComponent`:
  `readOrganizationBasePath` (`/api/orgs/{orgName}`) and `readStackBasePath`
  (`/api/stacks/{orgName}/{projectName}/{stackName}`) in `shared/parameterParsing.ts`;
  tag names are encoded inline (`/tags/${encodeURIComponent(tagName)}`). Never raw-
  interpolate a user value (D5).

## Optional-field semantics (binding)

- A field is sent only when the user set it: a text field when it is not empty, a list
  when it has entries, a number when it is a number.
- A **boolean** is sent when it is switched on (`readBoolean`). There are no
  API-default-`true` booleans in this package's contract today; if the reference
  documents one, record the API default in the plan and implement the send rule that
  lets the user turn the feature off explicitly.
- A JSON parameter (`type: 'json'`) is validated for shape and element type:
  `readJsonParameter(..., { expected: 'object' | 'array' })` rejects non-objects/
  non-arrays, and element-type checks are applied where the API constrains them
  (`teams` and `features` must be arrays of strings).
- A `fixedCollection` of tags is read with `readTagEntries`, which yields an object
  mapping tag name → value and rejects malformed/duplicate entries. An empty
  collection yields an empty object, so callers can distinguish "no tags" from "tags
  were removed" (relevant for `replaceAll`).
- An untouched `collection`/`fixedCollection` is absent from the request, and the API
  applies its own default.
- Never send an empty string, an empty list, or an invented default to "fill" the
  body. For `PUT`/`PATCH` updates, send exactly the fields the endpoint accepts —
  there are no three-state selectors in this package; a field the update leaves out
  keeps the resource's current value by API semantics.
- A destructive operation states its effect in the operation description and makes
  data removal an explicit choice: stack delete has a `Force` toggle, stack-tag
  `replaceAll` replaces the complete tag set by design, stack-config `delete` removes
  the service-managed configuration. Never let data removal be the side effect of an
  empty input.

## Pagination (binding)

- Pagination is endpoint-specific. The Pulumi list endpoints paginate with an opaque
  **continuation token** in the response (`continuationToken`) and accept a
  `continuationToken` query parameter.
- A paginated operation is registered in `LIST_OPERATIONS` in `Pulumi.node.ts` with
  `{ listKey, pageSize }`: `listKey` is the response array the loop iterates
  (`stacks` for `user:listStacks`, `members` for `organization:listMembers`), and
  `pageSize` says whether the endpoint honours a `maxResults` query parameter
  (`true` → `maxResults` is sent when Return All is off; `false` → never).
- `fetchPaginatedList` owns the loop: sequential requests, `continuationToken` echoed
  page by page, `maxResults` sized to the remaining results, termination when the
  token is absent/empty or repeated, a `MAX_PAGINATION_PAGES` (1000) safety cap, exact
  `limit` honouring, and loud `NodeOperationError`s for invalid responses. Do not
  write a per-endpoint loop in a builder.
- The description of a paginated operation exposes `returnAll` (boolean, default
  `false`) and `limit` (number, default `DEFAULT_LIST_LIMIT`, shown only when
  `returnAll: [false]`). No other operation gets pagination fields (D3).
- The builder of a paginated operation builds the first-page request only — filters,
  `type` etc. — and does **not** read `returnAll`/`limit` itself (the node does, in
  `execute()`).

## Response handling

- The transport returns the parsed body for `2xx` and `undefined` for `204 No Content`.
- `singleResponseItems` turns `undefined`/`null`/`''` into `[{ success: true }]`,
  returns a plain object as-is, and rejects anything else with a `NodeOperationError`
  naming the operation. Operations that answer `204` (stack delete, stack-tag writes,
  stack-config delete) therefore produce `{ success: true }` with no extra code.
- `fetchPaginatedList` validates that the response is a plain object carrying the
  `listKey` array and that every entry is a plain object.

## Authentication (binding)

- Access-token mode: the `pulumiApi` credential's generic `authenticate` supplies
  `Authorization: token <token>`, `Accept: application/vnd.pulumi+8` and
  `Content-Type: application/json`. The transport never reads or rewrites the token.
- OAuth2 mode (experimental): the transport exchanges the OIDC `subjectToken` for a
  short-lived access token on **every** request (`POST /api/oauth/token`, RFC 8693)
  and authenticates with the issued token. The exchange runs for every page of a
  paginated list. The subject token must never be logged, echoed into errors, or
  included in output.
- A new resource never adds its own authentication path; both modes are entirely
  owned by `shared/apiRequest.ts`.

## Errors

- Local validation failures throw `new NodeOperationError(this.getNode(), '<Sentence-
cased message>', { itemIndex })`. Required identifiers use `readRequiredString`,
  which produces a "…is required" message with a description.
- API failures are mapped by the transport/error mapper into `NodeApiError` that
  preserves the HTTP status, the Pulumi message, and the response body; network
  failures keep the transport code as metadata. `asNodeError` passes both through and
  wraps everything else.
- `continueOnFail()` is honoured by `execute()`; `continueOnFailOutput` keeps the API
  body from the error context next to `{ error: ... }` (the message always wins over a
  body field of the same name).
- `sanitizeMessage` (`errors/mapApiError.ts`) strips credential-looking strings from
  error messages. Never bypass it or interpolate a secret into an error/description.

## n8n node lint rules (binding)

`pnpm run lint` runs `eslint-plugin-n8n-nodes-base` and
`@n8n/eslint-plugin-community-nodes`. Non-negotiable highlights:

- Description rules: single-sentence descriptions have **no** final period;
  multi-sentence ones **must**; booleans start with "Whether"; descriptions start
  uppercase; a description must not merely repeat its display name.
- Display names and option names are title-cased (`node-param-display-name-miscased`);
  the resource label is singular (`node-param-resource-with-plural-option`).
- Five or more options/collection items are alphabetised by name.
- An options parameter's default is one of its options — add an explicit "none" option
  for an unset value.
- A collection default is an object; collection items carry no `required`.
- Every operation option has an `action`.
- Selectors have `noDataExpression: true`.
- `execute()` handles `continueOnFail` and throws only `NodeApiError` /
  `NodeOperationError` with `{ itemIndex }`; a caught error is never re-thrown
  unchanged.
- `no-hardcoded-secrets`: a variable whose name looks like a secret must not be
  assigned a literal — rename the identifier.

## Code conventions

- Prettier owns formatting: tabs (width 2), single quotes, semicolons,
  `trailingComma: 'all'`, `printWidth: 100`. `pnpm run lint:fix` is safe. Scope
  Prettier checks to touched files.
- Named exports only; `import type` for types. Export every builder and registry
  symbol from its module; the node imports only from `./requests` and `./descriptions`.
- Every exported builder/helper carries a JSDoc block naming the endpoint it builds
  (e.g. "The request for `POST /api/stacks/{orgName}/{projectName}`") and its
  behaviour notes — follow the existing files.
- Node parameter names are camelCase and equal the API query/body key where the API
  uses the same spelling (`orgName`, `projectName`, `stackName`, `environment`,
  `force`, `includeSuspended`, `type`, `tagName`, `value`, `readingUpdateID`,
  `returnAll`, `limit`); the repo keeps that one-to-one mapping rather than inventing
  display-only names.

## Reporting rules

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

Rules:

1. Cite file + symbol for every code claim; cite the reference URL + date for every API
   claim.
2. State explicitly what you did **not** verify.
3. Never assert "no issues" without naming what you inspected and ran.
4. A check you did not run is **not run** with the reason — never "passed". In
   particular, there is no `test` script; claiming "tests pass" is always false.
5. Distinguish a confirmed gap from an unverified contract area and an accepted
   limitation (e.g. the deprecated `secretsProvider`/`encryptedKey`/`encryptionSalt`
   stack-config fields intentionally not exposed).
6. Do not propose a rewrite when a minimal correction is enough.
7. Keep the approval gate intact: report after implementing only the approved scope.

## Anti-patterns

- Inventing an endpoint/field/default from another resource or the node's own builder
  (D2).
- Adding a retry module to a deliberately single-attempt transport.
- Shipped code with an UNRESOLVED reference/code conflict picked silently.
- Claiming coverage that does not exist (D9/D10).
- Reformatting files the task did not change.
- Bypassing `pulumiApiRequest` or sanitization (D6/D10).

## Related references

- Baseline and symbols: [`codebase-baseline.md`](codebase-baseline.md)
- Layer build map: [`implementation-map.md`](implementation-map.md)
- Defect classes: [`defect-patterns.md`](defect-patterns.md)
- Ordered checklist: [`new-resource-checklist.md`](new-resource-checklist.md)
