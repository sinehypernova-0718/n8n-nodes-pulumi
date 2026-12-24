Preserve the project invariants (details in
[`references/contracts-and-patterns.md`](references/contracts-and-patterns.md)):

- A builder describes a `PulumiRequest`; it does not read credentials or call HTTP. All
  API traffic goes through `pulumiApiRequest` with access-token authentication.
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
- No OAuth2 token-exchange mode exists in this implementation.
