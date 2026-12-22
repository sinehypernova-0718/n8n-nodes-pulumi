# Implementation Map

The per-layer build map. For each layer: what to add, the pattern to follow, and what
breaks if it is missed. This is the write-side companion to the verification skill's
twelve-layer trace — every layer you build must be consistent with every other.

## L1 — Resource/operation selectors (`Pulumi.node.ts` + `<Resource>Description.ts`)

**Add.** In `Pulumi.node.ts`: an option entry in the `resource` selector
(`name` = title-cased label, `value` = lowercase singular), the spread
`...<resource>Description` in `nodeProperties`, the registry entry in
`resourceRequestBuilders`, and the label in `resourceLabels`. In the description file:
the `operation` selector listing **only implemented operations**, each with a unique
`value`, a `description` and an `action`, plus `noDataExpression: true` on both
selectors.

**Breaks if missed.** An operation shown without a registry key throws "…is not
implemented yet" at runtime; a registry key without an option is dead code; a missing
label degrades the not-implemented message; a plural or non-singular resource value
fails `node-param-resource-with-plural-option`.

## L2 — Editor fields (`descriptions/<Resource>Description.ts`)

**Add.** One `INodeProperties[]` per resource, operation fields grouped under
`// ---- <resource>:<operation> ----` banners. Every field repeats **both** keys in
`displayOptions.show`: `resource` **and** `operation`. Fields of one operation must
never be visible for another.

**Breaks if missed.** A field shown but never read (dead UI) or read but never shown
(a silent parameter) breaks the UI↔request contract; a field visible for the wrong
operation sends garbage or fails lint.

## L3 — Display conditions and collections (`displayOptions`, `returnAll`/`limit`)

**Add.** For optional fields of an operation, prefer a `collection` (`filters`),
a `fixedCollection` with `typeOptions.multipleValues` (`tags`), or `type: 'json'`
(`teams`, `state`, `deployment`, `features`). For a verified paginated list, add
`returnAll` (boolean, default `false`) and `limit` (number, gated by
`returnAll: [false]`). A field of a collection is read with `getNodeParameter(name,
itemIndex, {})` / `readTagEntries`.

**Breaks if missed.** A `limit` shown while `returnAll` is on confuses the UI and
drifts from `fetchPaginatedList`'s expectation; a collection key mismatch (e.g. the
description names a `tag` entry the builder reads under another key) silently drops
user input; JSON fields without `type: 'json'` can never hold structured data.

## L4 — Input validation (`shared/parameterParsing.ts`)

**Add.** Read required identifiers with `readRequiredString(ctx, itemIndex, name,
'Label')`, which throws `NodeOperationError` with `{ itemIndex }` when empty or
non-string. Use `readPositiveInteger` for `limit`-style values, `readJsonParameter`
(with `expected: 'object' | 'array'` and element-type checks) for JSON inputs,
`readTagEntries` for tag collections, `readBoolean` for booleans. Reuse
`readOrganizationBasePath` / `readStackBasePath` for encoded org/project/stack paths.
Add a new shared helper here only when several operations need the same validation or
path shape.

**Breaks if missed.** A required id enforced only by the API (instead of locally) fails
late and opaquely; an empty string sent to the API causes a 400/422; a JSON array of
strings accepted with non-string elements (e.g. `teams`) over-sends the body;
inconsistent validation across operations invites drift.

## L5 — Request builders (`requests/<resource>/<operation>.ts`)

**Add.** One pure function per operation with the `PulumiRequestBuilder` signature.
Return `{ method, path, qs?, body? }` with a **relative** path that starts with
`/api/`. Never call the transport or read credentials.

**Breaks if missed.** A builder touching `ctx.helpers.httpRequest` forks the transport
invariant (D6); a path with a full URL or a missing `/api/` prefix breaks
`buildRequestUrl` (D4); an invented default "fills" the body and drifts from the
contract (D2).

## L6 — Field contract / body (`builder reads` ↔ `PulumiRequest.body/qs`)

**Add.** Ensure the set of parameters the builder reads (`getNodeParameter` + `read*`
helpers) exactly equals the set of fields the description renders for that operation,
and that the `qs`/`body` keys it emits match the endpoint's documented query/body
parameter names. Apply the send/omit rules: unset optionals omitted (no empty strings
or lists), booleans sent only when on, JSON validated for shape and element type,
untouched collections absent.

**Breaks if missed.** An editor field missing from the request (shown-but-never-sent)
or a body key with no editor field (sent-but-never-shown) breaks the UI↔request
contract; create/update semantics swapped (e.g. sending `stackName` in the body of a
stack update) sends a request the API rejects.

## L7 — Exports/registration (`requests/<resource>/index.ts`, `requests/index.ts`)

**Add.** Export `<resource>RequestBuilders: Record<string, PulumiRequestBuilder>` from
`requests/<resource>/index.ts` (one entry per operation), and re-export the resource
barrel from `requests/index.ts`.

**Breaks if missed.** A registry key ≠ operation value means the description and the
dispatch disagree (D1); an unexported builder is silently unreachable from
`Pulumi.node.ts`, which imports only from `./requests`.

## L8 — Execution dispatch (`Pulumi.execute()`, `LIST_OPERATIONS`)

**Add.** Nothing new for a normal operation: dispatch is
`resourceRequestBuilders[resource][operation]` and the request goes through
`pulumiApiRequest`. Only add special handling when the verified contract requires it:
a continuation-token list gets an entry in `LIST_OPERATIONS` (with `listKey` and
`pageSize`) and `returnAll`/`limit` description fields, and `fetchPaginatedList` does
the looping.

**Breaks if missed.** Inventing pagination for a single-response operation (D3);
special-casing an operation that needs none (and vice versa); a `listKey` that does not
match the reference's response array name breaks the paginated read.

## L9 — Transport/auth (`shared/apiRequest.ts`, `credentials/*.credentials.ts`)

**Add.** Nothing for a resource — the transport is shared. Confirm your builders go
through `pulumiApiRequest` and never read credentials.

**Breaks if missed.** A direct `helpers.httpRequest` call loses authentication, the
OAuth2 exchange, the headers, the timeout, and the error surface (D6); a builder
reading credentials leaks the token path into the request layer.

## L10 — Response handling (`singleResponseItems`, `fetchPaginatedList`)

**Add.** Keep the response shape as the API sends it. `singleResponseItems` already
turns a `204`/`undefined` into `{ success: true }`, returns a plain object as-is, and
rejects anything else; `fetchPaginatedList` already validates the `listKey` array and
each entry. A new operation that answers `204` needs no extra code.

**Breaks if missed.** Reshaping the response breaks workflows that rely on the raw
shape; misreading array vs object drops or mangles data.

## L11 — Errors/pagination (`errors/mapApiError.ts`, `asNodeError`, `fetchPaginatedList`)

**Add.** Only `NodeApiError` / `NodeOperationError` with `{ itemIndex }` are surfaced;
`asNodeError` wraps everything else. New builders throw `NodeOperationError` for local
validation; the transport maps API failures. There is **no retry policy** — do not add
one.

**Breaks if missed.** A raw error rethrown unchanged violates `require-node-api-error`;
a builder throwing a bare `Error` without `{ itemIndex }` degrades the editor error;
a retry module added on top of a single-attempt transport changes the package's
documented behaviour.

## L12 — Docs/tests/CI (`README.md`, `CHANGELOG.md`, `.github/workflows/*`)

**Add.** Update the README's feature/operation tables to match the new counts and
labels; add a CHANGELOG entry when behaviour changes; keep the codex metadata in
`Pulumi.node.json` in sync. There is no test suite — do not add one for a resource
change.

**Breaks if missed.** Counts/labels that disagree with the code mislead users (D2);
claiming test coverage that does not exist is a reportable falsehood; a gate reported
from a CI state you did not verify (committed `8b9b3a8` npm/`main` vs the working-tree
pnpm/`master`+typecheck) is a phantom gate (D9).

## Using this map

Start at L1, walk to L12, and at each layer read the existing pattern in a comparable
resource before writing yours. After L5/L6, reconcile the description's operation
values with the registry keys. After L12, run the gates (`typecheck`, `lint`, `build`)
and inspect the final diff. The full ordered checklist is
[`new-resource-checklist.md`](new-resource-checklist.md).
