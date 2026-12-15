# Cloudflare Web Push pilot

See the [private pilot checklist](../docs/phone-pilot.md) before using the
historical rollout notes below. Use the private build only. Never edit the
public push-config.js or weaken its disabled assertion. Verify the live
binding and run check.sql read-only first. Use a dedicated HTTPS origin outside GitHub Pages. No deployment or secret rotation is authorized.

Run from this directory with Node 24. Use `npm ci --ignore-scripts && npm test`.
Check the bundle with `npx wrangler@4 deploy -c wrangler.example.jsonc --dry-run`.
Deploy with Wrangler from the checkout because the bundle imports the shared
policy from ../push-server. Do not paste worker.mjs alone into the dashboard.

Read the [shared contract](../docs/architecture.md) and [security gates](../SECURITY.md)
before planning deployment. The existing schema supports ongoing registrations.
Old cleanup code would delete them. Do not run it against the updated database.

## Rollout after review and authorization

1. Verify the existing Worker, dedicated D1 binding DB, routes, variables and
   secrets. Copy wrangler.example.jsonc to ignored wrangler.jsonc, replacing
   the sample identifiers with the existing resources and preserving their
   settings. Set APP_ORIGIN to the exact HTTPS origin without a path.
2. Apply schema.sql to that database using
   `npx wrangler@4 d1 execute DB --remote --file schema.sql`. Both tables
   and their indexes use IF NOT EXISTS. Verify the schema before activation.
3. Set Worker secrets with Wrangler secret put. Use independently generated
   random 32-byte base64url values for PILOT_CODE and RATE_SECRET. Provide
   VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY from the same Web Push key pair,
   plus a valid VAPID_SUBJECT contact URI. Never commit secrets or log bodies,
   push endpoints or tokens. Keep RATE_SECRET available for deletion.
4. Deploy with PUSH_ENABLED set to the string false and verify GET / and
   the minute cron. Then enable the private pilot with the string true and
   redeploy. Verify /config with the configured Origin. The health response
   reports configuration only. It cannot verify provider delivery.
5. For the authorized phone only, use the lab build with BL_PUSH_ORIGIN
   and a dedicated private host. Leave public configuration disabled.
   Check the end-to-end workflow and cleanup with the participant.

## Limits and privacy

PILOT_DEVICE_LIMIT defaults to one for new registrations. Leave it at one.
The supported range is 1–15. Lowering it does not remove prior subscriptions.
The cron still handles up to 15 devices. Verify exclusive use before deployment.
Each write route permits ten attempts per IP per UTC minute. D1 stores only
a keyed digest of the IP, route and window for throttling. Keep cron running
to purge counters and expired subscriptions even when sending is paused.
Restrict access to D1 and review provider retention including backups.

The client generates a random deletion token. Its SHA-256 digest identifies
the row. A pilot code alone cannot replace another token's endpoint. Only
subscription data, language, local times, quiet hours, zone, duration, optional expiry, pause and delivery state
are stored. The browser must resubmit after a timezone change.

Delivery is best effort. Each local minute is claimed before sending, with
no replay after a transient failure or clock rollback. Provider 404/410
responses remove the matching registration. A push already in flight can
arrive after deletion. For an operator-wide pause use PUSH_ENABLED=false, retaining the DB,
cron and RATE_SECRET for cleanup and token-based deletion.
