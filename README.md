# MatchCV

An Expo / React Native app that checks how well a CV matches a job post, tells you what to fix, and tracks your applications. Android, iOS and web from one codebase, with an optional Supabase backend for accounts, sync and AI.

**Try it on the web:** https://matchcv-tawny-omega.vercel.app · **Privacy policy:** https://matchcv-tawny-omega.vercel.app/privacy

## Features

- **Instant match check, on the device**: score, breakdown, skills found and missing, and margin-note tips. No account needed.
- **History, My CVs and a job tracker**: every check is saved; keep a CV per kind of role; track jobs from Saved to Offer.
- **Accounts and sync** (Supabase): sign in with an emailed 6-digit code; CVs, checks and jobs sync across devices.
- **AI review** (Supabase Edge Function + Claude): embeddings match each requirement to the closest CV line, then Claude judges the matches and writes a tailored summary, stronger bullets and honest advice for gaps.
- **PDF and Word upload**: text is extracted on the server and the file is discarded.
- Onboarding, light and dark themes, account deletion.

## Project layout

| Path | What it is |
|---|---|
| `src/app/` | Screens (Expo Router): tabs for Check, History, My CVs, Jobs, Account; detail screens; sign-in; onboarding |
| `src/match/` | The on-device matching engine and its skill list |
| `src/data/` | Local storage, Supabase client and sync (newest change wins) |
| `src/ai/api.ts` | Calls to the AI review and file upload functions |
| `src/components/`, `src/theme/` | UI kit and the light/dark "recruiter's markup" theme |
| `supabase/migrations/` | Tables `cvs`, `checks`, `jobs`, `ai_runs`, each locked to its owner with row level security |
| `supabase/functions/` | `analyze` (AI review), `extract-cv` (PDF/DOCX to text), `delete-account` |

## How the on-device matching works

`src/match/engine.ts`, pure TypeScript:

1. **Skills (60%)**: finds 160+ skills (with aliases like `node.js` / `nodejs`) in the job post and the CV (`src/match/skills.ts`). Skills under "Requirements" count 3x, normal mentions 2x, "nice to have" 1x.
2. **Keywords (20%)**: how much of the job's own vocabulary (stemmed, stopwords removed) the CV uses.
3. **Job title (10%)**: whether the CV uses the job's title, including any skill in it ("React Native Developer").
4. **Experience (10%)**: years asked for vs. years in the CV (work date ranges merged; education dates ignored).

Missing three or more must-haves caps the score at 55. Tips are generated from the gaps.

## Run it

```bash
npm install
npx expo start          # scan the QR code with Expo Go on your phone
npm run web             # or try it in a browser
npx tsx scripts/check-engine.ts   # print the engine's output for the sample
```

Without Supabase settings the app runs fully offline; the Account tab says sync isn't set up.

## Set up the backend (Supabase)

1. Create a free project at [supabase.com](https://supabase.com/dashboard).
2. Log in and link this folder:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
3. Create the tables, apply the auth settings (6-digit code email) and deploy the functions:
   ```bash
   npx supabase db push
   npx supabase config push
   npx supabase functions deploy
   ```
4. Give the AI function a Claude API key (from [console.anthropic.com](https://console.anthropic.com)). Type it yourself; never commit it:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=<your key>
   ```
   Each signed-in user gets 10 AI reviews a day (`DAILY_LIMIT` in `supabase/functions/analyze/index.ts`).
5. Copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key. Add the same two variables in Vercel (Project → Settings → Environment Variables) and as EAS environment variables for app builds:
   ```bash
   npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value <url> --environment production --environment preview --visibility plaintext
   npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_KEY --value <key> --environment production --environment preview --visibility plaintext
   ```
6. In Supabase → Authentication, the free built-in email sender allows only a few emails an hour. Before launch, add your own SMTP (e.g. Resend) under Authentication → Emails → SMTP.

## Publish to Google Play

You need: a free [Expo account](https://expo.dev/signup) and a [Google Play developer account](https://play.google.com/console/signup) (one-time US$25, identity verification takes a few days).

1. **Log in to Expo**
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init        # links this folder to an Expo project
   ```
2. **Test build on your phone (APK)**
   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```
   Install the APK from the link it prints. Take your store screenshots here.
3. **Store build (AAB)**
   ```bash
   npx eas-cli@latest build -p android --profile production
   ```
   EAS creates and keeps the signing key for you. Download the `.aab` when it finishes.
4. **Create the app in Play Console**: name, default language, App, Free. Fill in everything in `store/play-listing.md` (listing, graphics, privacy policy, app content, data safety).
5. **Privacy policy URL**: use https://matchcv-tawny-omega.vercel.app/privacy (served from `public/privacy.html`; keep it in step with `PRIVACY.md`).
6. **Upload the first build by hand**: Testing → Closed testing → create a track → upload the `.aab`. (Google requires the first upload to be manual; later ones can use `eas submit`.)
7. **Closed test**: new personal developer accounts must run a closed test with **at least 12 testers opted in for 14 days in a row** before they can apply for production access. Add testers' Gmail addresses and share the opt-in link.
8. **Apply for production** from the Dashboard once the 14 days are done, then roll out.

Later updates: bump `version` in `app.json` (EAS increments the build number automatically), build with the production profile, then `npx eas-cli@latest submit -p android`.
