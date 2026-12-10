# LittleBloom

A mobile-first Hindi/English learning web app for children ages 3–8, served as an installable Progressive Web App.

## Learning features

- 15 expanded core chapters across English, Hindi, Maths, EVS and thinking/life skills, with age-adapted guides for 3–4, 5–6 and 7–8 (45 age-level guides)
- Every chapter now has multiple detailed sub-topics, explanatory paragraphs, examples, age-filtered key words, common mistakes, extended practice, chapter-check questions with revealable answers and a quick revision section
- Chapter explanations and activities are available in Hindi and English; older age bands receive additional sections and more demanding practice
- Eight short learning/practice activities with age-adaptive question banks
- Different multiple-choice question banks for ages 3–4, 5–6 and 7–8
- Randomized four-question learning sessions with star rewards
- Original short stories with device/browser text-to-speech where supported
- Printable worksheets using the browser print dialog
- Child nickname profile, streaks, stars, activity history and progress dashboard
- Parent and teacher areas, adult account sign-in and password recovery

## Cloud features

- Dedicated Supabase project in Mumbai
- Parent-managed child nickname profiles and cloud progress
- Teacher-owned classrooms with private 10-character codes
- Parent-approved child progress sharing, checked in the UI and a JWT-verified Supabase Edge Function
- Teacher roster and lesson summary access limited to active approved classes
- Parent sharing revocation and adult account deletion
- Public privacy and child-safety page at `privacy.html`

The cloud schema uses RLS on all five public tables and explicit table grants. The public browser configuration contains only a Supabase publishable key. See [cloud setup and limits](supabase/README.md).

## Run locally

Serve this folder with any static HTTP server. The app has no compile/build step. The service worker and install prompt require HTTPS or localhost; plain `file://` is for UI-only checks.

## Deployment

- Render site: https://littlebloom-kids.onrender.com
- Branch: `kids-learning-app`
- Publish directory: `littlebloom`
- Auto-deploys on branch commits

## Important boundaries

- It is a PWA/web app, not yet a native Android/iOS app or Play Store package.
- Parent/Teacher is a self-selected account type. Teacher identity is not verified.
- Production Supabase Auth Site URL and redirect allow-list have been configured for `https://littlebloom-kids.onrender.com`; re-check them if the production domain changes.
- Free-plan quotas are finite; cloud projects can pause after inactivity. No automatic paid upgrade is enabled.
- Audio reading depends on available device/browser voices.
- There are no payments, subscription billing, school administrators, parent-teacher messaging or push notifications.


Study chapters now use multi-part lesson sequences. Each of the 15 topics has at least eight explanatory sub-topics, age-filtered practice and chapter checks; Hindi Swar-Vyanjan has a 12-part sequence covering vowels, consonant groups, pronunciation and conjunct forms.


## Security release gates (December 2026)

- Browser code contains only the Supabase publishable key; secret/service-role keys remain server-side.
- All five exposed public tables have RLS enabled, with user/parent/teacher ownership and consent checks.
- Classroom joining uses the `join-littlebloom-class` Edge Function with JWT verification. It re-validates the caller, parent role, child ownership, explicit consent, active classroom code and teacher role before saving an enrolment; the browser has no direct classroom-join RPC.
- A Content Security Policy restricts scripts to same-origin files and the pinned Supabase CDN origin. The main app logic is a separate same-origin file; cloud avatar content is escaped before insertion into HTML.
- New passwords in the app require at least 12 characters with upper/lowercase, a digit and a symbol; existing sign-in passwords are not forcibly changed.
- The Free Supabase plan does not include leaked-password protection; current Supabase documentation lists that control as Pro Plan and above. This is a known free-plan limitation. Do not upgrade without the owner's explicit approval.
- A signed-in parent-selected child's progress is stored in Supabase and is not copied into the browser guest-progress key; Supabase Auth still persists the adult session in the browser. Guest/offline progress remains in browser local storage and is not encrypted by this app. Protect the device with OS full-disk encryption, a strong screen lock and an updated browser/OS; sign out on shared computers.
- The CI smoke suite checks password strength validation, the signup redirect request, the password-reset request and the recovery password update. It cannot confirm delivery to a real inbox.
