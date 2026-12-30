# Enable Fit.1 accounts and cloud sync

The app integration supports email/password and Google OAuth through Supabase.

## 1. Create the Supabase project
Create a project at https://supabase.com/dashboard. In Project Settings → API, copy the Project URL and the publishable/anon public key. Never put a service-role key in the app.

## 2. Create the data table
Open SQL Editor and run the contents of `supabase-schema.sql`. Row-level security ensures each signed-in user can access only their own row.

## 3. Configure Fit.1
Edit `maya-life-garden/maya-life-garden/static/supabase-config.js`:
- `url`: your Supabase Project URL
- `anonKey`: your public anon/publishable key

These are public client settings, not service-role secrets.

## 4. Enable email and Google login
In Authentication → Providers, enable Email and Google. For Google, configure the OAuth client ID/secret in Supabase. Add the app's deployed web URL and the Android Capacitor redirect URL to Supabase's allowed redirect URLs. Use the same web origin for laptop and phone OAuth callback where possible.

## 5. Migration and use
Open the updated Fit.1 app on the phone first, sign in, and leave it online until the initial sync completes. Then sign in with the same account on the laptop. Existing phone-local records are merged into the account on first login. Keep the old APK installed and keep a separate export backup until you verify the cloud data on both devices.

## Current limitations
The first implementation syncs the app's JSON data store. It does not yet upload local image blobs to cloud object storage; external image URLs remain URLs. Do not expect large locally embedded Vision Board images to be shared across devices until Storage migration is added. Concurrent edits to the exact same record can be last-write-wins.
