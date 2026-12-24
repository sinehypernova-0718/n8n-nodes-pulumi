<p align="center">
  <img src="n8n-logo-black-accent.svg" width="200" alt="n8n" />
</p>

<h1 align="center">n8n-nodes-pulumi</h1>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="icons/pulumi.dark.svg" />
    <img src="icons/pulumi.svg" width="120" alt="Pulumi" />
  </picture>
</p>

<p align="center">
  A community-built <a href="https://www.pulumi.com/">Pulumi</a> integration for <a href="https://n8n.io/">n8n</a>.
</p>

<p align="center">
  <i>Automate Pulumi Cloud infrastructure workflows, from stacks to tags and configuration.</i>
</p>

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

**@sinehypernova-0718/n8n-nodes-pulumi** brings Pulumi Cloud REST API operations into n8n workflows, letting you work with Pulumi organizations, stacks, stack tags, and stack configuration through the workflow editor instead of manually constructing API requests.

## ✨ Features

- **Pulumi Cloud REST API integration** - interact with the Pulumi Cloud REST API directly from n8n workflows.
- **Access token authentication** - authorize API requests with a Pulumi Cloud access token sent as `Authorization: token <token>`.
- **Native n8n interface** - select resources, operations, and parameters through the workflow editor.
- **Organizations** - get an organization, get its metadata, and list its members (paginated).
- **User** - get the current user and list the stacks accessible to them (paginated, filterable).
- **Stacks** - create, get, delete, export, and import stacks, plus read outputs, latest resources, metadata, and the latest update.
- **Stack tags** - add, update, delete, and wholesale-replace the tags of a stack.
- **Stack configuration** - get, update, and delete the service-managed (ESC) configuration of a stack.
- **Explicit error surface** - one shared transport preserves the HTTP status, the Pulumi message, and the response body of failed requests, and distinguishes API, network, and local configuration errors.

## 📁 Repository Structure

```text
n8n-nodes-pulumi/
├── credentials/
│   └── PulumiApi.credentials.ts
├── icons/
│   ├── pulumi.svg       (official logo mark, light)
│   └── pulumi.dark.svg  (official logo mark, dark)
├── nodes/
│   └── Pulumi/
│       ├── Pulumi.node.ts
│       ├── Pulumi.node.json
│       ├── constants.ts
│       ├── descriptions/
│       │   ├── index.ts
│       │   ├── OrganizationDescription.ts
│       │   ├── StackConfigDescription.ts
│       │   ├── StackDescription.ts
│       │   ├── StackTagDescription.ts
│       │   └── UserDescription.ts
│       ├── errors/
│       │   ├── index.ts
│       │   └── mapApiError.ts
│       ├── requests/
│       │   ├── index.ts
│       │   ├── types.ts
│       │   ├── organization/
│       │   ├── stack/
│       │   ├── stackConfig/
│       │   ├── stackTag/
│       │   └── user/
│       └── shared/
│           ├── apiRequest.ts
│           └── parameterParsing.ts
├── .prettierignore
├── CHANGELOG.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── README.md
```

- `credentials/PulumiApi.credentials.ts` - the Pulumi Cloud access-token credential: access token plus the optional base URL of the API endpoint (Pulumi Cloud or self-hosted).
- `nodes/Pulumi/descriptions/` - editor-facing resource/operation definitions, one file per resource.
- `nodes/Pulumi/requests/<resource>/` - API request builders, one module per operation, resolved through explicit barrels.
- `nodes/Pulumi/shared/apiRequest.ts` - the single authenticated transport that shapes requests, handles `204` responses, and converts failures into n8n errors.
- `nodes/Pulumi/errors/mapApiError.ts` - maps API and network failures into `NodeApiError`/`NodeOperationError` without inventing undocumented Pulumi error codes.
- `nodes/Pulumi/Pulumi.node.ts` - defines the node and coordinates execution, pagination, and error handling.
- `icons/pulumi.svg` / `icons/pulumi.dark.svg` - the official Pulumi logo mark (colored logomark, theme-neutral), shipped in the official light and dark files. Used as the node and credential icon and for the README branding (with a `prefers-color-scheme` switch).

## 📦 Installation

1. In n8n, go to **Settings ➔ Community Nodes**.
2. Click **Install**.
3. Enter the package name: `@sinehypernova-0718/n8n-nodes-pulumi`.
4. Click **Install**.

The package name must match the published npm name. See the [n8n community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) for more details.

## ⚙️ Operations

The node provides an **Action** node with the following resources and operations. Endpoints follow the [Pulumi Cloud REST API](https://www.pulumi.com/docs/reference/cloud-rest-api/).

### Organization

| Operation    | Description                                     | Endpoint                           |
| ------------ | ----------------------------------------------- | ---------------------------------- |
| Get          | Get detailed information about an organization  | `GET /api/orgs/{orgName}`          |
| Get Metadata | Get the metadata of an organization             | `GET /api/orgs/{orgName}/metadata` |
| List Members | List the members of an organization (paginated) | `GET /api/orgs/{orgName}/members`  |

### User

| Operation        | Description                                                                  | Endpoint               |
| ---------------- | ---------------------------------------------------------------------------- | ---------------------- |
| Get Current User | Get the authenticated user's profile                                         | `GET /api/user`        |
| List Stacks      | List the stacks accessible to the authenticated user (paginated, filterable) | `GET /api/user/stacks` |

### Stack

| Operation            | Description                                                      | Endpoint                                                 |
| -------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| Create               | Create a new stack within a project                              | `POST /api/stacks/{orgName}/{projectName}`               |
| Get                  | Get detailed information about a stack                           | `GET /api/stacks/{orgName}/{projectName}/{stackName}`    |
| Delete               | Delete a stack (optionally forced)                               | `DELETE /api/stacks/{orgName}/{projectName}/{stackName}` |
| Export               | Export the current state of a stack                              | `GET .../export`                                         |
| Import               | Import a deployment state snapshot into a stack                  | `POST .../import`                                        |
| Get Outputs          | Get the outputs of a stack                                       | `GET .../outputs`                                        |
| Get Latest Resources | Get the resources managed by a stack from the most recent update | `GET .../resources/latest`                               |
| Get Latest Metadata  | Get the metadata of a stack                                      | `GET .../metadata`                                       |
| Get Latest Update    | Get the most recent update to a stack                            | `GET .../updates/latest`                                 |

### Stack Tag

| Operation   | Description                            | Endpoint                                                    |
| ----------- | -------------------------------------- | ----------------------------------------------------------- |
| Add         | Create a new tag on a stack            | `POST /api/stacks/{orgName}/{projectName}/{stackName}/tags` |
| Update      | Update the value of an existing tag    | `PATCH .../tags/{tagName}`                                  |
| Delete      | Remove a specific tag                  | `DELETE .../tags/{tagName}`                                 |
| Replace All | Replace all tags with the provided set | `PATCH .../tags`                                            |

### Stack Config

| Operation | Description                                         | Endpoint            |
| --------- | --------------------------------------------------- | ------------------- |
| Get       | Get the service-managed configuration of a stack    | `GET .../config`    |
| Update    | Update the service-managed configuration of a stack | `PUT .../config`    |
| Delete    | Remove the service-managed configuration of a stack | `DELETE .../config` |

## 🔐 Credentials

The Pulumi node authenticates against the Pulumi Cloud REST API with a Pulumi Cloud access token, sent as `Authorization: token <token>`, together with the `Accept: application/vnd.pulumi+8` and `Content-Type: application/json` headers required by the API.

### Prerequisites

Before configuring the credential, you need:

- A Pulumi Cloud account (or a self-hosted Pulumi Cloud installation).
- An access token created in Pulumi Cloud. Tokens are managed under **Settings ➔ Access Tokens** at [https://app.pulumi.com/account/tokens](https://app.pulumi.com/account/tokens). See the official [Pulumi access tokens documentation](https://www.pulumi.com/docs/administration/concepts/access-tokens/) for how they are created and scoped.

### Configure the credential

Create a Pulumi API credential in n8n and supply the values required by the credential configuration.

| Setting      | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access Token | The Pulumi Cloud access token. It is sent as `Authorization: token <token>`.                                                                                                                                                       |
| Base URL     | Base URL of the Pulumi Cloud REST API. Use `https://api.pulumi.com` for Pulumi Cloud, or the API endpoint of your self-hosted Pulumi Cloud instance (for example `https://api.pulumi.example.com`). A trailing slash is tolerated. |

The credential test calls `GET /api/user` against the configured base URL, so it verifies the token against the same instance your workflows will use. The test is read-only, and it reports whether a failure was caused by the token (401), by permissions (403), by a base URL that does not point at the API (404), or by an identity-provider outage or rate limit (429, 503, 504).

### Permissions and access

The token must be valid for the organization and stacks your workflows touch. Individual operations still follow the access control of the token in Pulumi Cloud: read operations need read access to the target resources, and write operations (create/delete/update) need the corresponding write permissions. Create the least privileged token that covers your workflows.

Keep access tokens private. Never paste a token into a workflow field, an n8n expression, or shared documentation.

## 🧩 Compatibility

- **Integration type**: n8n community node (Action).
- **Language**: TypeScript.
- **API**: Pulumi Cloud REST API (see the [official reference](https://www.pulumi.com/docs/reference/cloud-rest-api/)).
- **Authentication**: Pulumi Cloud access token (`Authorization: token <token>`).
- **Distribution**: npm.
- **Package manager**: pnpm.
- **Node version**: v22+.
- **Minimum n8n version**: 1.58.0 or later (Node API v1 with `usableAsTool`; community nodes are usable as AI tools by default since n8n 1.85.0).

## 🚀 Usage

1. Add the **Pulumi** node to a workflow.
2. Create or select a **Pulumi API** credential with your access token.
3. Choose a **Resource** and an **Operation**.
4. Fill in the required parameters (organization, project, and stack names as applicable).
5. Connect the output to the rest of the workflow.

For example, to create a stack:

1. Set **Resource** to `Stack` and **Operation** to `Create`.
2. Enter the **Organization Name** (e.g. `my-org`) and **Project Name** (e.g. `my-project`).
3. Enter the **Stack Name** (e.g. `production`).
4. Optionally add tags, an ESC environment reference, teams, or an initial state.
5. Run the workflow.

Operations that answer `204 No Content` (stack delete, stack tag write operations, and stack config delete) output `{ "success": true }`.

### Troubleshooting

- **HTTP 401**: the access token is missing, invalid, expired, or revoked. Create a new token at [https://app.pulumi.com/account/tokens](https://app.pulumi.com/account/tokens) and update the credential.
- **HTTP 403**: the token is valid but lacks permission for the operation or organization.
- **HTTP 404**: check the organization, project, stack, or tag names, and verify the **Base URL** points at the correct API endpoint.
- **HTTP 409**: a conflicting state, for example an update already in progress on a stack.
- **HTTP 429 / 503 / 504**: Pulumi or its identity provider is rate-limited or temporarily unavailable. Wait and retry.

## 🔧 Development

### Requirements

- [Node.js](https://nodejs.org/) v22 or higher.
- [pnpm](https://pnpm.io/) (pinned to `pnpm@12.4.2` through the `packageManager` field).
- [git](https://git-scm.com/).
- [Corepack](https://nodejs.org/api/corepack.html) (optional, to drive the pinned pnpm version).

### Setup

```bash
pnpm install
```

### Scripts

| Script                   | Description                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm run dev`           | Run n8n with the node in development mode (hot reload, needs Docker).                                                                                                                            |
| `pnpm run build`         | Compile the node and prepare it for distribution.                                                                                                                                                |
| `pnpm run build:watch`   | Compile the node continuously (`tsc --watch`).                                                                                                                                                   |
| `pnpm run typecheck`     | Type-check the project without emitting.                                                                                                                                                         |
| `pnpm run lint`          | Lint the project with the n8n node linter.                                                                                                                                                       |
| `pnpm run lint:fix`      | Lint and auto-fix issues.                                                                                                                                                                        |
| `pnpm run release`       | n8n's release command. In CI, publishes to npm with provenance. Locally it drives release-it, which expects the branch configured in `.release-it.json`.                                         |
| `pnpm run release:local` | Run release-it directly (uses `.release-it.json`): lints, builds, bumps the version, updates the changelog, creates the `v*.*.*` tag and GitHub release, and pushes — without publishing to npm. |

### Release process

1. Make sure you are on the `master` branch with a clean working tree.
2. Run `pnpm run release:local` — this lints, builds, bumps the version, updates the changelog, creates the `v*.*.*` tag and GitHub release, and pushes. The tag push triggers the `Publish` workflow, which publishes to npm with a provenance statement.

Publishing uses npm **Trusted Publishing via GitHub OIDC**: the `Publish` workflow exchanges the runner's OIDC token for a short-lived npm token, so no long-lived `NPM_TOKEN` secret is needed (npm CLI ≥ 11.5.1 and Node ≥ 22.14 in CI — pinned in the workflow). The only exception was the very first publish (`0.1.0`), because npm cannot create a brand-new package via OIDC; that one bootstrap publish used a one-time granular npm token configured as the `NPM_TOKEN` secret. Once the trusted publisher is attached on npmjs.com and OIDC publishing is verified, the secret is deleted and the workflow becomes OIDC-only. See the comments in `.github/workflows/publish.yml` for the one-time setup.

## 🔗 Resources

- [Pulumi Cloud REST API documentation](https://www.pulumi.com/docs/reference/cloud-rest-api/) - API endpoints, request parameters, and responses.
- [Pulumi access tokens documentation](https://www.pulumi.com/docs/administration/concepts/access-tokens/) - creating and managing access tokens.
- [Pulumi brand assets](https://brand.pulumi.com/) - official logo assets used for the node icon.
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes) - community node discovery and installation.
- [n8n community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) - installation instructions.
- [n8n documentation](https://docs.n8n.io/) - workflow creation and node configuration.
- [GitHub repository](https://github.com/sinehypernova-0718/n8n-nodes-pulumi) - source code, issues, and contributions.

## 📄 Version history

### v0.1.1

- ref: remove experimental OAuth2 credential type, API-only authentication supported

### v0.1.0

Initial release of `@sinehypernova-0718/n8n-nodes-pulumi`.

- Adds the Pulumi Cloud REST API **Action** node (`Pulumi`) with the `Organization`, `User`, `Stack`, `Stack Tag`, and `Stack Config` resources (21 operations).
- Adds the `Pulumi API` credential with access token authentication and an optional base URL for self-hosted Pulumi Cloud instances.
- Adds continuation-token pagination with a Return All / Limit toggle for the list operations, a shared authenticated transport, and an error mapper that preserves the HTTP status, the Pulumi message, and the response body without inventing undocumented error codes.
- Migrates the repository to pnpm exclusively.

## 📝 License

[MIT](LICENSE.md)

---

_This is an independent community project and is not an official Pulumi or n8n product._
