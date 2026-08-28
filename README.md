# S.P.O.T.S.

Secret Placement of Top Spots — pin, check ind og chat anonymt om gode spots
i København.

## Tech stack

- **Next.js** (App Router, TypeScript, Tailwind) — frontend + server-logik
- **Supabase** — database (Postgres), pseudonym auth (email OTP), realtime chat
- **Vercel** — hosting

## Kom i gang lokalt

```bash
npm install
cp .env.local.example .env.local   # udfyld med dine Supabase-nøgler, se supabase/README.md
npm run dev
```

Åbn http://localhost:3000.

## Første gang: sæt Supabase op

Følg **`supabase/README.md`** trin for trin — det tager 10-15 minutter og
dækker: oprette projekt, køre databaseskemaet, slå login til, og hente dine
nøgler.

## Deploy til Vercel

1. Push denne kode til et GitHub-repository.
2. Gå til https://vercel.com → **Add New** → **Project** → vælg dit repo.
3. Under **Environment Variables**, tilføj:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (samme værdier som i din lokale `.env.local`)
4. Klik **Deploy**.
5. Når den er deployet: gå tilbage til Supabase → **Authentication** →
   **URL Configuration**, og sæt **Site URL** til din nye Vercel-URL (fx
   `https://spots-app.vercel.app`), så login-links/redirects virker korrekt.

## Sikkerhed

Se **`SECURITY.md`** for en fuld gennemgang af sikkerheds- og
anonymitetsmodellen, og hvordan du lukker appen ned ("kill switch") hvis
nødvendigt.

## Status / MVP-omfang

Bygget: pseudonym login, kort med spots, check-in med status/antal, anonym
realtime chat mellem checkede-ind brugere, blokering, anmeldelser, kill
switch, automatisk oprydning af gamle data.

Ikke bygget endnu (bevidst udeladt af MVP'en): billede-upload til spots,
ratings, kommentarer, admin-UI (bruges via Supabase Dashboard i stedet).
