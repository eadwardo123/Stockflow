# Production deployment checklist

## Required configuration

Set these in the hosting provider's secret/environment settings, not in source control:

- `NODE_ENV=production`
- `PORT` to the port provided by the host
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USERNAME`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE`
- `SESSION_SECRET` to a long, unique random value
- `BACKUP_ENCRYPTION_KEY` to base64 for exactly 32 random bytes
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, and `MIDTRANS_MONTHLY_AMOUNT_IDR`
- `MIDTRANS_IS_PRODUCTION=true` only when both Midtrans keys are live credentials
- `TRUST_PROXY_HOPS` to the exact number of trusted reverse proxies, if applicable

The app refuses production startup if the database, session, billing, or backup
configuration is incomplete. Do not copy development or sandbox secrets into
production.

Generate independent secrets with:

```sh
openssl rand -hex 32
openssl rand -base64 32
```

Use the hex value for `SESSION_SECRET` and the base64 value for
`BACKUP_ENCRYPTION_KEY`.

## Database and network

- Use a dedicated MySQL account rather than `root`. App startup and workspace
  provisioning currently create/alter tables and databases, so grant only the
  required schema/table and database-creation privileges for your deployment.
- Keep MySQL private; only allow connections from the application host.
- Put the app behind HTTPS. Configure the reverse proxy for WebSocket upgrades
  so Socket.IO works, and set `TRUST_PROXY_HOPS` only for proxies you control.
- Configure the service to restart on failure and use `/health` for liveness and
  `/ready` for MySQL/session-store readiness.

## Billing checks

Follow [MIDTRANS_SETUP.md](./MIDTRANS_SETUP.md). Before launch, complete a
sandbox purchase and verify the webhook, recurring subscription creation,
workspace activation, and a failed/expired payment. Then switch to live
credentials and confirm the notification URL uses the production HTTPS domain.

## Backups and release checks

- The app writes encrypted backups under `BACKUP_DIR` (default: `backups`) on
  the server's filesystem and retains the latest seven per workspace. Use a
  persistent disk and copy backups to a separate private storage location; a
  server-local backup is not protection against server or disk loss.
- Keep `BACKUP_ENCRYPTION_KEY` separately and securely. Losing it makes backups
  unreadable.
- Test restoring a backup into a separate, non-production database before
  accepting customer records.
- Run `npm run check` for syntax and unit tests before each deployment.
- Verify `/health`, `/ready`, registration/login, stock receipt and deduction,
  journal/report totals, and backup restore in a staging environment.

## Display localization

Workspace settings offer English, Indonesian, Spanish, French, German, Malay,
and Vietnamese, along with IDR, USD, EUR, GBP, SGD, MYR, AUD, JPY, THB, VND,
and PHP. Currency selection changes formatting only; it does not convert
stored amounts. Navigation and workspace settings have initial translations;
some other screens still fall back to English.
