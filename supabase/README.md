# Sådan sætter du Supabase op til S.P.O.T.S.

Følg disse trin præcis i rækkefølge. Det tager ca. 10-15 minutter.

## 1. Opret Supabase-projekt

1. Gå til https://supabase.com og opret en gratis konto (eller log ind).
2. Klik **New project**.
3. Vælg en organisation, giv projektet et navn (fx `spots-app`), og vælg
   **Region: Frankfurt (eu-central-1)** — så data ligger i EU, tættest på Danmark.
4. Vælg en stærk database-adgangskode (Supabase genererer gerne en for dig —
   brug den og gem den et sikkert sted, fx en password manager). Du får ikke
   brug for den i koden.
5. Klik **Create new project** og vent 1-2 minutter mens det oprettes.

## 2. Kør databaseskemaet

Projektet bruger nu Supabase CLI's migration-system (`supabase/migrations/`)
i stedet for løse SQL-filer. Vælg én af de to metoder:

**Metode A — via CLI (anbefalet, kræver at du har Supabase CLI installeret):**

```bash
supabase login
supabase link --project-ref <dit-project-ref>   # findes i Project Settings -> General
supabase db push
```

`db push` kører alle migrationer i `supabase/migrations/` op mod din rigtige
database, i rækkefølge. Det er sådan du fremover tilføjer ændringer:
`supabase migration new <navn>`, skriv SQL'en, og kør `supabase db push` igen.

**Metode B — manuelt via dashboardet (hvis du ikke bruger CLI'en lokalt):**

1. I venstre menu: **SQL Editor** → **New query**.
2. Åbn filen `supabase/migrations/20260828153243_init_schema.sql`, kopiér
   HELE indholdet, og indsæt det i editoren.
3. Klik **Run**. Du bør se "Success. No rows returned".
   - Hvis du får en fejl om `pg_cron` ikke findes: gå til **Database** →
     **Extensions**, søg efter `pg_cron`, aktivér den, og kør scriptet igen.

Begge metoder opretter alle tabeller, alle sikkerhedspolitikker (Row Level
Security) og den daglige automatiske oprydningsjob.

## 3. Slå email-login (OTP) til

1. Gå til **Authentication** → **Providers** → **Email**.
2. Sørg for at **Email provider** er slået til.
3. Under **Authentication** → **Emails**, kan du (valgfrit) tilpasse teksten i
   "Magic Link" / "OTP"-skabelonen til dansk.
4. Under **Authentication** → **Rate Limits**: Supabase har allerede fornuftige
   standardgrænser for hvor mange login-koder der kan sendes pr. time — lad
   dem stå, de er en del af beskyttelsen mod misbrug.

## 4. Hent dine nøgler

1. Gå til **Project Settings** (tandhjulet) → **API**.
2. Kopiér:
   - **Project URL** → indsæt som `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** nøglen → indsæt som `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Opret filen `.env.local` i projektets rod (kopiér fra `.env.local.example`)
   og indsæt dine to værdier.

**VIGTIGT:** Der findes også en **service_role** nøgle i samme skærmbillede.
Den nøgle omgår ALLE sikkerhedsregler (Row Level Security). Denne app bruger
den bevidst ALDRIG — hverken i koden, i Vercel, eller nogen andre steder. Den
eneste gang du får brug for den er hvis du selv vil køre avancerede
admin-forespørgsler direkte i Supabase Dashboard. Del den aldrig med nogen,
og sæt den aldrig ind som miljøvariabel i Vercel.

## 5. Din "kill switch"

I **Table Editor** → `app_settings`, er der én række (id = 1) med kolonnen
`is_live`. Sådan lukker og genåbner du appen:

- **Luk appen ned:** sæt `is_live` til `false`. Med det samme vil alle brugere
  blive mødt af en "lukket"-side, og ingen nye check-ins, spots eller
  beskeder kan oprettes.
- **Åbn den igen:** sæt `is_live` tilbage til `true`.

Du behøver ikke røre koden eller Vercel for at gøre dette — det er øjeblikkeligt.

## 6. Moderation (valgfrit, men anbefalet)

Tabellen `reports` samler anmeldelser fra brugere. Du kan se dem under
**Table Editor** → `reports`. Vil du bane en bruger, sætter du
`is_banned = true` på deres række i `profiles` — så kan de ikke længere
oprette spots, checke ind eller sende beskeder (håndhævet af RLS-reglerne,
ikke kun af appens frontend).
