# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-12-18

### Added

- Initial release of `@sinehypernova-0718/n8n-nodes-pulumi`.
- Pulumi Cloud REST API **Action** node (`Pulumi`) with the `Organization`, `User`, `Stack`, `Stack Tag`, and `Stack Config` resources (21 operations):
  - Organization: Get, Get Metadata, List Members.
  - User: Get Current User, List Stacks.
  - Stack: Create, Get, Delete, Export, Import, Get Outputs, Get Latest Resources, Get Latest Metadata, Get Latest Update.
  - Stack Tag: Add, Update, Delete, Replace All.
  - Stack Config: Get, Update, Delete.
- `Pulumi API` credential with access token authentication (`Authorization: token <token>`), the required `Accept: application/vnd.pulumi+8` / `Content-Type: application/json` headers, an optional base URL for self-hosted Pulumi Cloud instances, and a `GET /api/user` credential test.
- `Pulumi OAuth2 API` credential (experimental) that exchanges an OIDC identity token for a short-lived Pulumi access token on every request via the official OAuth token exchange endpoint.
- Continuation-token pagination with a Return All / Limit toggle for the list operations.
- Shared authenticated transport and error mapper that preserve the HTTP status, the Pulumi message, and the response body, and distinguish API, network, and local configuration errors.
- Official Pulumi logo mark as the node and credential icon (light/dark variants).
- Repository migrated to pnpm exclusively.
