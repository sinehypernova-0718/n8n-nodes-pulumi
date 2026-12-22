# New or Extended Resource Checklist

Use this checklist for a new Pulumi resource or a set of operations that completes an
existing resource. Follow `AGENTS.md` for approval gates and exact conventions; this
checklist is an implementation map, not a substitute for inspecting the live patterns.

Related depth: [`codebase-baseline.md`](codebase-baseline.md) (tree/symbols/gates),
[`implementation-map.md`](implementation-map.md) (per-layer build map),
[`contracts-and-patterns.md`](contracts-and-patterns.md) (request-builder contract,
optional-field semantics, pagination, errors),
[`defect-patterns.md`](defect-patterns.md) (what goes wrong),
[`mcp-methodology.md`](mcp-methodology.md) (connector usage).

## 1. Investigate and plan

- [ ] Check `git status` and preserve existing user changes.
- [ ] Inspect `nodes/Pulumi/Pulumi.node.ts`, a comparable resource description and
      request registry (e.g. `StackDescription.ts` + `requests/stack/index.ts`).
- [ ] For every requested operation, fetch the official Pulumi Cloud REST API reference
      page at a **pinned URL with the date checked** and record: method, relative path
      (starts with `/api/`), path/query/body parameters, requiredness, enum values, API
      defaults, constraints, response shape, status codes (including `204`), and
      whether the endpoint paginates with a continuation token.
- [ ] Identify destructive effects, empty-body responses, pagination, cross-field
      constraints, and any operation-specific response handling from evidence.
- [ ] Present the required evidence-based plan and wait for explicit approval before
      editing, as required by `AGENTS.md`. Mark reference/code conflicts UNRESOLVED.

## 2. Define the editor contract

- [ ] Add only API-documented fields. Keep every field scoped to both its resource and
      operation (`displayOptions.show` with `resource` **and** `operation`).
- [ ] Put the operation selector and all operation fields in the resource's flat
      description file under `nodes/Pulumi/descriptions/<Resource>Description.ts`;
      follow the existing `// ---- <resource>:<operation> ----` banner convention.
- [ ] List only implemented operations in the operation selector. Give every operation
      option an `action` and keep selector values aligned with request registry keys.
- [ ] Keep required identifiers (org/project/stack/tag names, `environment`,
      `deployment`) as top-level fields with `required: true` and the established
      parameter names (`orgName`, `projectName`, `stackName`, `tagName`, `value`, …).
- [ ] Group optional parameters with the established patterns: `type: 'collection'`
      (`filters`), `type: 'fixedCollection'` with `typeOptions.multipleValues` (`tags`),
      `type: 'json'` for JSON object/array inputs (`teams`, `state`, `deployment`,
      `features`). A collection default is an object.
- [ ] For a list operation that the verified contract paginates, add the `returnAll`
      boolean (default `false`) and a `limit` number shown only when
      `returnAll: [false]` (default `DEFAULT_LIST_LIMIT`); do not add pagination fields
      to any other operation.
- [ ] For destructive operations, state the effect in the operation description and
      make data removal an explicit choice (e.g. `Force` on stack delete,
      `Replace All` on tags, stack-config `Delete`).
- [ ] Follow the n8n description lint rules (see `contracts-and-patterns.md`):
      title-cased display names, "Whether" for booleans, descriptions that do not
      merely repeat the display name, `noDataExpression: true` on the operation
      selector, five-or-more options alphabetised.

## 3. Add request builders and exports

- [ ] Create one `requests/<resource>/<operation>.ts` builder per operation with the
      project `PulumiRequestBuilder` signature
      (`(this: IExecuteFunctions, itemIndex: number) => Promise<PulumiRequest>`).
- [ ] Read parameters with the established `read*` helpers from
      `shared/parameterParsing.ts` (`readRequiredString`, `readOptionalString`,
      `readBoolean`, `readPositiveInteger`, `readJsonParameter`, `readTagEntries`).
      Validate required identifiers and cross-field constraints locally with
      `NodeOperationError` and `{ itemIndex }`.
- [ ] Return a path relative to the credential base URL, starting with `/api/` and
      never containing a full URL; encode user-provided path segments with
      `readOrganizationBasePath` / `readStackBasePath` or inline
      `encodeURIComponent` (tag names).
- [ ] Build query and body keys exactly as documented. Omit unset optional values and
      preserve the documented response without reshaping it. Booleans are sent only
      when on; JSON parameters are validated for shape and element type.
- [ ] Never call the transport or read credentials in a builder; every request is sent
      by the node through `pulumiApiRequest`.
- [ ] Register and export every builder from `requests/<resource>/index.ts` and
      `requests/index.ts`.

## 4. Wire descriptions and dispatch

- [ ] Export the resource description from `descriptions/index.ts`.
- [ ] Add the resource to the `resource` selector in `Pulumi.node.ts` (title-cased
      `name`, lowercase singular `value`) and include its description fields in
      `nodeProperties`.
- [ ] Add the resource request-builder registry to `resourceRequestBuilders` and its
      singular display label to `resourceLabels`.
- [ ] If the verified endpoint paginates with a continuation token, add the operation
      to `LIST_OPERATIONS` (with its `listKey` and `pageSize`) and add the
      `returnAll`/`limit` fields to the description; `fetchPaginatedList` handles the
      loop. For every other operation, add no pagination handling.
- [ ] Confirm `continueOnFail()` and the node's `asNodeError` / `NodeApiError` /
      `NodeOperationError` handling still apply to the new dispatch path — a normal
      operation needs no change, because dispatch is registry-driven.

## 5. Verify and review

- [ ] Compare each built request's method, path, query keys, and body keys with the
      verified API contract (run a compiled builder where behaviour is in doubt).
- [ ] Compare the rendered description fields with the fields the builder reads and
      sends; confirm no field leaks into another operation.
- [ ] Confirm the description's operation values and request registry keys are the
      same set (report all three counts: description options, registry keys, dispatch).
- [ ] Run the checks required by `AGENTS.md`: for resource, description, or request
      changes this includes `pnpm run typecheck`, `pnpm run lint` and `pnpm run build`.
      The working-tree CI runs pnpm on `master` with typecheck; the committed
      `8b9b3a8` state ran npm on `main` without it — report which state you verified.
- [ ] Run a Prettier check on changed files if formatting was touched. Do not reformat
      unrelated files to satisfy a repository-wide check.
- [ ] Do not add a test framework: the package has no test suite or test script. If a
      focused verification cannot be performed, report that limitation instead of
      claiming success.
- [ ] Inspect `git diff` and `git status`; confirm only the approved files changed and
      report actual commands and results.
