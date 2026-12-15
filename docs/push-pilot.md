# Web Push pilot — not deployed
The Cloudflare implementation is in [push-worker](../push-worker/README.md). Its private pilot is disabled by default. The instructions below describe the separate Node service.

The static site cannot schedule Web Push by itself. This repo includes a separate, private pilot Node 22.13+ service, using SQLite and web-push. It is NOT running, and public activation is disabled in push-config.js. No keys or real subscriptions in git.

Both servers follow the [same contract and retention rules](architecture.md).
A finite plan expires after 7, 30 or 90 days. An explicitly ongoing plan has
no application deadline, even when paused. Do not roll back to a previous
cleanup job without checking the reserved -1 value. Review [security gates](../SECURITY.md).

Deployment requirements:
- Dedicated HTTPS host with durable private storage, reverse proxy forwarding only /config, /subscribe, /cancel-key, /status, /pause, /resume, /unsubscribe to loopback 8080, request size/rate limits and TLS.
- Install pinned web-push dependency; review the lockfile and use npm ci --ignore-scripts in the server directory, run npm audit and npm test. Generate VAPID keys using npx web-push generate-vapid-keys. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (valid contact URI), PILOT_CODE (random 24+ chars), PUSH_DB (private filesystem path), APP_ORIGIN, PORT. Never put private values in source or browser. Configure only the verified HTTPS base URL in push-config.js.
- Backend stores browser endpoint, encryption keys, time zone, language, times, quiet hours, pause state, last slot, chosen duration, optional expiry and hash of a random management token. No financial/health fields. Use private database permissions, encrypted disk and short retention; avoid request body logs. 100-device pilot cap, explicit code, provider allowlist; not ready for anonymous public registration.
- Expired or invalid subscriptions removed; minute-level best effort, no missed-alert replay, no delivery guarantee. Test activation, schedule, time zone, revocation, expiry, duplicate handling, permissions, rate limits, browser shutdown, Android, installed iOS app and desktop. Review DST fallback duplicate handling and at-most-once behavior under worker restart. Review proxy and abuse controls before pilot; no clinical or emergency use.
- Deletion via Reminders disables browser subscription and requests remote removal; if remote deletion fails, retry with retained deletion token. Local record deletion is separate and does not claim to delete remote subscription. For public release, require verified independent cancellation and local deletion, privacy policy, security review, monitoring and verified end-to-end delivery. No paid infrastructure or other project databases without approval.

References: https://developer.mozilla.org/en-US/docs/Web/API/Push_API ; https://github.com/web-push-libs/web-push
