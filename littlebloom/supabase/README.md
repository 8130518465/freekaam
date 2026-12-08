# LittleBloom cloud setup and cost guardrails

## Connected project

- Supabase project: `littlebloom-kids`
- Project ref: `arjhqgclqpgvukiqkrkf`
- Region: `ap-south-1`
- Plan: Free
- Creation quote returned by Supabase: **$0/month**
- Browser key: publishable key only. Never put a `service_role` or `sb_secret` key in the app or repository.

The app's public connection values are in `../runtime-config.js`. A publishable key is intended for browser use; all table access is protected by Postgres RLS.

## Tables and access

- `profiles`: adult account profile and self-selected Parent/Teacher type
- `children`: nickname, age band and avatar; managed by the parent account
- `classes`: teacher-owned classrooms with private 10-character codes
- `class_enrolments`: records parent-approved child/class sharing
- `activity_completions`: lesson scores, earned stars and practice time

RLS is enabled on all five exposed tables. Data API grants are explicit and paired with row policies. Anonymous access is revoked.

### Parent/teacher sharing controls

- The child does not get a separate login.
- Parent account creates a child nickname profile; do not collect a child's full date of birth, address, phone number, school or photo in this MVP.
- A parent has to tick the sharing-consent checkbox and enter a teacher's 10-character classroom code.
- The database RPC checks the authenticated parent owns the child and also checks `p_parent_consent = true` before adding an enrolment.
- Teachers see only children and progress in their own active classes with approved enrolments.
- Parent can stop sharing by removing the enrolment.
- The RPC is SECURITY DEFINER by design because client INSERT on enrolments is not granted. It is narrowly scoped, checks `auth.uid()`, checks ownership, checks explicit consent, and resolves only an active class code. Supabase's security advisor may flag that callable definer function; it is intentional and documented here.

The Parent/Teacher account type is self-selected at signup and is not school/employer verified. A teacher sees no child profile until a parent explicitly shares it.

## Authentication redirect setup

The app is hosted at `https://littlebloom-kids.onrender.com`. In Supabase Dashboard, open **Authentication → URL Configuration** and set:

- Site URL: `https://littlebloom-kids.onrender.com`
- Additional Redirect URLs: `https://littlebloom-kids.onrender.com/**`

This setting is required for signup confirmation and password-reset links to return to the app. Project creation and SQL setup are done; the connected-tool access available in this session does not expose the Auth URL Configuration setting, so this one dashboard setting still requires an account owner.

Email confirmation and password reset use Supabase Auth. The default email delivery on the Free plan has provider limits; no paid SMTP or email provider has been added.

## Free-tier cost guardrails

No paid add-on, Pro plan, custom domain, paid email provider, SMS, storage upgrade or ads are configured.

The current Supabase Free tier has finite quotas (currently 500 MB database per project, 50,000 monthly active users, 5 GB egress, and 1 GB storage). Free projects can pause after one week of low activity. If a quota/limit becomes a problem, do not upgrade automatically; leave the feature paused and ask the owner first.

The Free plan permits two active free projects across the owner's organisations. At setup, the other visible active Supabase project was `story2video-ai`; `rahul-job-hunter` was inactive. LittleBloom occupies the second active free-project slot.

## Render deployment

- Static site: `littlebloom-kids`
- URL: `https://littlebloom-kids.onrender.com`
- Branch: `kids-learning-app`
- Publish directory: `littlebloom`
- No build dependency, paid backend or Render web-service process is required.

## Deletion and privacy
- The privacy page is published at `/privacy.html` and is linked from account creation.
- The `delete-littlebloom-account` Edge Function is deployed with JWT verification enabled. It validates the caller's JWT, requires a literal deletion confirmation, and hard-deletes only the authenticated adult account. The database foreign-key cascades remove its profile, child profiles, classroom enrolments and progress.
- The service-role/secret key remains server-side in Supabase Edge Function environment variables. It is not present in Render, GitHub's browser config or the app bundle.
- Account deletion is intentionally irreversible and requires a separate confirmation in the Parent Dashboard.

## Remaining boundaries

- Existing browser-only stars/history are not automatically imported to cloud profiles.
- Account creation requires the Auth redirect setting above and working Supabase email confirmation delivery.
- There is no billing/subscription, payments, class-wide administrator, teacher verification, parent-teacher chat, push notifications, or public directory.
- Progress is saved to the selected cloud child when a parent is signed in and has selected that child. If no cloud child is selected, learning still runs locally on the current device.
- Basic offline app shell is cached by the service worker; cloud sign-in and sync require an internet connection.
