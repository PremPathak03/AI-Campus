# AI Campus

AI Campus is a timetable and campus guide for JIS University. Students can import classes,
set reminders, find rooms and buildings, and ask questions about campus services.

## Local setup

Use Node.js 22 or later. For a local database, install the [Supabase CLI](https://supabase.com/docs/guides/local-development) and run Docker.

```bash
git clone https://github.com/PremPathak03/AI-Campus.git
cd AI-Campus
npm ci
supabase start
supabase db reset
```

Copy `.env.example` to `.env`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the local API URL and publishable key reported by `supabase status`. For a hosted Supabase project, use that project’s URL and publishable key. Apply the migrations to your own project before running the app. Firebase configuration is needed for push messaging.

For AI campus chat and AI-assisted timetable parsing, add `GEMINI_API_KEY` to a local, ignored file such as `supabase/functions/.env.local`. Serve functions and start Vite in separate terminals.

```bash
supabase functions serve --env-file supabase/functions/.env.local
npm run dev
```

Use the address Vite prints. Create an account and confirm it through the email inbox shown by `supabase status` if confirmation is enabled. Open **Schedule**, create a timetable, and import [the sample timetable](examples/sample-timetable.txt). Review the extracted classes before saving. The importer accepts TXT, CSV, and PDFs with selectable text up to 4 MB. A basic text parser is available when Gemini is absent.

For hosted functions, configure `GEMINI_API_KEY` as a Supabase Edge Function secret and deploy `campus-chat` and `parse-schedule` to your project.

## Android debug build

Install [Android Studio for Capacitor 7](https://capacitorjs.com/docs/v7/getting-started/environment-setup) with Android SDK 35 and JDK 21. Configure the client environment before building. On a device or emulator, use a Supabase URL the device can reach. Native push notifications require the Firebase Android configuration for `com.aicampus.app` at `android/app/google-services.json`.

```bash
npm run build
npx cap sync android
npx cap open android
```

Run the app from Android Studio, or run `./gradlew assembleDebug` from the `android` directory (`.\gradlew.bat assembleDebug` on Windows). The APK is written to `android/app/build/outputs/apk/debug/`.

## Checks

```bash
npm test
npm run build
```

The import checks cover normalization, validation, and stable row IDs for retrying a save.
