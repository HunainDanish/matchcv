# MatchCV

An Expo / React Native app that checks how well a CV matches a job post and tells you what to fix. It runs fully on the device: no server, no API keys, nothing uploaded.

**Try it on the web:** https://matchcv-tawny-omega.vercel.app · **Privacy policy:** https://matchcv-tawny-omega.vercel.app/privacy

## How the matching works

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
