# BetOffLife launch gates

Scope: a free public educational web app, not a clinical treatment, not a crisis service. Current public URL is an evaluation preview. Do not announce a broad launch until required gates pass.

## Evidence checklist
- [x] Public HTTPS evaluation site and automated static checks (v0.20 confirmed).
- [x] Core trilingual support, protection, budget, journey and human-first navigation implemented.
- [ ] Browser suite successful on the release candidate commit (mobile-size Chromium, desktop, persistence and offline).
- [ ] Physical Android and iPhone tests: installation, font scaling, keyboard, touch, navigation, offline, permissions.
- [ ] Independent accessibility review including screen readers, keyboard, focus, contrast and zoom.
- [ ] Clinical and lived-experience review with informed consent; check content and external resources for each launch locale.
- [ ] Privacy/security review, data deletion across tabs and storage, dependencies, threat model; published privacy notice and contact.
- [ ] Optional push pilot in isolated infrastructure, revocation and real closed-app delivery verified; or explicitly exclude automatic push from launch claims.
- [ ] Brand/name clearance, public feedback route, support ownership and release/rollback procedure.
- [ ] Final language review, links and emergency resource verification in supported regions.

Community and professional services are separate future releases; do not enable them without staffing, safeguards, security and professional governance. No personal biography or private health details in launch materials. Do not advertise guaranteed recovery or notification delivery.

Use actual evidence (commit, CI run, test device, reviewer sign-off). Do not convert feature counts to percentages or call a test passed before checking its result.
