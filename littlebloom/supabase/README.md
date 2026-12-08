# LittleBloom cloud setup

The static app uses Supabase Auth + Postgres through the official JavaScript SDK (pinned to 2.120.0). The browser receives only the project's URL and publishable key. Never add a Supabase secret/service-role key to this repository or Render static build variables.

## Database setup

1. Create a dedicated Supabase project for LittleBloom. Do not reuse the Story2Video or Rahul Job Hunter project.
2. Open that project's SQL Editor and run `schema.sql` once.
3. Check that all five public tables exist and Row Level Security is enabled.
4. Verify the `join_class_with_child(text, uuid)` function is executable only by authenticated users.

## Render configuration

Set these two environment variables on the LittleBloom static site:
- `SUPABASE_URL`: project URL
- `SUPABASE_PUBLISHABLE_KEY`: publishable key (safe for browser use, with RLS enabled)

Set the Render build command to:
```sh
node littlebloom/build-config.mjs
```
Set publish directory to `littlebloom`. The build writes `runtime-config.js` into the published directory. The publishable key is expected to be exposed to browsers; the secret/service-role key is never used by this app.

## Access model

- A parent account owns its child profiles and child progress.
- Child profiles use a nickname and age band only; no date of birth, home address, photo or child's login is required.
- A teacher account owns its classrooms.
- A parent must enter the private classroom code and explicitly check the progress-sharing consent before the child is enrolled.
- Teachers can see only the children and progress associated with their own classrooms and active parent-approved enrolments.
- Removing an enrolment stops teacher access through RLS.
- Account role is a UI preference only. RLS authorization is based on the authenticated user id, ownership and parent-approved enrolment.

## Known MVP boundaries

Email confirmation and password reset depend on the project's Auth email/SMTP configuration. Cloud sync uploads activity completions after a parent selects a cloud child profile. Existing device-only progress is not automatically imported. There is no billing, paid plan, school-wide administrator, parent-to-teacher messaging or external analytics.
