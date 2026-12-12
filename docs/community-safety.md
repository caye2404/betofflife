# Community architecture and release gates (draft, not deployed)

The public web page is a directory and preparation guide only. No posts, accounts, direct messages, live chat, tracking or backend are enabled.

## Phase 1: closed adult pilot
- Separate BetOffLife project, never reuse restaurant or other client databases. Invite-only pilot with verified moderators. Pseudonyms are public; do not promise anonymity from administrators or hosting providers. Do not collect diaries, health records or financial histories from local tools.
- Post submissions enter a private moderation queue. Public feed receives only approved, redacted excerpts with a generated alias, room, language and timestamp. Never expose auth identifiers, reports, drafts or moderator notes in the feed.
- No private messages, attachments, gambling links, contact details, financial offers, likes, ranking or engagement streaks. Include reporting, blocking and deletion paths.
- Server-side validation, rate limits, abuse prevention, and moderation logging; no client-side trust in role or approval flags. Separate moderator authorization from user-editable metadata. Least privilege; default-deny database access, RLS on every table, explicit grants and tests for anonymous, member, moderator and cross-account access. No secret keys in the public web app.
- Crisis language requires trained human escalation and clear local emergency guidance; no automated promise of help or monitoring. Show staffing hours and pause submissions when safe moderation is unavailable.
- Consent, retention/deletion rules, accessibility, multilingual moderation, legal and clinical review, security tests and abuse simulations before activation. Avoid public indexing of personal content. Pilot with fictional test data only until these gates pass.

## Phase 2: planned entities
Private: membership, submissions, reports, moderation events; sanitized published feed separate from private records. Define role-specific operations and retention rules before writing or deploying a database migration. A post must never be visible just because it was submitted. No backend has been deployed.

## Sources
- https://www.nice.org.uk/guidance/ng248/chapter/recommendations
- https://mental.jmir.org/2024/1/e49010/
- https://gamblingtherapy.org/support-forums/
