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
- **D8 — Credential/secret leakage.** Token reaching errors, logs,
  output, or the `continueOnFail` body; sanitization bypassed.
- **D9 — "Lint/build green ⇒ correct", and phantom/mismatched gates.** CI proves types
  and style, not the contract; the workflow files are mid-conversion (the committed
  `8b9b3a8` state ran npm on `main` without `typecheck`; the working tree runs pnpm on
  `master` with it) — report which state you verified; there is no `test` script or
  test job in either.
- **D10 — Required-field enforcement drift.** Required fields (org/project/stack/tag
  names, `environment`, `deployment`) enforced locally via `read*` helpers, not left to
  the API; empty strings never sent.
- **D11 — Cross-field validation omission.** E.g. `listUserStacks`' Tag Value filter
  requires Tag Name; dropping such a check sends a request the API rejects.
- **D12 — Auth mode drift.** Node now only supports access-token authentication;
  implementing OAuth2 token-exchange mode or referring to `pulumiOAuth2Api` credential
  is a defect.
