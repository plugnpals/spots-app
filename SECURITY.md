# Sikkerhedsmodel for S.P.O.T.S.

Ærligt udgangspunkt: **ingen app kan gøres 100% umulig at hacke.** Det kan
ingen love — heller ikke banker eller store tech-virksomheder. Det denne app
gør i stedet, er at følge anerkendt sikkerhedspraksis på alle lag, minimere
hvor meget der overhovedet kan gå galt, og gøre det muligt for dig at reagere
øjeblikkeligt (kill switch) hvis noget alligevel sker.

## Hvad appen faktisk beskytter mod

**Ingen adgang uden om databasens regler.** Al adgangskontrol ligger i
Postgres' Row Level Security (RLS), ikke kun i frontend-koden. Selv hvis
nogen omgår appens JavaScript fuldstændigt og taler direkte med Supabase's
API, gælder de samme regler — man kan fx aldrig læse eller ændre en andens
data, uanset hvad man forsøger.

**Ingen service_role-nøgle i appen.** Den nøgle, der kan omgå alle regler,
findes ALDRIG i kildekoden, i Vercel, eller nogen andre steder appen kører.
Den ligger kun i dit Supabase Dashboard. Det betyder at selv en fuldstændig
kompromittering af appens kode eller hosting ikke giver adgang til at omgå
sikkerheden.

**Ægte anonymitet mellem brugere.** `auth.users`-tabellen (email) er aldrig
synlig eller forespørgbar for andre brugere — kun Supabase Auth-systemet selv
rører den. Alt andre brugere kan se er `profiles`-tabellen: et selvvalgt
kaldenavn og en emoji-avatar. Der er intet i databasen der kobler et
kaldenavn til en email-adresse, undtagen den interne foreign key som kun
systemet (og dig via dashboardet) kan se.

**Ingen adgangskoder at stjæle.** Login sker med en 6-cifret engangskode sendt
til email (OTP) — der er ingen adgangskode gemt noget sted, som kan lækkes
eller genbruges fra et databrud andetsteds.

**Minimal dataopbevaring.** Check-ins udløber automatisk og slettes permanent
efter 1 døgn, og beskeder slettes efter 30 dage (se `cleanup_old_data()` i
`supabase/migrations/`). Der opbygges altså ikke en varig historik over hvem
der har været hvor, hvilket begrænser skaden hvis databasen nogensinde skulle
blive kompromitteret.

**Rate-limiting i databasen.** Antallet af spots, check-ins og beskeder én
bruger kan oprette pr. tidsenhed er begrænset direkte i Postgres (triggers),
så det ikke kan omgås fra en modificeret app eller et script.

**Input-validering i to lag.** Både i UI'et og som `CHECK`-constraints direkte
i databasen (længde på tekst, gyldige koordinater, gyldigt antal personer
osv.), så useriøse eller for store inputs aldrig kan skrives til databasen —
uanset hvilken klient der forsøger.

**Chat kun mellem faktisk tilstedeværende.** `start_conversation()`-funktionen
tjekker på database-niveau at begge brugere reelt er checket ind på samme
spot lige nu, og at ingen har blokeret den anden, før en samtale kan oprettes.

**XSS-beskyttelse.** Al brugerindhold (kaldenavne, statusbeskeder, chatbeskeder)
vises via React, som automatisk escaper HTML/script — appen bruger ingen
`dangerouslySetInnerHTML` noget sted.

**Kill switch.** Se `supabase/README.md`, afsnit 5. Én boolean i Supabase
Dashboard lukker appen fuldstændigt ned for alle brugere, øjeblikkeligt, uden
kodeændringer eller ny deployment.

## Hvad DU stadig skal være opmærksom på

- **Fysisk sikkerhed ved møder:** Appen faciliterer at fremmede mødes fysisk.
  Det er en social/adfærdsmæssig risiko, ingen kode kan fjerne. Overvej at
  tilføje tydelig in-app-guidance om at mødes offentligt, og brug
  `reports`-tabellen aktivt til moderation.
- **Din egen konto-sikkerhed:** Brug 2FA på din Supabase- og Vercel-konto, og
  del aldrig service_role-nøglen.
- **Løbende opdateringer:** Kør `npm audit` jævnligt og opdatér afhængigheder,
  så kendte sårbarheder i tredjeparts-pakker bliver lukket.
- **Ikke-implementeret endnu:** billede-upload, ratings, kommentarer og
  fuld admin-UI er bevidst udeladt af MVP'en (se task-listen) og bør
  sikkerhedsgennemgås på samme måde, når de bygges.
