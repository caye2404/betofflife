# BetOffLife · CayeLab

**Free, voluntary and international tools for gambling recovery.**

[Open BetOffLife](https://caye2404.github.io/betofflife/) · [CayeLab](https://github.com/caye2404)

English · Español · Português

## Mission

Provide free, accessible tools that support people affected by gambling problems, without requiring an account for essential help. No advertising, commercial tracking or mandatory payments. This is an educational support project, not a medical treatment or emergency service.

## Release status

| Area | Public version / development |
| --- | --- |
| Web app | Public development preview, v0.22 |
| Essential support and exercises | Available in the public web version |
| Local progress | Available; public-version data is not encrypted by the app |
| Offline and accessibility | Automated coverage exists; complete real-device review is pending |
| Accounts, encrypted journals and push | Under review in [PR #24](https://github.com/caye2404/betofflife/pull/24); not released |
| Android | Experimental development; installation and runtime validation pending |
| Community and professional network | Not available |

The default branch and the public application must not be confused with unreleased integration work. Indefinite reminders, when released, must be voluntary, pausable, resumable and cancellable without losing personal progress.

## Get started

Use the web link above to explore the public preview. For local development, serve the static site over HTTPS or an appropriate local development server. Avoid real sensitive data when testing.

**ES:** herramientas gratuitas y voluntarias de acompañamiento, sin registro obligatorio.  
**PT:** ferramentas gratuitas e voluntárias de apoio, sem cadastro obrigatório.

## Technical documentation and history

The existing documentation below is preserved. Version notes describe development milestones, not an authorization to deploy or enable external services.

Free, open-source gambling recovery tools. Development preview v0.22, not a clinical treatment or emergency service.

- International entrance and essential recovery tools: Spanish, English, Portuguese.
- Academy: 12 translated exercises; advanced Spanish tools retained.
- Local browser data; not encrypted by the app. No account, advertising or analytics added by the app.
- Community, professional network, native blocking and clinical review are not yet available.
- Installation, offline behavior and real-device testing remain to be verified.

Open `index.html` on an HTTPS static host. GitHub Pages may require activation in Settings → Pages. Do not use real sensitive data during testing.

## v0.7
Trilingual immediate-support page, copyable message to a trusted person, and deletion of known BetOffLife storage keys. Public evaluation beta; no emergency or professional service. Fixed duplicate reset control and HTML structure in recovery page. Browser/device and clinical testing still required.

## v0.8 — Family & Professionals
Trilingual family education, temporary checklist (no storage), links to independent family support services, and a professional collaboration portal with a downloadable text brief. No volunteer registration, community backend or clinical service yet. Family materials informed by NICE NG248 and evidence review G; independent review pending.

## v0.9 — Community
Trilingual directory of external peer-support services, planned rooms (not open), conduct rules and copyable first-conversation prompts. No posts, user accounts, storage or messaging on this page. Community architecture and safety release gates are documented in docs/community-safety.md; backend not deployed.

## v0.10 — Shield
Six-step multilingual protection plan with local checklist, free external blocking tool and regional self-exclusion resources. Not a native blocker. Checklist reports self-confirmed actions only. Added Shield key to centralized data deletion. Static test script checks local routes, cache files, JS syntax and privacy key coverage; run `node tests/static-checks.cjs`.

## v0.11 — 90-step journey
A self-paced educational pathway: 13 themes, 7 recurring activity formats, 90 combinations per language, 3 phases, optional local notes and completion tracking. No prescribed timeline, no streak reset, no clinical validation or promise of recovery. The pathway is informed by NICE NG248 and Gambling Help Online; original educational structure requires independent review. Added Academy navigation and centralized data deletion coverage.

## v0.12 — Mobile navigation and installation
Shared localized navigation on ten existing international pages and the new installation guide; common manifest and home screen icon. Optional browser-triggered install prompt with Android/iOS/desktop instructions. No native app or verified device installation yet. Offline cache includes the new assets; unknown offline routes no longer silently redirect to home. References: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

## v0.13 — My space
Read-only local dashboard combining Journey, Academy, Shield and international recovery metrics in ES/EN/PT. No new storage, analytics or network transfer. Metrics are self-recorded, not clinical indicators. Dashboard parser tests cover absent, malformed, future, bounded and inaccessible records. Browser testing remains pending.

## v0.14 — Finance
Educational monthly budget and optional debt inventory in ES/EN/PT. Amounts are calculated as integer cents. No persistence of financial inputs, no bank integrations, no currency conversion, no personalised debt repayment recommendations. External independent resources identified by jurisdiction. Tests cover invalid values, exact arithmetic, and deficits.

## v0.15 — Human-centered design
Added a multilingual, nonjudgmental welcome section and permanent human-centered product principles in `docs/human-centered-design.md`. No personal biography or sensitive information published. Existing privacy and safety limits remain.

## v0.16 — After gambling
Immediate, nonjudgmental educational pathway for people facing the aftermath of gambling losses: stop further gambling, identify essential needs, reach trusted support and prepare a realistic next step. Three languages, session-only checks and optional copyable message. No personal stories or financial inputs collected. Linked from the landing page and Care.

## v0.17 — Payday protection
A multilingual, session-only plan for times when money becomes available: barriers before payday, essential spending, alternatives, trusted support and immediate help. No financial data or dates collected, no banking access. Informed by NICE NG248 practical support and relapse prevention guidance, not clinically validated.

## v0.18 — Reminders
Twelve original supportive messages in three languages, rotating daily or manually. Opt-in recurring calendar export (up to three daily times, 7/30/90 days) with neutral alert titles and local generation; calendar import and alerts must be checked by the user. Browser notification test uses permission and service worker. No push server or guaranteed closed-app reminders. No stored reminder preferences or personal data collected.

## v0.19 — Web Push pilot implementation (not deployed)
Server, browser subscription and service worker receiver, capped private pilot with neutral notifications, expiry, opt-out and schedule validation. Activation remains disabled until isolated HTTPS hosting, keys and end-to-end security/delivery checks are completed. See docs/push-pilot.md. No live subscriptions or credentials.

## v0.20 — Human-first navigation
Six situation-based entrance routes before the institutional introduction, in ES/EN/PT. New Today page for one achievable action unrelated to gambling. No mood profile, tracking, saved selections or clinical assessment. Existing tools remain available. Web Push pilot remains inactive pending hosting and review.

## v0.21 — Release quality
Preserve unsaved Journey drafts in memory while changing activity or language; retain explicit save requirement. Lock finance currency while amounts or debts are present to prevent accidental relabeling. Shared navigation includes the new human-first tools. Added Chromium browser smoke workflow and launch gates in docs/release-checklist.md. Browser results pending; real device and professional review still required.

## v0.22 — Local reset protection
Local data reset broadcasts a non-personal reset marker to other tabs. Persistent recovery, Academy, Shield, Journey and legacy tools guard writes against a newer reset, and reload on reset or restored visibility. Marker stores only a reset timestamp/random identifier; it is not an activity log. Calendar alerts, external subscriptions and other devices are not erased. Best effort across tabs, not an atomic distributed erase or secure disk deletion. Added cross-tab browser tests, pending CI. v0.21 browser and static checks passed: https://github.com/caye2404/betofflife/actions/runs/48915374860 .

## Free access commitment
BetOffLife commits to keeping its own tools 100% free for life, without subscriptions, premium features or advertising. External services have their own terms. This is a project commitment, not a guarantee of perpetual hosting.

### Calendar compatibility
Calendar export folds long UTF-8 content lines to at most 75 octets without splitting Unicode characters (RFC 5545 section 3.1). Regression checks cover unfolding and escaping. Device import remains unverified.

### Keyboard navigation
Shared navigation supports Escape to close the expanded menu and return focus to its summary. Browser regression checks cover keyboard opening, tabbing and closing in all three languages. Full accessibility review remains pending.

### Navigation readability
Shared menu uses scalable text and a single column on narrow screens. Browser regression checks cover 320px width and enlarged root text in all three languages; independent accessibility review remains pending.

### Care readability
Care uses scalable body and heading text, wrapping controls and reduced panel padding on narrow screens. Browser regression checks cover 320px and enlarged root text in ES/EN/PT. Physical device and screen reader review remain pending.

### Offline root entry
The scoped site root now falls back to the cached index page when offline, including language query parameters. Unknown paths retain the offline error response. Browser regression covers ES/EN/PT root entry after cache installation.

