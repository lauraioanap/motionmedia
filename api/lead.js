// Motion Media: formular de contact -> e-mailuri (Google Workspace SMTP) + aprobarea ofertei.
// Variabile de mediu (Vercel > Project > Settings > Environment Variables):
//   SMTP_USER       office@motionmedia.ro
//   SMTP_PASS       parola de aplicație Google (16 caractere) a contului de mai sus
//   APPROVE_SECRET  un șir lung, aleator (semnează linkurile de aprobare)
//   LEAD_TO         (opțional) unde ajung cererile; implicit SMTP_USER
//   SITE_URL        (opțional) implicit https://motionmedia.ro
//   PHONE           (opțional) telefonul din oferta trimisă clienților
//   GCAL_CLIENT_ID, GCAL_CLIENT_SECRET, GCAL_REFRESH_TOKEN  (opțional) Google Calendar API:
//                   la confirmare se creează automat evenimentul cu Google Meet și invitația către client
//   GCAL_CALENDAR_ID (opțional) implicit 'primary' (calendarul contului care a dat acces)
//   SHEET_WEBHOOK, SHEET_SECRET (opționale) Google Apps Script (scripts/google-sheet.gs):
//                   copie a fiecărei cereri într-un Google Sheet + reamintire automată după 48 h

const crypto = require('crypto');
const nodemailer = require('nodemailer');

const SITE = (process.env.SITE_URL || 'https://motionmedia.ro').replace(/\/$/, '');
const PHONE = process.env.PHONE || '0745 222 082';
const FROM_NAME = 'Motion Media';

const PACKAGES = [
  { name: 'Around the City', range: '30–99', min: 30, price: 120 },
  { name: "Haven't We Met Before?", range: '100–199', min: 100, price: 110 },
  { name: 'Professional Wanderer', range: '200–299', min: 200, price: 95 },
  { name: "I'm Everywhere", range: '300+', min: 300, price: 80 },
];
const BRAND_SC = ['30–99', '100–199', '200–299', '300+', 'nu știu încă'];
const FLEET_SC = ['sub 30', '30–99', '100–299', '300+'];
const STARTS = ['', 'luna asta', 'luna viitoare', 'în 2–3 luni', 'doar mă informez'];

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s, n) => String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);
const isMail = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
const isPhone = (c) => { const n = c.replace(/[^0-9]/g, ''); return /^[+0-9 ()./-]+$/.test(c) && n.length >= 9 && n.length <= 15; };
const eur = (n) => '€' + n.toLocaleString('ro-RO');
const firstName = (n) => clean(n, 80).split(' ')[0] || '';


// ---------- calendar (ora României) ----------
const TZ = 'Europe/Bucharest';
const HOLIDAYS = ['01-01', '01-02', '01-06', '01-07', '01-24', '05-01', '06-01', '08-15', '11-30', '12-01', '12-25', '12-26'];
const TIMES = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const INVITE_TIMES = ['10:00', '13:00', '16:00'];
function partsInTZ(date) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = {}; f.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
  return o;
}
function localToUTC(ymd, hm) { // 'YYYY-MM-DD', 'HH:MM' în ora României -> Date (UTC)
  const [y, m, d] = ymd.split('-').map(Number), [H, M] = hm.split(':').map(Number);
  let t = Date.UTC(y, m - 1, d, H, M) - 2 * 3600e3;
  for (let i = 0; i < 2; i++) { const p = partsInTZ(new Date(t)); const got = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); t += Date.UTC(y, m - 1, d, H, M) - got; }
  return new Date(t);
}
function isWorkday(ymd) {
  const [y, m, d] = ymd.split('-').map(Number), wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return wd !== 0 && wd !== 6 && !HOLIDAYS.includes(ymd.slice(5));
}
function nextWorkdays(n, from) {
  const out = []; const p = partsInTZ(from || new Date()); let t = Date.UTC(+p.year, +p.month - 1, +p.day);
  while (out.length < n) { t += 864e5; const ymd = new Date(t).toISOString().slice(0, 10); if (isWorkday(ymd)) out.push(ymd); }
  return out;
}
function roDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('ro-RO', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(Date.UTC(y, m - 1, d)));
}
const slotLabel = (s) => `${roDate(s.slice(0, 10))}, ora ${s.slice(11, 16)}`;
function validSlot(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return false;
  const ymd = s.slice(0, 10), hm = s.slice(11);
  if (!TIMES.includes(hm) || !isWorkday(ymd)) return false;
  const t = localToUTC(ymd, hm).getTime();
  return t > Date.now() + 2 * 3600e3 && t < Date.now() + 62 * 864e5;
}
function ics(d, slot, mode, details) {
  const st = localToUTC(slot.slice(0, 10), slot.slice(11)), en = new Date(st.getTime() + 30 * 60e3);
  const f = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const e = (x) => String(x || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Motion Media//Programare//RO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@motionmedia.ro`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(st)}`, `DTEND:${f(en)}`,
    `SUMMARY:${e('Motion Media × ' + d.o)}`, `DESCRIPTION:${e((mode === 'video' ? 'Discuție video' : 'Discuție telefonică') + '. ' + (details || ''))}`,
    `LOCATION:${e(mode === 'video' ? (details || 'Video') : 'Telefon')}`, `ORGANIZER;CN=Motion Media:mailto:${process.env.SMTP_USER || 'office@motionmedia.ro'}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Discuție Motion Media', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
const btn = (href, label, alt) => `<a href="${href}" style="display:inline-block;background:${alt ? '#ffffff' : '#CAD49A'};color:#0B1626;border:1px solid ${alt ? '#0B1626' : '#CAD49A'};padding:12px 20px;border-radius:999px;font-family:Arial,sans-serif;font-weight:bold;font-size:14px;text-decoration:none;margin:0 8px 8px 0">${label}</a>`;
const LOGO = `<img src="${SITE}/img/logo-mail.png" width="78" height="40" alt="Motion Media" style="display:block;border:0;margin:14px 0 0">`;
const SIGN = `<p style="margin:24px 0 0">Cu drag,<br><strong>Laura Paveliu</strong><br>Co-Founder · Motion Media<br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}`;
const LEGAL = '<p style="margin:24px 0 0;font-size:11px;color:#9A9690">EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p>';


// ---------- texte pentru client, în limba în care a navigat pe site ----------
const LANGS = ['ro', 'en', 'fr', 'es', 'hi'];
const LANG_RO = { ro: 'română', en: 'engleză', fr: 'franceză', es: 'spaniolă', hi: 'hindi' };
const LOC = { ro: 'ro-RO', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', hi: 'hi-IN' };
const T = {
  ro: { hi: (n) => `Bună, ${n},`, gotB: (o) => `Am primit cererea ta. Revenim cât de repede putem cu oferta pentru ${o}.`, gotF: (o) => `Am primit cererea ta. Revenim cât de repede putem cu o estimare pentru flota ${o}.`,
    mock: (o) => `Până atunci, uite cum ar arăta ${o} pe străzile orașului:`, mockAlt: 'Simulare: logo-ul tău pe scuter', mockNote: 'Simulare orientativă. Macheta finală o facem împreună.',
    call: 'Ne putem auzi la telefon pentru a stabili toate detaliile, în funcție de obiectivele tale. Alege minimum 3 intervale orare în care ai fi disponibil:', btn: 'programează o discuție →',
    bye: 'Cu drag,', team: 'Echipa Motion Media', why: 'Primești acest mesaj pentru că ai completat formularul de pe motionmedia.ro. Cum folosim datele tale:',
    sMock: (o) => `${o}, uite-ți brandul în mișcare`, sGot: 'Am primit cererea ta — Motion Media',
    sAck: 'Am primit variantele tale — Motion Media', ack1: 'Mulțumim! Am primit variantele tale pentru discuție:', ack2: 'Îți confirmăm una dintre ele cât de repede putem, iar invitația îți ajunge direct în calendar.',
    at: (h) => `ora ${h}`, tz: '(ora României), 30 de minute', video: 'Discuție video', phone: 'Apel telefonic', sOk: (o, l) => `Confirmat: Motion Media × ${o}, ${l}`,
    okMsg: (l) => `Ne auzim ${l}. Invitația îți ajunge și în calendar.`, rSubj: (o) => `Mai avem nevoie de un detaliu pentru ${o}`, r1: 'Ți-am trimis acum două zile simularea și invitația la o discuție. Ca să putem stabili detaliile campaniei, alege, te rog, minimum 3 intervale orare în care ai fi disponibil:', r2: 'Dacă între timp ți s-au schimbat planurile, ignoră acest mesaj. Nu îți mai scriem pe acest subiect.', weCall: (p) => `Te sunăm noi la ${p}.`, role: 'Co-Founder · Motion Media' },
  en: { hi: (n) => `Hi ${n},`, gotB: (o) => `Thank you, we've received your request. We'll get back to you with an offer for ${o} as soon as we can.`, gotF: (o) => `Thank you, we've received your request. We'll get back to you with an estimate for ${o} as soon as we can.`,
    mock: (o) => `In the meantime, here's how ${o} could look on the city's streets:`, mockAlt: 'Preview: your logo on a scooter', mockNote: "Preview only. We'll design the final artwork together.",
    call: "Let's have a quick call to go over the details and tailor the campaign to your goals. Please choose at least 3 time slots that work for you:", btn: 'schedule a call →',
    bye: 'Best regards,', team: 'The Motion Media team', why: "You're receiving this email because you filled in the form on motionmedia.ro. How we use your data:",
    sMock: (o) => `${o}, here's your brand on the move`, sGot: "We've received your request — Motion Media",
    sAck: "We've received your time slots — Motion Media", ack1: "Thank you! We've received your proposed time slots:", ack2: "We'll confirm one of them as soon as we can, and the invitation will go straight to your calendar.",
    at: (h) => `at ${h}`, tz: '(Romania time), 30 minutes', video: 'Video call', phone: 'Phone call', sOk: (o, l) => `Confirmed: Motion Media × ${o}, ${l}`,
    okMsg: (l) => `Talk to you on ${l}. The invitation is also in your calendar.`, rSubj: (o) => `One more detail for ${o}`, r1: 'Two days ago we sent you the preview and an invitation to a quick call. To set up the details of the campaign, please choose at least 3 time slots that work for you:', r2: "If your plans have changed in the meantime, just ignore this email. We won't write to you about this again.", weCall: (p) => `We'll call you at ${p}.`, role: 'Co-Founder · Motion Media' },
  fr: { hi: (n) => `Bonjour ${n},`, gotB: (o) => `Merci, nous avons bien reçu votre demande. Nous revenons vers vous au plus vite avec une offre pour ${o}.`, gotF: (o) => `Merci, nous avons bien reçu votre demande. Nous revenons vers vous au plus vite avec une estimation pour ${o}.`,
    mock: (o) => `En attendant, voici à quoi pourrait ressembler ${o} dans les rues de la ville :`, mockAlt: 'Simulation : votre logo sur un scooter', mockNote: 'Simulation indicative. La maquette finale, nous la faisons ensemble.',
    call: 'Échangeons par téléphone pour définir tous les détails selon vos objectifs. Choisissez au moins 3 créneaux qui vous conviennent :', btn: 'planifier un échange →',
    bye: 'Bien cordialement,', team: "L'équipe Motion Media", why: 'Vous recevez ce message car vous avez rempli le formulaire sur motionmedia.ro. Comment nous utilisons vos données :',
    sMock: (o) => `${o}, voici votre marque en mouvement`, sGot: 'Nous avons bien reçu votre demande — Motion Media',
    sAck: 'Nous avons bien reçu vos créneaux — Motion Media', ack1: 'Merci ! Nous avons bien reçu vos créneaux :', ack2: "Nous vous confirmons l'un d'eux au plus vite, et l'invitation arrivera directement dans votre agenda.",
    at: (h) => `à ${h}`, tz: '(heure de Roumanie), 30 minutes', video: 'Visioconférence', phone: 'Appel téléphonique', sOk: (o, l) => `Confirmé : Motion Media × ${o}, ${l}`,
    okMsg: (l) => `Rendez-vous le ${l}. L'invitation est aussi dans votre agenda.`, rSubj: (o) => `Il nous manque un détail pour ${o}`, r1: 'Il y a deux jours, nous vous avons envoyé la simulation et une invitation à un échange. Pour définir les détails de la campagne, choisissez au moins 3 créneaux qui vous conviennent :', r2: 'Si vos plans ont changé entre-temps, ignorez simplement ce message. Nous ne vous écrirons plus à ce sujet.', weCall: (p) => `Nous vous appelons au ${p}.`, role: 'Co-Founder · Motion Media' },
  es: { hi: (n) => `Hola, ${n}:`, gotB: (o) => `Gracias, hemos recibido tu solicitud. Te enviaremos la oferta para ${o} lo antes posible.`, gotF: (o) => `Gracias, hemos recibido tu solicitud. Te enviaremos una estimación para ${o} lo antes posible.`,
    mock: (o) => `Mientras tanto, así se vería ${o} por las calles de la ciudad:`, mockAlt: 'Simulación: tu logo en un scooter', mockNote: 'Simulación orientativa. El diseño final lo hacemos juntos.',
    call: 'Hablemos por teléfono para definir todos los detalles según tus objetivos. Elige al menos 3 franjas horarias en las que estés disponible:', btn: 'agenda una llamada →',
    bye: 'Un saludo,', team: 'El equipo de Motion Media', why: 'Recibes este mensaje porque has rellenado el formulario de motionmedia.ro. Cómo usamos tus datos:',
    sMock: (o) => `${o}, así se ve tu marca en movimiento`, sGot: 'Hemos recibido tu solicitud — Motion Media',
    sAck: 'Hemos recibido tus horarios — Motion Media', ack1: '¡Gracias! Hemos recibido tus opciones para la llamada:', ack2: 'Te confirmaremos una de ellas lo antes posible y la invitación llegará directamente a tu calendario.',
    at: (h) => `a las ${h}`, tz: '(hora de Rumanía), 30 minutos', video: 'Videollamada', phone: 'Llamada telefónica', sOk: (o, l) => `Confirmado: Motion Media × ${o}, ${l}`,
    okMsg: (l) => `Hablamos el ${l}. La invitación también está en tu calendario.`, rSubj: (o) => `Nos falta un detalle para ${o}`, r1: 'Hace dos días te enviamos la simulación y una invitación a una llamada. Para concretar los detalles de la campaña, elige al menos 3 franjas horarias en las que estés disponible:', r2: 'Si tus planes han cambiado, ignora este mensaje. No volveremos a escribirte sobre este tema.', weCall: (p) => `Te llamamos al ${p}.`, role: 'Co-Founder · Motion Media' },
  hi: { hi: (n) => `नमस्ते ${n},`, gotB: (o) => `धन्यवाद, आपका अनुरोध हमें मिल गया है। हम ${o} के लिए ऑफ़र जल्द से जल्द भेजेंगे।`, gotF: (o) => `धन्यवाद, आपका अनुरोध हमें मिल गया है। हम ${o} के लिए अनुमान जल्द से जल्द भेजेंगे।`,
    mock: (o) => `तब तक देखिए, शहर की सड़कों पर ${o} कैसा दिखेगा:`, mockAlt: 'झलक: स्कूटर पर आपका लोगो', mockNote: 'सिर्फ़ झलक। फ़ाइनल डिज़ाइन हम साथ मिलकर बनाएँगे।',
    call: 'आइए फ़ोन पर बात करके आपके लक्ष्यों के अनुसार सारी जानकारी तय करें। कृपया कम से कम 3 समय चुनें जब आप उपलब्ध हों:', btn: 'कॉल शेड्यूल करें →',
    bye: 'शुभकामनाओं सहित,', team: 'Motion Media टीम', why: 'आपको यह ईमेल इसलिए मिला है क्योंकि आपने motionmedia.ro पर फ़ॉर्म भरा था। हम आपके डेटा का उपयोग कैसे करते हैं:',
    sMock: (o) => `${o}, देखिए आपका ब्रांड सड़क पर`, sGot: 'आपका अनुरोध हमें मिल गया है — Motion Media',
    sAck: 'आपके चुने हुए समय हमें मिल गए हैं — Motion Media', ack1: 'धन्यवाद! कॉल के लिए आपके चुने हुए समय हमें मिल गए हैं:', ack2: 'हम जल्द से जल्द इनमें से एक की पुष्टि करेंगे, और निमंत्रण सीधे आपके कैलेंडर में आएगा।',
    at: (h) => `${h} बजे`, tz: '(रोमानिया समय), 30 मिनट', video: 'वीडियो कॉल', phone: 'फ़ोन कॉल', sOk: (o, l) => `पुष्टि: Motion Media × ${o}, ${l}`,
    okMsg: (l) => `${l} बात करते हैं। निमंत्रण आपके कैलेंडर में भी है।`, rSubj: (o) => `${o} के लिए बस एक जानकारी बाकी है`, r1: 'दो दिन पहले हमने आपको झलक और कॉल का निमंत्रण भेजा था। कैंपेन की जानकारी तय करने के लिए, कृपया कम से कम 3 समय चुनें जब आप उपलब्ध हों:', r2: 'अगर इस बीच आपकी योजना बदल गई है, तो इस ईमेल को अनदेखा करें। हम इस बारे में दोबारा नहीं लिखेंगे।', weCall: (p) => `हम आपको ${p} पर कॉल करेंगे।`, role: 'Co-Founder · Motion Media' },
};
const langOf = (d) => (LANGS.includes(d && d.l) ? d.l : 'ro');
const tx = (d) => T[langOf(d)];
function dateL(ymd, l) {
  const [y, m, dd] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat(LOC[l] || 'ro-RO', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(Date.UTC(y, m - 1, dd)));
}
const slotLabelL = (s, l) => `${dateL(s.slice(0, 10), l)}, ${T[l].at(s.slice(11, 16))}`;
const signL = (l) => `<p style="margin:24px 0 0">${T[l].bye}<br><strong>Laura Paveliu</strong><br>${T[l].role}<br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}`;

async function sheet(payload) {
  const url = process.env.SHEET_WEBHOOK;
  if (!url) return;
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 5000);
    await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', ...payload }), signal: ctl.signal, redirect: 'follow' });
    clearTimeout(tm);
  } catch (e) { console.error('sheet failed', e && e.message); }
}

function transport() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

// ---------- semnătura linkului de aprobare ----------
function sign(obj) {
  const p = Buffer.from(JSON.stringify(obj)).toString('base64url');
  const s = crypto.createHmac('sha256', process.env.APPROVE_SECRET || '').update(p).digest('base64url');
  return p + '.' + s;
}
function verify(tok) {
  if (!process.env.APPROVE_SECRET || typeof tok !== 'string' || !tok.includes('.')) return null;
  const [p, s] = tok.split('.');
  const good = crypto.createHmac('sha256', process.env.APPROVE_SECRET).update(p).digest('base64url');
  if (!s || s.length !== good.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(good))) return null;
  try {
    const o = JSON.parse(Buffer.from(p, 'base64url').toString());
    if (!o.ts || Date.now() - o.ts > 45 * 864e5) return null; // link valabil 45 de zile
    return o;
  } catch (e) { return null; }
}


// texte pentru ofertă și invitație, în limba clientului
const CITY = { 'București': { en: 'Bucharest', fr: 'Bucarest', es: 'Bucarest', hi: 'बुखारेस्ट' }, 'Iași': { hi: 'यासी' }, 'Cluj-Napoca': { hi: 'क्लूज-नापोका' }, 'Constanța': { fr: 'Constanța', hi: 'कॉन्स्टांटा' } };
const cityL = (c, l) => (CITY[c] && CITY[c][l]) || c;
const OT = {
  ro: { subj: (o) => `Oferta Motion Media pentru ${o}`, intro: (o, c) => `Mulțumim pentru interes! Mai jos e oferta pentru ${o} în ${c}.`, valid: '30 de zile',
    h: ['Pachet', 'Scutere', 'Scuter / lună'], levels: "Niveluri de prezență: Around the City, apari prin oraș · Haven't We Met Before?, oamenii te recunosc · Professional Wanderer, ești mereu pe drum · I'm Everywhere, ești peste tot.",
    ex: (n, p, t) => `<strong>Exemplu:</strong> ${n} scutere × ${p} = <strong>${t}/lună</strong> + TVA.`, get: '<strong>Ce primești:</strong> reclama ta cutreierând străzile aglomerate ale orașului, raport GPS cu traseele reale, macheta aprobată de tine înainte de producție.',
    know: (v) => `<strong>De știut:</strong> producție €35–50/scuter, o singură dată · exclusivitate pe categorie +20–30% · prețuri în euro fără TVA, facturate în lei la cursul BNR · garantate ${v}, în limita scuterelor disponibile.`,
    next: (ph) => `Hai să stabilim numărul de scutere și perioada: răspunde la acest e-mail sau sună-ne la ${ph}.`,
    iSubj: (o) => `Să stabilim detaliile pentru ${o}`, iB: (o) => `Îți mulțumim pentru interesul față de Motion Media. Ne putem auzi la telefon pentru a stabili toate detaliile campaniei ${o}, în funcție de obiectivele tale.`,
    iF: (o) => `Îți mulțumim că ne-ai scris. Ne putem auzi la telefon pentru a stabili toate detaliile colaborării cu flota ${o}, în funcție de obiectivele tale.`,
    iPick: 'Te rugăm să alegi <strong>minimum 3 intervale orare</strong> în care ai fi disponibil, în zile diferite. Apasă pe o oră și se deschide calendarul, unde poți adăuga celelalte variante. Dacă aceste sugestii nu îți sunt favorabile, selectează „alte zile și ore”.',
    iOther: 'alte zile și ore →', iTz: 'Orele sunt în ora României. După ce alegi, îți confirmăm o variantă și primești invitația direct în calendar.' },
  en: { subj: (o) => `Motion Media offer for ${o}`, intro: (o, c) => `Thank you for your interest! Below is our offer for ${o} in ${c}.`, valid: '30 days',
    h: ['Package', 'Scooters', 'Per scooter / month'], levels: "Presence levels: Around the City, you start showing up · Haven't We Met Before?, people recognise you · Professional Wanderer, you're always on the move · I'm Everywhere, you're everywhere.",
    ex: (n, p, t) => `<strong>Example:</strong> ${n} scooters × ${p} = <strong>${t}/month</strong> + VAT.`, get: "<strong>What you get:</strong> your ad riding through the city's busiest streets, a GPS report with the actual routes, and artwork you approve before production.",
    know: (v) => `<strong>Good to know:</strong> production €35–50 per scooter, one-off · category exclusivity +20–30% · prices in euro excluding VAT, invoiced in lei at the BNR exchange rate · guaranteed for ${v}, subject to scooter availability.`,
    next: (ph) => `Let's agree on the number of scooters and the dates: just reply to this email or call us on ${ph}.`,
    iSubj: (o) => `Let's set up the details for ${o}`, iB: (o) => `Thank you for your interest in Motion Media. Let's have a quick call to go over the details of the ${o} campaign and tailor it to your goals.`,
    iF: (o) => `Thank you for getting in touch. Let's have a quick call to go over the details of a partnership with ${o} and tailor it to your goals.`,
    iPick: "Please choose <strong>at least 3 time slots</strong> on different days. Tap a time and the calendar opens, where you can add the others. If none of these suit you, choose “other days and times”.",
    iOther: 'other days and times →', iTz: "All times are Romania time. Once you've chosen, we'll confirm one and the invitation will go straight to your calendar." },
  fr: { subj: (o) => `Offre Motion Media pour ${o}`, intro: (o, c) => `Merci de votre intérêt ! Voici notre offre pour ${o} à ${c}.`, valid: '30 jours',
    h: ['Formule', 'Scooters', 'Par scooter / mois'], levels: "Niveaux de présence : Around the City, vous apparaissez en ville · Haven't We Met Before?, on vous reconnaît · Professional Wanderer, toujours sur la route · I'm Everywhere, vous êtes partout.",
    ex: (n, p, t) => `<strong>Exemple :</strong> ${n} scooters × ${p} = <strong>${t}/mois</strong> HT.`, get: '<strong>Ce que vous obtenez :</strong> votre publicité dans les rues les plus fréquentées de la ville, un rapport GPS avec les trajets réels, une maquette validée par vous avant la production.',
    know: (v) => `<strong>Bon à savoir :</strong> production 35–50 € par scooter, une seule fois · exclusivité de catégorie +20–30 % · prix en euros HT, facturés en lei au taux de la BNR · garantis ${v}, dans la limite des scooters disponibles.`,
    next: (ph) => `Définissons ensemble le nombre de scooters et la période : répondez simplement à cet e-mail ou appelez-nous au ${ph}.`,
    iSubj: (o) => `Définissons les détails pour ${o}`, iB: (o) => `Merci de votre intérêt pour Motion Media. Échangeons par téléphone pour définir tous les détails de la campagne ${o} selon vos objectifs.`,
    iF: (o) => `Merci de nous avoir écrit. Échangeons par téléphone pour définir tous les détails d'un partenariat avec ${o} selon vos objectifs.`,
    iPick: 'Choisissez <strong>au moins 3 créneaux</strong>, sur des jours différents. Touchez une heure pour ouvrir le calendrier, où vous pourrez ajouter les autres. Si aucun ne vous convient, choisissez « autres jours et horaires ».',
    iOther: 'autres jours et horaires →', iTz: "Les horaires sont à l'heure de Roumanie. Une fois votre choix fait, nous vous confirmons un créneau et l'invitation arrive directement dans votre agenda." },
  es: { subj: (o) => `Oferta de Motion Media para ${o}`, intro: (o, c) => `¡Gracias por tu interés! A continuación tienes nuestra oferta para ${o} en ${c}.`, valid: '30 días',
    h: ['Paquete', 'Scooters', 'Por scooter / mes'], levels: "Niveles de presencia: Around the City, empiezas a dejarte ver · Haven't We Met Before?, la gente te reconoce · Professional Wanderer, siempre en la calle · I'm Everywhere, estás en todas partes.",
    ex: (n, p, t) => `<strong>Ejemplo:</strong> ${n} scooters × ${p} = <strong>${t}/mes</strong> + IVA.`, get: '<strong>Qué incluye:</strong> tu anuncio recorriendo las calles más transitadas de la ciudad, un informe GPS con las rutas reales y un diseño aprobado por ti antes de la producción.',
    know: (v) => `<strong>A tener en cuenta:</strong> producción 35–50 € por scooter, un solo pago · exclusividad de categoría +20–30 % · precios en euros sin IVA, facturados en lei al cambio del BNR · garantizados durante ${v}, según disponibilidad de scooters.`,
    next: (ph) => `Definamos el número de scooters y el periodo: responde a este correo o llámanos al ${ph}.`,
    iSubj: (o) => `Concretemos los detalles para ${o}`, iB: (o) => `Gracias por tu interés en Motion Media. Hablemos por teléfono para definir todos los detalles de la campaña de ${o} según tus objetivos.`,
    iF: (o) => `Gracias por escribirnos. Hablemos por teléfono para definir todos los detalles de una colaboración con ${o} según tus objetivos.`,
    iPick: 'Elige <strong>al menos 3 franjas horarias</strong> en días distintos. Pulsa una hora y se abrirá el calendario, donde podrás añadir las demás. Si ninguna te viene bien, elige «otros días y horas».',
    iOther: 'otros días y horas →', iTz: 'Las horas son en hora de Rumanía. Cuando elijas, te confirmaremos una y la invitación llegará directamente a tu calendario.' },
  hi: { subj: (o) => `${o} के लिए Motion Media का ऑफ़र`, intro: (o, c) => `आपकी रुचि के लिए धन्यवाद! नीचे ${c} में ${o} के लिए हमारा ऑफ़र है।`, valid: '30 दिन',
    h: ['पैकेज', 'स्कूटर', 'प्रति स्कूटर / महीना'], levels: "मौजूदगी के स्तर: Around the City, शहर में दिखना शुरू · Haven't We Met Before?, लोग आपको पहचानने लगते हैं · Professional Wanderer, हमेशा सड़क पर · I'm Everywhere, आप हर जगह हैं।",
    ex: (n, p, t) => `<strong>उदाहरण:</strong> ${n} स्कूटर × ${p} = <strong>${t}/महीना</strong> + VAT।`, get: '<strong>आपको क्या मिलता है:</strong> शहर की सबसे व्यस्त सड़कों पर आपका विज्ञापन, असली रूट के साथ GPS रिपोर्ट, और प्रोडक्शन से पहले आपकी मंज़ूरी वाला डिज़ाइन।',
    know: (v) => `<strong>ध्यान दें:</strong> प्रोडक्शन €35–50 प्रति स्कूटर, एक बार · कैटेगरी एक्सक्लूसिविटी +20–30% · कीमतें यूरो में, VAT के बिना, BNR दर पर लेई में बिल · ${v} के लिए मान्य, उपलब्ध स्कूटरों के अनुसार।`,
    next: (ph) => `आइए स्कूटरों की संख्या और अवधि तय करें: इस ईमेल का जवाब दें या हमें ${ph} पर कॉल करें।`,
    iSubj: (o) => `${o} के लिए विवरण तय करें`, iB: (o) => `Motion Media में रुचि के लिए धन्यवाद। आइए फ़ोन पर बात करके आपके लक्ष्यों के अनुसार ${o} कैंपेन की सारी जानकारी तय करें।`,
    iF: (o) => `हमें लिखने के लिए धन्यवाद। आइए फ़ोन पर बात करके आपके लक्ष्यों के अनुसार ${o} के साथ साझेदारी की सारी जानकारी तय करें।`,
    iPick: 'कृपया अलग-अलग दिनों में <strong>कम से कम 3 समय</strong> चुनें। किसी समय पर टैप करें, कैलेंडर खुलेगा जहाँ आप बाकी समय जोड़ सकते हैं। अगर कोई समय ठीक न लगे, तो “दूसरे दिन और समय” चुनें।',
    iOther: 'दूसरे दिन और समय →', iTz: 'सभी समय रोमानिया समय में हैं। आपके चुनने के बाद हम एक की पुष्टि करेंगे और निमंत्रण सीधे आपके कैलेंडर में आएगा।' },
};
const ot = (d) => OT[langOf(d)];

// ---------- oferta (ciornă editabilă) ----------
const DEFAULTS = {
  subject: (d) => ot(d).subj(d.o),
  intro: (d) => ot(d).intro(d.o, cityL(d.c, langOf(d))),
  note: () => '',
  validity: (d) => ot(d).valid,
};

function offerHtml(d, ed) {
  const X = ot(d), L = tx(d);
  const sel = PACKAGES.find((p) => p.range === d.s);
  const rows = PACKAGES.map((p) => {
    const on = sel && p.range === sel.range;
    const st = on ? 'background:#0B1626;color:#EDEAE6;font-weight:600' : 'color:#0B1626';
    return `<tr><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;${st}">${esc(p.name)}</td><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;${st}">${p.range}</td><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;text-align:right;${st}">${eur(p.price)}</td></tr>`;
  }).join('');
  const example = sel
    ? `<p style="margin:0 0 12px">${X.ex(sel.min, eur(sel.price), '€' + (sel.min * sel.price).toLocaleString(LOC[langOf(d)]))}</p>`
    : '';
  const note = ed.note ? `<p style="margin:0 0 12px">${esc(ed.note).replace(/\n/g, '<br>')}</p>` : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#0B1626;max-width:600px">
<p style="margin:0 0 12px">${esc(L.hi(firstName(d.n)))}</p>
<p style="margin:0 0 14px">${esc(ed.intro).replace(/\n/g, '<br>')}</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:13px;margin:0 0 8px"><tr><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270">${X.h[0]}</td><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270">${X.h[1]}</td><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270;text-align:right">${X.h[2]}</td></tr>${rows}</table>
<p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:#5B6270"><em>${esc(X.levels)}</em></p>
${example}
<p style="margin:0 0 12px">${X.get}</p>
<p style="margin:0 0 12px">${X.know(esc(ed.validity))}</p>
${note}
<p style="margin:0 0 12px">${esc(X.next(PHONE))}</p>
<p style="margin:18px 0 0">${esc(L.bye)}<br><strong>Laura Paveliu</strong> · Co-Founder · Motion Media<br><span style="color:#5B6270">${esc(PHONE)} · office@motionmedia.ro · motionmedia.ro</span></p>${LOGO}
<p style="margin:18px 0 0;font-size:10px;color:#9A9690">EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p>
</div>`;
}


// ---------- invitația la discuție (ciornă editabilă) ----------
const INVITE_DEFAULTS = {
  subject: (d) => ot(d).iSubj(d.o),
  intro: (d) => (d.p === 'brand' ? ot(d).iB(d.o) : ot(d).iF(d.o)),
};
function inviteHtml(d, ed, tok) {
  const days = nextWorkdays(3);
  const base = `${SITE}/programare.html?t=${encodeURIComponent(tok)}`;
  const X = ot(d), L = tx(d);
  const rows = days.map((ymd) => `<tr><td style="padding:10px 12px 4px 0;font-size:14px;color:#0B1626;font-weight:bold;white-space:nowrap;vertical-align:top">${esc(dateL(ymd, langOf(d)))}</td></tr><tr><td style="padding:0 0 6px">${INVITE_TIMES.map((hm) => btn(`${base}&s=${ymd}T${hm}`, hm, true)).join('')}</td></tr>`).join('');
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">${esc(L.hi(firstName(d.n)))}</p>
<p style="margin:0 0 16px">${esc(ed.intro).replace(/\n/g, '<br>')}</p>
<p style="margin:0 0 6px">${X.iPick}</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 12px">${rows}</table>
<p style="margin:0 0 16px">${btn(base, X.iOther)}</p>
<p style="margin:0 0 16px;font-size:13px;color:#5B6270">${esc(X.iTz)}</p>
${signL(langOf(d))}${LEGAL}</div>`;
}

// ---------- e-mailuri ----------
function leadTable(rows) {
  return '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
    rows.filter((r) => r[1]).map((r) => `<tr><td style="padding:6px 16px 6px 0;color:#5B6270;vertical-align:top">${esc(r[0])}</td><td style="padding:6px 0;color:#0B1626"><strong>${esc(r[1])}</strong></td></tr>`).join('') + '</table>';
}

async function handleLead(req, res) {
  let b;
  try { b = req.body; } catch (e) { return res.status(400).json({ ok: false, error: 'json' }); }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, error: 'body' });
  // capcane anti-spam: câmp ascuns completat sau formular trimis prea repede
  if (b.website || (typeof b.elapsed === 'number' && b.elapsed < 2500)) return res.status(200).json({ ok: true });

  const profile = b.profile === 'flota' ? 'flota' : b.profile === 'brand' ? 'brand' : null;
  const d = {
    p: profile, n: clean(b.name, 80), o: clean(b.org, 100), k: clean(b.contact, 120),
    c: clean(b.city, 60) || 'București', s: clean(b.scooters, 20), st: clean(b.start, 30),
    l: LANGS.includes(String(b.lang || '').slice(0, 2)) ? String(b.lang).slice(0, 2) : 'ro',
    id: crypto.randomBytes(6).toString('hex'),
  };
  if (!d.p || !d.n || !d.o || !(isMail(d.k) || isPhone(d.k))) return res.status(400).json({ ok: false, error: 'invalid' });
  if (!(d.p === 'brand' ? BRAND_SC : FLEET_SC).includes(d.s)) return res.status(400).json({ ok: false, error: 'scooters' });
  const cs = b.consents || {};
  if (cs.terms !== true || cs.privacy !== true || cs.contact !== true) return res.status(400).json({ ok: false, error: 'consents' });
  if (!STARTS.includes(d.st)) d.st = '';
  const email = isMail(d.k) ? d.k : '';
  d.e = email;
  const now = new Date();
  const when = new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, dateStyle: 'long', timeStyle: 'medium' }).format(now);

  const img = (v, re, max) => (typeof v === 'string' && re.test(v) && v.length <= max ? v : null);
  const mock = d.p === 'brand' ? img(b.mockup, /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, 2_000_000) : null;
  const logo = d.p === 'brand' ? img(b.logo, /^data:image\/png;base64,[A-Za-z0-9+/=]+$/, 2_000_000) : null;
  const logoName = clean(b.logoName, 80).replace(/[^\w.\- ]/g, '') || 'logo.png';

  const tok = sign({ ...d, ts: Date.now() });
  const tag = d.p === 'brand' ? '[BRAND]' : '[FLOTĂ]';
  const rows = [
    ['Profil', d.p === 'brand' ? 'Brand' : 'Flotă de scutere'], ['Nume', d.n], [d.p === 'brand' ? 'Brand' : 'Firmă / flotă', d.o],
    ['Contact', d.k], ['Oraș', d.c], ['Scutere', d.s], ['Start', d.st], ['Logo', logo ? 'atașat, cu simularea' : ''], ['Limba site-ului', LANG_RO[d.l] + (d.l !== 'ro' ? ' (e-mailurile automate către client pleacă în această limbă)' : '')],
    ['Acorduri', `Termeni și condiții (v. ${clean(cs.termsVersion, 12) || '-'}), Politica de confidențialitate (v. ${clean(cs.privacyVersion, 12) || '-'}), acord de contactare — bifate pe ${when}`],
  ];

  const review = (m) => `${SITE}/api/lead?a=review&m=${m}&t=${encodeURIComponent(tok)}`;
  let actions;
  if (email) {
    actions = `<h3 style="font-family:Arial,sans-serif;margin:28px 0 8px">Ce trimitem clientului?</h3>
<p style="font-family:Arial,sans-serif;font-size:14px;color:#5B6270;margin:0 0 12px">Alege una dintre ciorne. Se deschide o pagină unde o verifici și o modifici. Nu pleacă nimic până nu apeși „trimite”.</p>
<p style="margin:0 0 8px">${d.p === 'brand' ? btn(review('offer'), 'Ciorna ofertei →') : ''}${btn(review('invite'), 'Ciorna invitației la discuție →', d.p === 'brand')}</p>`;
  } else {
    actions = `<p style="font-family:Arial,sans-serif;font-size:14px;margin:24px 0 0;background:#FFF4D6;padding:12px 14px;border-radius:10px">Clientul a lăsat doar telefon: <strong>${esc(d.k)}</strong>. Sună-l. ${d.p === 'brand' ? 'Ciorna ofertei de mai jos îți poate servi ca reper.' : ''}</p>`;
  }
  const draft = d.p === 'brand' ? `<h3 style="font-family:Arial,sans-serif;margin:32px 0 8px">Previzualizare: ciorna ofertei</h3><div style="border:1px solid #E2DED8;border-radius:12px;padding:20px">${offerHtml(d, { intro: DEFAULTS.intro(d), note: '', validity: DEFAULTS.validity(d) })}</div>` : '';

  const atts = [];
  if (mock) atts.push({ filename: 'simulare-scuter.jpg', path: mock, cid: 'mock@mm' });
  if (logo) atts.push({ filename: logoName.replace(/\.[^.]*$/, '') + '.png', path: logo });

  const t = transport();
  try {
    await t.sendMail({
      from: { name: 'Formular motionmedia.ro', address: process.env.SMTP_USER },
      to: process.env.LEAD_TO || process.env.SMTP_USER,
      replyTo: email || undefined,
      subject: `${tag}${d.l !== 'ro' ? ' [' + d.l.toUpperCase() + ']' : ''} Cerere nouă — ${d.o}`,
      html: `<div style="font-family:Arial,sans-serif;color:#0B1626"><h2 style="margin:0 0 16px">${tag} ${esc(d.o)}</h2>${leadTable(rows)}${mock ? '<p style="margin:20px 0 6px;font-family:Arial,sans-serif">Simularea trimisă clientului:</p><img src="cid:mock@mm" width="560" style="max-width:100%;border-radius:8px">' : ''}${actions}${draft}</div>`,
      attachments: atts,
    });
  } catch (e) {
    console.error('lead mail failed', e && e.message);
    return res.status(502).json({ ok: false, error: 'mail' });
  }

  // confirmare automată pentru client (doar dacă a lăsat e-mail): fără prețuri, cu simularea și cu linkul de programare
  if (email) {
    const brand = d.p === 'brand', L = tx(d);
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">${esc(L.hi(firstName(d.n)))}</p>
<p style="margin:0 0 16px">${esc(brand ? L.gotB(d.o) : L.gotF(d.o))}</p>
${mock ? `<p style="margin:0 0 10px">${esc(L.mock(d.o))}</p><img src="cid:mock@mm" width="560" alt="${esc(L.mockAlt)}" style="max-width:100%;border-radius:10px;display:block;margin:0 0 8px"><p style="margin:0 0 16px;font-size:12px;color:#7A808C">${esc(L.mockNote)}</p>` : ''}
<p style="margin:0 0 16px">${esc(L.call)}</p>
<p style="margin:0 0 16px">${btn(`${SITE}/programare.html?t=${encodeURIComponent(tok)}`, L.btn)}</p>
<p style="margin:24px 0 0">${esc(L.bye)}<br><strong>${esc(L.team)}</strong><br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}
<p style="margin:24px 0 0;font-size:11px;color:#9A9690">${esc(L.why)} ${SITE}/confidentialitate.html<br>EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p></div>`;
    try {
      await t.sendMail({
        from: { name: FROM_NAME, address: process.env.SMTP_USER }, to: email,
        subject: brand && mock ? L.sMock(d.o) : L.sGot,
        html, attachments: mock ? [{ filename: 'simulare-motion-media.jpg', path: mock, cid: 'mock@mm' }] : [],
      });
    } catch (e) { console.error('autoreply failed', e && e.message); }
  }
  const L = tx(d), link = `${SITE}/programare.html?t=${encodeURIComponent(tok)}`;
  await sheet({ type: 'lead', id: d.id, ts: now.toISOString(), when, profile: d.p === 'brand' ? 'Brand' : 'Flotă', name: d.n, org: d.o, contact: d.k, email, city: d.c, scooters: d.s, start: d.st, lang: d.l, logo: logo ? 'da' : '', link,
    remindSubject: email ? L.rSubj(d.o) : '',
    remindHtml: email ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px"><p>${esc(L.hi(firstName(d.n)))}</p><p>${esc(L.r1)}</p><p>${btn(link, L.btn)}</p><p style="font-size:13px;color:#5B6270">${esc(L.r2)}</p><p style="margin:24px 0 0">${esc(L.bye)}<br><strong>${esc(L.team)}</strong><br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}${LEGAL}</div>` : '' });
  return res.status(200).json({ ok: true, t: tok });
}


// ---------- Google Calendar (opțional) ----------
const GCAL_ON = () => !!(process.env.GCAL_CLIENT_ID && process.env.GCAL_CLIENT_SECRET && process.env.GCAL_REFRESH_TOKEN);
async function gcalEvent(d, slot, mode, details) {
  const tr = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GCAL_CLIENT_ID, client_secret: process.env.GCAL_CLIENT_SECRET, refresh_token: process.env.GCAL_REFRESH_TOKEN, grant_type: 'refresh_token' }),
  });
  const tj = await tr.json();
  if (!tr.ok || !tj.access_token) throw new Error('gcal token: ' + (tj.error || tr.status));
  const st = localToUTC(slot.slice(0, 10), slot.slice(11)), en = new Date(st.getTime() + 30 * 60e3);
  const body = {
    summary: `Motion Media × ${d.o}`,
    description: `${mode === 'video' ? 'Discuție video (Google Meet)' : 'Discuție telefonică'} cu ${d.n} (${d.o}).\nContact: ${d.k}${d.ph && d.ph !== d.k ? ' · tel. ' + d.ph : ''}\nScutere: ${d.s} · Oraș: ${d.c}${details ? '\n' + details : ''}`,
    start: { dateTime: st.toISOString(), timeZone: TZ }, end: { dateTime: en.toISOString(), timeZone: TZ },
    attendees: d.e ? [{ email: d.e, displayName: d.n }] : [],
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 15 }] },
  };
  if (mode === 'video') body.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
  const cal = encodeURIComponent(process.env.GCAL_CALENDAR_ID || 'primary');
  const er = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${cal}/events?conferenceDataVersion=1&sendUpdates=all`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + tj.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const ej = await er.json();
  if (!er.ok) throw new Error('gcal event: ' + ((ej.error && ej.error.message) || er.status));
  const meet = ej.hangoutLink || ((ej.conferenceData && ej.conferenceData.entryPoints || []).find((x) => x.entryPointType === 'video') || {}).uri || '';
  return { meet, link: ej.htmlLink || '' };
}
function gcalTemplate(d, slot, mode, details) {
  const st = localToUTC(slot.slice(0, 10), slot.slice(11)), en = new Date(st.getTime() + 30 * 60e3);
  const f = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `Motion Media × ${d.o}`, dates: `${f(st)}/${f(en)}`, ctz: TZ, details: `${mode === 'video' ? 'Discuție video' : 'Discuție telefonică'} cu ${d.n} (${d.o}). Contact: ${d.k}${details ? '. ' + details : ''}` });
  if (d.e) q.set('add', d.e);
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}

// ---------- pagini interne (verificare, trimitere, confirmare) ----------
function page(title, body) {
  return `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{margin:0;background:#EDEAE6;font-family:Arial,Helvetica,sans-serif;color:#0B1626}.w{max-width:680px;margin:0 auto;padding:24px 18px 60px}h1{font-size:26px;letter-spacing:-.5px;margin:8px 0 6px}p.s{color:#5B6270;margin:0 0 22px;font-size:14px}label{display:block;font-size:13px;color:#5B6270;margin:18px 0 6px}input,textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border:1px solid #9AA0AA;border-radius:10px;background:#fff;color:#0B1626}textarea{min-height:110px}.row{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0}button{font:inherit;font-weight:bold;min-height:48px;padding:0 22px;border-radius:999px;border:1px solid #0B1626;cursor:pointer}.go{background:#CAD49A;border-color:#CAD49A}.pv{background:transparent}.box{background:#fff;border-radius:14px;padding:20px;margin-top:10px;overflow:auto}.ok{background:#0B1626;color:#EDEAE6;border-radius:14px;padding:24px}.warn{background:#FFF4D6;border-radius:10px;padding:12px 14px;font-size:14px}</style></head><body><div class="w">${body}</div></body></html>`;
}
const html = (res, code, title, body) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); return res.status(code).send(page(title, body)); };
const BAD = '<h1>Linkul nu mai este valabil</h1><p class="s">Linkul a expirat sau a fost modificat. Ia datele din e-mailul cererii și scrie-i clientului direct.</p>';

async function handleReview(req, res) {
  const q = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  const m = (req.query && req.query.m) === 'invite' || q.m === 'invite' ? 'invite' : 'offer';
  const d = verify(q.t);
  if (!d) return html(res, 403, 'Link invalid', BAD);
  if (m === 'offer' && d.p !== 'brand') return html(res, 400, 'Indisponibil', '<h1>Pentru flote trimitem invitația la discuție, nu ofertă.</h1>');
  const D = m === 'offer' ? DEFAULTS : INVITE_DEFAULTS;
  const ed = {
    subject: clean(q.subject, 150) || D.subject(d),
    intro: String(q.intro || D.intro(d)).slice(0, 2000),
    note: String(q.note || '').slice(0, 2000),
    validity: clean(q.validity, 40) || DEFAULTS.validity(d),
  };
  const body = () => (m === 'offer' ? offerHtml(d, ed) : inviteHtml(d, ed, q.t));
  if (req.method === 'POST' && q.action === 'send') {
    if (!d.e) return html(res, 400, 'Fără e-mail', '<h1>Clientul nu a lăsat e-mail</h1>');
    try {
      await transport().sendMail({
        from: { name: 'Laura Paveliu · Motion Media', address: process.env.SMTP_USER }, to: d.e,
        bcc: process.env.LEAD_TO || process.env.SMTP_USER, subject: ed.subject, html: body(),
      });
    } catch (e) {
      console.error('review mail failed', e && e.message);
      return html(res, 502, 'Eroare', '<h1>E-mailul nu a plecat</h1><p class="s">Serverul de e-mail a refuzat mesajul. Încearcă din nou peste câteva minute.</p>');
    }
    return html(res, 200, 'Trimis', `<div class="ok"><h1 style="margin:0 0 8px">${m === 'offer' ? 'Oferta' : 'Invitația'} a plecat.</h1><p style="margin:0;color:#A9B2C0">Trimisă către ${esc(d.e)}. O copie a ajuns în căsuța office@.</p></div>`);
  }
  const extra = m === 'offer'
    ? `<label>Notă personală (opțional, apare înainte de încheiere)</label><textarea name="note" placeholder="ex.: Pentru o campanie de 3 luni îți putem oferi...">${esc(ed.note)}</textarea><label>Garanția prețurilor</label><input name="validity" value="${esc(ed.validity)}">`
    : '<p class="s" style="margin-top:14px">Zilele din calendar se calculează automat: următoarele 3 zile lucrătoare de la momentul trimiterii.</p>';
  const form = `<h1>${m === 'offer' ? 'Oferta' : 'Invitația la discuție'} pentru ${esc(d.o)}</h1><p class="s">${esc(d.n)} · ${esc(d.e || d.k)} · ${esc(d.c)} · ${esc(d.s)} scutere${d.st ? ' · start: ' + esc(d.st) : ''}</p>
<div class="warn">Linkul poate trimite mesajul de mai multe ori. Dacă l-ai trimis deja, nu-l retrimite.</div>
<form method="post" action="/api/lead?a=review&m=${m}">
<input type="hidden" name="t" value="${esc(q.t)}"><input type="hidden" name="m" value="${m}">
${langOf(d) !== 'ro' ? `<p class="s" style="background:#FFF4D6;color:#0B1626;padding:10px 12px;border-radius:10px">Clientul a completat formularul în ${LANG_RO[langOf(d)]}, așa că ciorna e deja în ${LANG_RO[langOf(d)]}.</p>` : ''}<label>Subiectul e-mailului</label><input name="subject" value="${esc(ed.subject)}">
<label>Primul paragraf</label><textarea name="intro">${esc(ed.intro)}</textarea>
${extra}
<div class="row"><button class="pv" name="action" value="preview">actualizează previzualizarea</button>${d.e ? `<button class="go" name="action" value="send">trimite ${m === 'offer' ? 'oferta' : 'invitația'} clientului →</button>` : ''}</div>
</form>
<p class="s">Vrei celălalt mesaj? <a href="/api/lead?a=review&m=${m === 'offer' ? 'invite' : 'offer'}&t=${encodeURIComponent(q.t)}">${m === 'offer' ? 'ciorna invitației la discuție' : (d.p === 'brand' ? 'ciorna ofertei' : '')}</a></p>
<label>Previzualizare</label><div class="box">${body()}</div>`;
  return html(res, 200, 'Verifică', form);
}

// clientul trimite variantele alese în calendar
async function handleSlots(req, res) {
  let b; try { b = req.body; } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false });
  const d = verify(b.t);
  if (!d) return res.status(403).json({ ok: false, error: 'token' });
  const slots = Array.isArray(b.slots) ? [...new Set(b.slots)].slice(0, 5) : [];
  if (slots.length < 3 || !slots.every(validSlot) || new Set(slots.map((x) => x.slice(0, 10))).size !== slots.length) return res.status(400).json({ ok: false, error: 'slots' });
  const mode = b.mode === 'video' ? 'video' : 'telefon';
  const ph = isPhone(d.k) ? d.k : clean(b.phone, 30);
  if (mode === 'telefon' && !isPhone(ph)) return res.status(400).json({ ok: false, error: 'phone' });
  const note = String(b.note || '').slice(0, 600);
  slots.sort();
  const confirm = (s) => `${SITE}/api/lead?a=confirm&t=${encodeURIComponent(sign({ ...d, ph, sl: s, md: mode, ts: Date.now() }))}`;
  try {
    await transport().sendMail({
      from: { name: 'Formular motionmedia.ro', address: process.env.SMTP_USER }, to: process.env.LEAD_TO || process.env.SMTP_USER,
      replyTo: d.e || undefined, subject: `[PROGRAMARE] ${d.o} — ${slots.length === 1 ? '1 variantă' : slots.length + ' variante'}`,
      html: `<div style="font-family:Arial,sans-serif;color:#0B1626"><h2 style="margin:0 0 6px">[PROGRAMARE] ${esc(d.o)}</h2><p style="margin:0 0 16px;color:#5B6270">${esc(d.n)} · ${esc(d.e || d.k)} · ${mode === 'video' ? 'discuție video' : 'apel telefonic la ' + esc(ph)}${langOf(d) !== 'ro' ? ' · limba clientului: ' + LANG_RO[langOf(d)] : ''}</p>
<p style="margin:0 0 8px"><strong>Variantele propuse (ora României).</strong> Apasă pe cea care ți se potrivește: se deschide pagina de confirmare, iar clientul primește invitația în calendar.</p>
<p>${slots.map((s) => btn(confirm(s), esc(slotLabel(s)))).join('<br>')}</p>${note ? `<p style="margin:16px 0 0"><strong>Nota clientului:</strong> ${esc(note)}</p>` : ''}</div>`,
    });
  } catch (e) { console.error('slots mail failed', e && e.message); return res.status(502).json({ ok: false, error: 'mail' }); }
  if (d.e) {
    try {
      await transport().sendMail({
        from: { name: FROM_NAME, address: process.env.SMTP_USER }, to: d.e, subject: tx(d).sAck,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px"><p>${esc(tx(d).hi(firstName(d.n)))}</p><p>${esc(tx(d).ack1)}</p><ul>${slots.map((s) => `<li>${esc(slotLabelL(s, langOf(d)))}</li>`).join('')}</ul><p>${esc(tx(d).ack2)}</p><p style="margin:24px 0 0">${esc(tx(d).bye)}<br><strong>${esc(tx(d).team)}</strong><br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}${LEGAL}</div>`,
      });
    } catch (e) { console.error('slots ack failed', e && e.message); }
  }
  await sheet({ type: 'slots', id: d.id, slots: slots.map((x) => slotLabel(x)).join(' | '), mode, phone: ph });
  return res.status(200).json({ ok: true });
}

// Laura confirmă intervalul -> eveniment în calendar (cu Meet) + invitație către client
async function handleConfirm(req, res) {
  const q = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  const d = verify(q.t);
  if (!d || !d.sl) return html(res, 403, 'Link invalid', BAD);
  const label = slotLabel(d.sl), auto = GCAL_ON();
  const CL = langOf(d), CT = T[CL], labelC = slotLabelL(d.sl, CL);
  const details = String(q.details || (d.md === 'video' ? '' : CT.weCall(d.ph || d.k))).slice(0, 500);
  const msg = String(q.msg || CT.okMsg(labelC)).slice(0, 1500);
  if (req.method === 'POST' && q.action === 'send') {
    let meet = '', calLink = '';
    if (auto) {
      try { const r = await gcalEvent(d, d.sl, d.md, details); meet = r.meet; calLink = r.link; }
      catch (e) { console.error(e && e.message); return html(res, 502, 'Eroare calendar', `<h1>Evenimentul nu s-a creat</h1><p class="s">Google Calendar a refuzat cererea. Creează-l manual: <a href="${esc(gcalTemplate(d, d.sl, d.md, details))}" target="_blank">deschide în Google Calendar</a>.</p>`); }
    } else if (d.md === 'video' && !/^https?:\/\//.test(details.trim())) {
      return html(res, 400, 'Lipsește linkul', '<h1>Adaugă linkul de video</h1><p class="s">Pentru o discuție video, pune în câmpul „Detalii” linkul de Google Meet. Întoarce-te și completează-l.</p>');
    }
    const where = meet || details;
    await sheet({ type: 'confirmed', id: d.id, slot: label });
    if (d.e) {
      try {
        await transport().sendMail({
          from: { name: 'Laura Paveliu · Motion Media', address: process.env.SMTP_USER }, to: d.e, bcc: auto ? undefined : (process.env.LEAD_TO || process.env.SMTP_USER),
          subject: CT.sOk(d.o, labelC),
          html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px"><p>${esc(CT.hi(firstName(d.n)))}</p><p>${esc(msg).replace(/\n/g, '<br>')}</p><p style="background:#EDEAE6;border-radius:10px;padding:14px 16px"><strong>${esc(labelC)}</strong> ${CT.tz}<br>${d.md === 'video' ? CT.video : CT.phone}${where ? '<br>' + (/^https?:\/\//.test(where) ? `<a href="${esc(where)}">${esc(where)}</a>` : esc(where)) : ''}</p>${signL(CL)}${LEGAL}</div>`,
          icalEvent: auto ? undefined : { filename: 'motion-media.ics', method: 'PUBLISH', content: ics(d, d.sl, d.md, where) },
        });
      } catch (e) { console.error('confirm mail failed', e && e.message); }
    }
    const tail = auto
      ? `Evenimentul e în calendarul tău${meet ? ', cu link de Google Meet' : ''}${d.e ? ', iar invitația a plecat către ' + esc(d.e) : ''}.${calLink ? ` <a style="color:#CAD49A" href="${esc(calLink)}" target="_blank">Deschide evenimentul</a>` : ''}`
      : `${d.e ? esc(d.e) + ' a primit invitația.' : ''} <a style="color:#CAD49A" href="${esc(gcalTemplate(d, d.sl, d.md, where))}" target="_blank">Adaugă evenimentul în calendarul tău →</a>`;
    return html(res, 200, 'Confirmat', `<div class="ok"><h1 style="margin:0 0 8px">Confirmat: ${esc(label)}.</h1><p style="margin:0;color:#A9B2C0">${tail}</p>${!d.e ? `<p style="margin:10px 0 0;color:#A9B2C0">Clientul a lăsat doar telefon: <strong>${esc(d.k)}</strong>. Sună-l să-i confirmi.</p>` : ''}</div>`);
  }
  const det = auto
    ? (d.md === 'video' ? '<p class="s" style="margin-top:14px">Linkul de Google Meet se creează automat și apare în calendarul tău și în invitația clientului.</p><label>Detalii (opțional)</label>' : '<label>Detalii (cine pe cine sună)</label>')
    : `<label>Detalii ${d.md === 'video' ? '(obligatoriu: linkul de Google Meet)' : '(cine pe cine sună)'}</label>`;
  return html(res, 200, 'Confirmă discuția', `<h1>${esc(label)}</h1><p class="s">${esc(d.n)} · ${esc(d.o)} · ${esc(d.e || d.k)} · discuție ${d.md === 'video' ? 'video' : 'telefonică'}</p>
<form method="post" action="/api/lead?a=confirm"><input type="hidden" name="t" value="${esc(q.t)}">
${d.e ? `<label>Mesajul către client${CL !== 'ro' ? ' (în ' + LANG_RO[CL] + ', limba în care a completat formularul)' : ''}</label><textarea name="msg">${esc(msg)}</textarea>` : '<div class="warn">Clientul a lăsat doar telefon. Evenimentul se adaugă doar în calendarul tău.</div>'}
${det}<input name="details" value="${esc(details)}" placeholder="${d.md === 'video' && !auto ? 'https://meet.google.com/...' : ''}">
<div class="row"><button class="go" name="action" value="send">confirmă →</button></div></form>`);
}

module.exports = async (req, res) => {
  const a = (req.query && req.query.a) || '';
  if (a === 'review') return handleReview(req, res);
  if (a === 'slots' && req.method === 'POST') return handleSlots(req, res);
  if (a === 'confirm') return handleConfirm(req, res);
  if (!a && req.method === 'POST') return handleLead(req, res);
  res.setHeader('Allow', 'POST');
  return res.status(405).json({ ok: false });
};
module.exports._t = { offerHtml, inviteHtml, sign, verify, validSlot, localToUTC, nextWorkdays, ics };
