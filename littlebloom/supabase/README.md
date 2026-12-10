# LittleBloom cloud setup and cost guardrails

## Connected project

- Supabase project: `littlebloom-kids`
- Project ref: `arjhqgclqpgvukiqkrkf`
- Region: `ap-south-1` (Mumbai)
- Organization plan: Free
- Project creation quote returned by Supabase: **$0/month**
- Browser uses only the public `sb_publishable_` key. No service-role or secret key is shipped to the browser or stored in the repository.

The browser configuration is stored in `../runtime-config.js`. The publishable key is designed for browser use when all exposed tables have RLS and least-privilege grants.

## Database

Five tables are deployed and verified, each with Row Level Security enabled:

- `profiles`: adult account profile and selected Parent/Teacher account mode
- `children`: nickname, age band and illustrated avatar
- `classes`: teacher-owned classroom and private 10-character join code
- `class_enrolments`: parent-approved child/class relationship
- `activity_completions`: subject, activity, score, stars and estimated minutes

The database has explicit table grants. Anonymous table access is revoked. A signed-in account cannot change its own profile role through an UPDATE. Direct client INSERT into classroom enrolments is denied.

## Parent and teacher access

- A child does not have a separate login.
- The parent/guardian creates a child nickname profile and confirms guardianship.
- A teacher account is selected at signup; it is not independently verified as a school employee.
- Only a selected Teacher account can create/manage its own classroom rows.
- A parent selects a child, enters a teacher's private join code and checks the sharing-consent box.
- The `join-littlebloom-class` Edge Function requires a valid JWT and independently confirms the authenticated parent owns that child, has the Parent role, and sent `consent = true`. It also validates the active class code and Teacher role before saving the enrolment.
- A teacher can see only children and learning summaries enrolled in their own active class with approved consent.
- Parent or teacher can remove a classroom enrolment; the parent can stop sharing.
- The browser cannot call a classroom-join database RPC. The JWT-verified `join-littlebloom-class` Edge Function validates the caller with `auth.getUser(token)`, checks Parent role, child ownership, explicit consent, the active 10-character class code and Teacher role, then writes the enrolment with server-side credentials. The privileged key remains in Supabase's function environment.

## Authentication redirect — one owner dashboard action still required

App URL: `https://littlebloom-kids.onrender.com`

Open the project's <https://supabase.com/dashboard/project/arjhqgclqpgvukiqkrkf/auth/url-configuration> Authentication → URL Configuration page and set:

- **Site URL:** `https://littlebloom-kids.onrender.com`
- **Additional Redirect URLs:** `https://littlebloom-kids.onrender.com/**`

The app already requests its own origin for signup confirmation and password-reset redirects, and handles recovery links. This platform URL allow-list lives in Supabase's Auth dashboard configuration; the connected Supabase actions available here do not provide a supported update operation for that setting. Do not attempt to change it through private database internals.

Email confirmation and reset use Supabase Auth's built-in email sender. It has provider limits on the Free plan. No SMTP, SMS or paid email provider is configured.

## Privacy, consent and deletion

- Public privacy information is served at `/privacy.html` and linked from signup.
- The app asks for adult signup confirmation and guardian consent before creating child records.
- Child information is deliberately minimal: nickname, age band, avatar and learning records; no child DOB, address, school, phone number or photo is requested.
- The `delete-littlebloom-account` and `join-littlebloom-class` Edge Functions are deployed with JWT verification enabled. Account deletion checks the caller token and a second deletion confirmation before hard-deleting only that adult's account. Classroom joining validates the signed-in parent and guardian consent before writing an enrolment. Foreign-key cascades remove owned child profiles, enrolments and cloud progress.
- The Edge Function's secret key remains in Supabase's server environment; it is not in GitHub or browser config.
- Browser-only progress is not automatically imported into a cloud profile. Cloud sync requires sign-in and a selected child.

## Cost guardrails

No paid add-on, Pro plan, custom domain, paid email provider, SMS, paid database branch, or ad spend has been enabled. The project was created on the Free plan with a $0/month creation quote.

Free usage has finite quotas and the platform can change limits or pause an inactive free project. LittleBloom occupies the second active free-project slot in this Supabase organization; the other visible active project is `story2video-ai`. `rahul-job-hunter` was inactive at setup. Do not enable a paid upgrade or paid add-on without explicit approval.

## Render deployment and checks

- Static site: `littlebloom-kids`
- URL: <https://littlebloom-kids.onrender.com>
- Branch: `kids-learning-app`
- Publish directory: `littlebloom`
- Static site uses no paid backend process and no build dependency.
- GitHub Actions validates inline JS syntax, service-worker/build-config syntax, manifest/runtime config, required files, required child-learning sections, ID selectors, and consent/privacy safeguards.

## Not yet included

There is no payment/subscription system, school administrator, teacher identity verification, parent–teacher messaging, notifications, public student directory or native Play Store package. This is a live, installable web app/PWA MVP, not a certified school management system.


## Security follow-up (10 December 2026)

- All five exposed public tables were reviewed: RLS is enabled; anon receives no table privileges; authenticated grants are limited to required actions.
- Classroom joining now runs through a dedicated JWT-verified Edge Function, with the caller, parent role, child ownership, guardian consent, class activation and teacher role checked server-side. The browser-callable `join_class_with_child` RPC is removed from the database.
- Child avatar output is escaped in both parent and teacher UI, with a database length/markup constraint.
- The app Content Security Policy restricts scripts to same-origin files and the Supabase module CDN. The main app logic is external rather than inline.
- Supabase leaked-password protection is documented as Pro Plan and above. The current Free plan cannot enable this setting without a paid upgrade. No upgrade is authorised.
- Child learning history saved only in browser localStorage is not encrypted at rest. Users must protect their device/browser profile and sign out on shared devices.
