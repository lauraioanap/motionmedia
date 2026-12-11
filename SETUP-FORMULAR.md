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
