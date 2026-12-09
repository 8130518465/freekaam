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
- Parent-approved child progress sharing, checked by both the UI and database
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
- Supabase Auth Site URL/Redirect allow-list needs one dashboard setting; see the cloud setup guide.
- Free-plan quotas are finite; cloud projects can pause after inactivity. No automatic paid upgrade is enabled.
- Audio reading depends on available device/browser voices.
- There are no payments, subscription billing, school administrators, parent-teacher messaging or push notifications.


Study chapters now use multi-part lesson sequences. Each of the 15 topics has at least eight explanatory sub-topics, age-filtered practice and chapter checks; Hindi Swar-Vyanjan has a 12-part sequence covering vowels, consonant groups, pronunciation and conjunct forms.
