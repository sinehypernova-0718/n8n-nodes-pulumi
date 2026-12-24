## Verification Matrix

For every operation, verify each cell against the hierarchy above (full worksheet in
[`references/codebase-baseline.md`](references/codebase-baseline.md)):

- HTTP method and exact path relative to the credential base URL; path params via
  `encodeURIComponent` (`readOrganizationBasePath` / `readStackBasePath`, tag names
  inline); query/body keys; required headers (`Accept: application/vnd.pulumi+8`,
  `Content-Type: application/json` when a body exists).
- Required vs optional; enums (e.g. member `type`); types; defaults; constraints
  (positive integers, JSON-array-of-strings teams/features, JSON-object
  deployment/state).
- Response shape and status codes (`204 No Content` → `{ success: true }`); auth
  (access token); pagination (continuation token); version-specific
  behaviour; side effects and destructiveness (delete/force, `replaceAll` tags).
- Grid reference: one row per operation.

### Auth verification cell

| Operation | Auth mode (access token) | Notes              |
| --------- | ------------------------ | ------------------ |
| All ops   | access token only        | No OAuth2 exchange |
