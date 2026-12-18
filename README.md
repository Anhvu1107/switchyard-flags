# Switchyard

A feature flag console with deterministic rollouts, cohort previews and an evaluation API.

[Open live app](https://switchyard-flags.chatgpt-busi-6836.chatgpt.site/) · [CI results](https://github.com/Anhvu1107/switchyard-flags/actions/workflows/check.yml) · [Business rules](src/domain.ts) · [API tests](test/api.test.ts)

![Switchyard running with sample data](docs/preview.png)

## Check who gets a new feature

Set smart-search to 75%. Compare the users entering and leaving, inspect guest-19, then publish and restore the old rule. Download the published rules as JSON.

Sign in with ChatGPT to try the [live Switchyard workspace](https://switchyard-flags.chatgpt-busi-6836.chatgpt.site/). Each account has its own data in Cloudflare D1. Make a change and reload to verify it persists. **Reset sample** restores the initial workspace. Use synthetic data only.

[Cloud deployment and architecture](cloud/README.md) · [Worker API](cloud/server/service.ts) · [Database schema](cloud/drizzle/0000_workspace.sql)

## How it works

A flag-specific FNV-1a hash maps a UTF-8 user key into one of 10,000 buckets. Increasing exposure preserves the original cohort. A 200-user preview shows sampling variation. Publishing snapshots the previous rule for rollback.

Flag keys are preconfigured. The hash provides stable sampling only. Keep authorization and access control separate from flag evaluation. Restore points retain the most recent twelve rule changes.

### Engineering notes

Each flag hashes a user key into a stable bucket. As a threshold rises, existing users remain eligible. Draft calculations and published evaluations share the same function. The impact panel compares both versions on 200 synthetic keys.

The panel is a sample, so the count can differ from the configured percentage. Publishing is local to this workspace. The exported JSON contains only published flags.

## Run the standalone Fastify version locally

Use Node.js 24.2 or newer and npm. No external services or API keys are required.

```sh
git clone https://github.com/Anhvu1107/switchyard-flags.git
cd switchyard-flags
npm ci
npm run build
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). Set `PORT` or `DB_PATH` to override the defaults. The local database is `flags.db`. For a disposable session use `DB_PATH=:memory:`.

## Manage access on the local server

On first launch, use the private code printed by `npm start` to activate `admin`. Choose a 15–128 character passphrase within 30 minutes. Restart to replace an unused setup code. Use **Team** to invite a Viewer or Editor, change access and review the audit log.

The API requires a session. Viewers can read the workspace, Editors can commit changes and Admins can also inspect history and manage the team. The hosted version uses ChatGPT sign-in. Use **Team** there to grant Viewer or Editor access by workspace ID.

[Setup and HTTP headers](docs/ACCESS.md) · [Enforcement](shared/access.ts) · [Access tests](shared/testing/access-suite.ts) · [Load results](docs/LOAD.md)

<details>
<summary>Team management in the connected app</summary>

![Team and role controls](docs/team.png)

</details>

## Local API

The following routes describe the local Fastify server. Use an authenticated client for these examples. POST and PATCH requests require `X-Workspace: 1` and authenticated mutations require the session's `X-CSRF-Token`. Retry keys are scoped to the signed-in account. Only admins can read the history endpoint.


| Request                                                   | Result                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------ |
| GET `/api/flags`                                          | Latest state and version                                           |
| POST `/api/flags`                                         | Check the supplied version, apply a command and persist the result |
| GET `/api/flags/report`                                   | Computed effective exposure percentage by flag                     |
| GET `/api/flags/history`                                  | Latest 30 revisions, operation names and UTC timestamps            |
| GET `/api/flags/evaluate?flag=smart-search&user=guest-19` | Evaluate the published rollout for a user key                      |

Send the following JSON to `POST /api/flags` with `Content-Type: application/json` on a fresh database. Use the latest version from GET for later edits.

```json
{
  "version": 0,
  "action": {
    "type": "publish",
    "flag": {
      "key": "smart-search",
      "enabled": true,
      "percent": 50
    }
  }
}
```

[Fastify](shared/service.ts) validates input with Zod. Each write acquires a SQLite writer lock before checking the version. Malformed commands return 400, stale writes return 409 and rejected business rules return 422. A failure leaves the current revision intact.

[React](src/App.tsx) shares the TypeScript rules with the server. The connected UI checks for changes every five seconds while visible. The standalone browser demo uses local storage and cannot provide SQLite transaction guarantees.

### Another scenario

GET /api/flags/evaluate?flag=smart-search&user=guest-19 returns the published decision. Update the flag with the following action.

```json
{
  "type": "publish",
  "flag": {
    "key": "smart-search",
    "enabled": true,
    "percent": 75
  }
}
```

### Lost responses and concurrent edits

The [browser client](shared/workspace.ts) attaches an `Idempotency-Key` to a write. The server stores a fingerprint of the parsed payload and its committed version in the same transaction as the state. If the HTTP response disappears, the client retries once with the original key and payload. A replay returns the **latest** state plus `Idempotency-Replayed: true` and the original `Committed-Version`. Reusing a key with a different command returns 409. A rejected operation consumes no key.

For a manual check, send the first POST twice with the same version and `Idempotency-Key: test-run-001`. Inspect `GET /api/flags/history` and verify that the command appears once. When sending a new edit, use a fresh key and the latest version.

## Verification

Run `npm run test:smoke` for the CI workload. The [benchmark guide](docs/LOAD.md) gives the exact commands, measured latencies and limits for the full and multi-account workloads.

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:browser
```

The tests exercise the domain rules, competing updates, rollback and reopening a file-backed database. The browser check starts a temporary server and exercises the built UI at 1360 and 390 pixels. The connected check deliberately drops a successful POST response and verifies a single replay. The demo check corrupts one storage entry, reloads, then verifies that recovery preserves unrelated browser data.

Run `npm run demo` to produce `demo-dist/` independently of the connected build in `dist/`. Set `TEST_DEMO=1` when running `npm run test:browser` against the standalone build. Use `npm run dev:demo` for development. On browsers with the Web Locks API, tabs serialize local writes. Other browsers rely on a best-effort revision check.

## Standalone scope

This local workspace uses synthetic data. Each revision stores a complete snapshot for recovery and inspection. Before a wider rollout, address backup and retention policies, recovery for lost passwords, TLS termination and the cost of growing snapshot history.
