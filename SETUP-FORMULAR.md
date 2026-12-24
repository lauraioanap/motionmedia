# Formularul de contact: configurare pe Vercel

Formularul trimite datele la funcția `api/lead.js`, care expediază e-mailurile prin contul Google Workspace `office@motionmedia.ro`.

## 1. Parola de aplicație Google (o singură dată)
1. Intră în contul `office@motionmedia.ro` → Google Account → Securitate.
2. Activează **Verificarea în doi pași** (obligatorie pentru parolele de aplicație).
3. Mergi la **Parole pentru aplicații** (myaccount.google.com/apppasswords), creează una numită „motionmedia site”, copiază cele 16 caractere (fără spații).
   Dacă opțiunea lipsește, administratorul Workspace trebuie să permită verificarea în doi pași pentru utilizator.

## 2. Variabile de mediu în Vercel
Project `motionmedia` → Settings → Environment Variables (Production):

| Nume | Valoare |
|---|---|
| `SMTP_USER` | `office@motionmedia.ro` |
| `SMTP_PASS` | parola de aplicație de la pasul 1 |
| `APPROVE_SECRET` | un șir aleator lung, de ex. rezultatul comenzii `openssl rand -hex 32` |
| `LEAD_TO` | (opțional) unde ajung cererile; implicit `office@motionmedia.ro` |
| `PHONE` | (opțional) telefonul din oferte; implicit `0745 222 082` |

Apoi **Redeploy**.

## 3. Test
1. Pe motionmedia.ro: Contact → „Vreau reclamă în mișcare” → completează cu un e-mail de test, încarcă un logo.
2. Trebuie să sosească: (a) pe office@ cererea `[BRAND] ...` cu simularea și ciorna ofertei; (b) pe e-mailul de test, confirmarea cu simularea.
3. Din e-mailul de pe office@ apasă „Verifică și trimite oferta”, modifică textul, trimite. Oferta pleacă la client, cu o copie (BCC) pe office@.

4. Din același e-mail apasă „Ciorna invitației la discuție” → trimite. Pe e-mailul de test deschide invitația, apasă o oră, alege încă 2 variante în calendar și trimite.
5. Pe office@ sosește `[PROGRAMARE] ...`. Apasă pe o variantă → confirmă (la video, pune linkul de Google Meet). Clientul primește invitația cu fișier de calendar (.ics).

Fără variabilele de mediu, formularul afișează eroarea „Nu am putut trimite formularul”, cu link de e-mail.

## 4. Google Calendar + Meet automat (recomandat)
La confirmarea unei programări, funcția creează evenimentul în calendar, cu link de Google Meet, și trimite invitația clientului. Fără pasul ăsta, confirmarea merge cu fișier .ics și link Meet pus de mână.

1. Google Cloud Console (cu un cont din același Workspace) → proiect nou „motionmedia-site” → APIs & Services → Library → activează **Google Calendar API**.
2. OAuth consent screen → User type **Internal** → completează numele aplicației și e-mailul.
3. Credentials → Create credentials → OAuth client ID → **Web application** → Authorized redirect URI: `https://developers.google.com/oauthplayground` → salvează Client ID și Client secret.
4. https://developers.google.com/oauthplayground → rotița din dreapta-sus → „Use your own OAuth credentials” → pune Client ID și secret → la Step 1 scrie scope-ul `https://www.googleapis.com/auth/calendar.events` → Authorize APIs, **logat cu contul în al cărui calendar trebuie să apară întâlnirile** (contul Laurei sau office@) → Step 2: Exchange authorization code for tokens → copiază **Refresh token**.
5. Vercel → Environment Variables: `GCAL_CLIENT_ID`, `GCAL_CLIENT_SECRET`, `GCAL_REFRESH_TOKEN` (și, opțional, `GCAL_CALENDAR_ID` dacă nu e calendarul principal) → Redeploy.
6. Test: confirmă o programare de test → evenimentul apare în calendar cu Meet, iar clientul de test primește invitația de la Google.

## 5. Statistici și pixeli (consent.js)

1. Vercel → proiectul motionmedia → **Analytics** → **Enable**. După redeploy, Vercel afișează calea scriptului (`/<cale-unică>/script.js`). Pune `/<cale-unică>` în `consent.js` la `vercelPath`. Nu folosește cookie-uri, deci nu cere banner.
2. Laura trimite ID-urile: GA4 (`G-…`), Meta Pixel, TikTok Pixel, LinkedIn Partner ID. Se completează în `consent.js`, în obiectul `CFG`. Un câmp gol = instrumentul nu se încarcă.
3. Bannerul de cookie-uri apare automat doar când există cel puțin un ID de analiză sau marketing. Refuz și Accept au aceeași formă (Legea 506/2004, modificată în noiembrie 2026). Pixelii se încarcă numai după acord.
4. Formularul trimis declanșează `generate_lead` (GA4), `Lead` (Meta) și `SubmitForm` (TikTok). Pentru LinkedIn, conversia se creează în Campaign Manager ca „page load” pe o pagină de mulțumire sau ca eveniment, separat.
5. Test: deschide `/?cookie-preview` ca să vezi bannerul chiar fără ID-uri.
6. Politica de confidențialitate (secțiunea 12) descrie deja aceste instrumente; publică-le împreună cu ID-urile.

## 6. Copie în Google Sheet + reamintire după 48 h (recomandat)

Fiecare cerere ajunge și într-un Google Sheet (cu status: nou → intervale propuse → confirmat), iar clienții care nu își aleg intervalele primesc o singură reamintire după 48 h, în limba în care au navigat.

1. Din contul office@motionmedia.ro creează un Google Sheet nou („Motion Media — Cereri”).
2. Extensii → Apps Script → lipește conținutul din `scripts/google-sheet.gs` → Salvează.
3. Setări proiect → Proprietăți script → `SECRET` = un șir lung, aleator.
4. Rulează funcția `setup` o dată și acceptă permisiunile.
5. Implementare → Implementare nouă → Aplicație web (Execută ca: Eu · Acces: Oricine) → copiază URL-ul.
6. În Vercel: `SHEET_WEBHOOK` = URL-ul de la pasul 5, `SHEET_SECRET` = același șir ca la pasul 3. Redeploy.

Fără aceste două variabile, site-ul funcționează normal, doar fără copie și fără reamintire.
