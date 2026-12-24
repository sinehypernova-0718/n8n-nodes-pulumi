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
- **D8 — Credential/secret leakage.** Token reaching errors, logs,
  output, or the `continueOnFail` body; sanitization bypassed.
- **D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates.** CI runs
  **npm** lint+build on **`main`**; the repo is pnpm-managed and the default branch is
  **`master`**; `typecheck` exists in `package.json` but CI does not run it; no `test`
  script exists.
- **D10 — Required-field enforcement drift.** Required fields (org/project/stack/tag
  names, `environment`, `deployment`) enforced locally via `readRequiredString`, not
  left to the API; empty strings never sent.
- **D11 — Cross-field validation omission.** E.g. `listUserStacks`' Tag Value filter
  requires Tag Name; dropping such a check sends a request the API rejects.
- **D12 — Auth mode drift.** Node now only supports access-token authentication;
  claiming OAuth2 exchange mode or referring to `pulumiOAuth2Api` credential is a
  finding.
