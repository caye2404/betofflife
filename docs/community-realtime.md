# BetOffLife Community — real-time architecture (planned, not deployed)

## Product scope
Core recovery tools remain usable without an account or connection to the community. A separate opt-in, invite-only adult pilot provides pseudonymous group support. Public live chat, direct messages and clinical advice are out of scope until appropriate governance and staffing exist. No simulated member counts, engagement rankings, read receipts, public online member lists or location disclosure.

## Infrastructure proposal
Keep the existing static HTTPS frontend. Prefer a separate BetOffLife Supabase project with Auth, PostgreSQL, private Realtime channels and server-side functions, subject to independent hosting capacity and explicit cost approval. Do not use any other project's database or credentials. Review the current two-project Free quota and concurrency limits before provisioning. No infrastructure provisioned by this document.

## Data boundaries and interface
- Private membership: auth user ID, generated public alias, language, adult consent/version, account status, invitation and moderation role assigned by administrator. No diagnosis, financial history, real name or location required for group support.
- Private submissions: member ID, room, plain text, timestamp, moderation status. Server validates membership, length, allowed room, rate limits and staffed hours; rejects URLs and attachments. Never display a raw submission publicly.
- Approved feed: approved redacted text, alias, room, language, timestamp and opaque message ID. Authenticated authorized members read approved messages only. Server controls writes and deletion. No client direct write to approved feed.
- Presence: opt-in membership in an authorized room; server-side authenticated session leases with expiry. Count distinct active opted-in members, not tabs, heartbeat requests or raw websocket connections. Use a separate aggregate read endpoint; never expose member IDs, individual presence or detailed activity history. Suppress small per-room counts (threshold 5), use a neutral availability message when suppressed, and distinguish zero from unavailable or reconnecting. Discard expired leases rather than building a history. No claims of emergency monitoring.
- Realtime: private authorized channels for approved-feed updates and aggregate presence only. Do not transmit raw draft text or client-provided presence metadata to other members. Reconnect with a fresh authorized snapshot; show offline/reconnecting status; use no broadcast replay for unapproved messages.
- Moderation: private queue, approve/reject/redact, report, mute/block and remove with authorized moderator actions. Record minimal audit events, use defined retention and deletion policies. No publishing while moderation is unavailable. Members see actual staffed hours; urgent support routes remain available separately.
- Separate notification subscription service: user consent, neutral lock-screen text, opt-out and independent deletion. Do not send private community text to a lock screen by default.

## Proposed API contract (not deployed)
GET /community/status -> {state: "closed"|"open"|"unavailable", staffedUntil: ISO date or null, online: nonnegative integer or null, updatedAt: ISO date or null}
POST /community/presence -> authenticated lease refresh (server derives identity; no client-supplied member ID)
DELETE /community/presence -> leave and remove current session lease
GET /community/rooms/:id/feed -> approved paginated messages only
POST /community/rooms/:id/submissions -> 202 pending review; never immediate public broadcast
POST /community/reports -> authenticated private report
DELETE /community/me -> documented deletion process, revoke sessions, remove leases and personal content subject to clearly disclosed retention rules

Presence freshness: expire leases after 90 seconds; suggested heartbeat 30 seconds while visibly in community, stop on leaving. Count active unique consenting members; number is an estimate of presence in the community, not all website visitors. No public statistics until a privacy review approves threshold and aggregation policy.

## Acceptance gates
Use synthetic accounts for tests. Test duplicate tabs, refresh/disconnect/reconnect, expired session, presence suppression, count unavailable, read/write authorization across accounts and rooms, moderation status, report/deletion and reconnect after revocation. Verify deny-by-default grants and RLS, no secrets in client, private channels and no browser storage of community transcripts by default. Run security, privacy, accessibility, localization and clinical/lived-experience reviews. No public pilot until real moderator coverage, incident response, consent, retention and abuse safeguards are verified.

References:
- https://supabase.com/docs/guides/realtime/presence
- https://supabase.com/docs/guides/realtime/authorization
- https://supabase.com/docs/guides/platform/billing-on-supabase
- docs/community-safety.md
