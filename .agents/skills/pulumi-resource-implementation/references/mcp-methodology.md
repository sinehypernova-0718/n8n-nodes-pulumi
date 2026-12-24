## Connector-assisted methodology (incl. sequential thinking)

Pick one server per job; add a second only when it adds information. Cross-check —
never ask another agent "is it correct?" instead of reading code and contract.
Recipes: [`references/mcp-methodology.md`](references/mcp-methodology.md).

- **Sequential thinking** — structure the work (contract → plan → implement → verify →
  report), one thought per phase, explicit revisions when evidence contradicts an
  assumption. Never a substitute for reading sources.
- **Serena** — symbols/references/diagnostics, memories for orientation only. **fff** —
  indexed content/file search; results are pointers, not proof. **git** — local status/
  diff/log. **GitHub** — this repo's issues/PRs only (there is no public upstream Pulumi
  source repo). **Exa/Firecrawl** — docs discovery/extraction from `pulumi.com`.
  **Context7** — `n8n-workflow` API. **Playwright** — only real-browser UI checks.
  **Context-mode** — only bulky-payload aggregation.

Tool availability is session-dependent: discover namespaces with Code Mode `search()`
before relying on them; fall back to native tools (`rg`, `fd`, shell `git`, reads) when
absent, and record which path you used.

## auth/scope requirements

This node now supports only access-token authentication. The transport reads the
access token from the `PulumiApi` credential and sends it as
`Authorization: token <token>` plus `Accept: application/vnd.pulumi+8` and
`Content-Type: application/json` headers. There is no OAuth2 token exchange mode.

## MCP usage per skill

- `pulumi-resource-verification`: Verifies operations against the official Pulumi Cloud
  REST API reference, checks auth mode, field contracts, pagination, error handling.
- `pulumi-resource-implementation`: Implements new resources/operations from the
  verified Pulumi Cloud REST API contract, builds request builders, editor
  descriptions, dispatches through `pulumiApiRequest` with access-token auth.
