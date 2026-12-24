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

// ---------- oferta (ciornă editabilă) ----------
const DEFAULTS = {
  subject: (d) => `Oferta Motion Media pentru ${d.o}`,
  intro: (d) => `Mulțumim pentru interes! Mai jos e oferta pentru ${d.o} în ${d.c}.`,
  note: () => '',
  validity: () => '30 de zile',
};

function offerHtml(d, ed) {
  const sel = PACKAGES.find((p) => p.range === d.s);
  const rows = PACKAGES.map((p) => {
    const on = sel && p.range === sel.range;
    const st = on ? 'background:#0B1626;color:#EDEAE6;font-weight:600' : 'color:#0B1626';
    return `<tr><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;${st}">${esc(p.name)}</td><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;${st}">${p.range}</td><td style="padding:8px 10px;border-bottom:1px solid #E2DED8;text-align:right;${st}">${eur(p.price)}</td></tr>`;
  }).join('');
  const example = sel
    ? `<p style="margin:0 0 12px"><strong>Exemplu:</strong> ${sel.min} scutere × ${eur(sel.price)} = <strong>${eur(sel.min * sel.price)}/lună</strong> + TVA.</p>`
    : '';
  const note = ed.note ? `<p style="margin:0 0 12px">${esc(ed.note).replace(/\n/g, '<br>')}</p>` : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#0B1626;max-width:600px">
<p style="margin:0 0 12px">Bună, ${esc(firstName(d.n))},</p>
<p style="margin:0 0 14px">${esc(ed.intro).replace(/\n/g, '<br>')}</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:13px;margin:0 0 8px"><tr><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270">Pachet</td><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270">Scutere</td><td style="padding:0 10px 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5B6270;text-align:right">Scuter / lună</td></tr>${rows}</table>
<p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:#5B6270"><em>Niveluri de prezență: Around the City, apari prin oraș · Haven't We Met Before?, oamenii te recunosc · Professional Wanderer, ești mereu pe drum · I'm Everywhere, ești peste tot.</em></p>
${example}
<p style="margin:0 0 12px"><strong>Ce primești:</strong> reclama ta cutreierând străzile aglomerate ale orașului, raport GPS cu traseele reale, macheta aprobată de tine înainte de producție.</p>
<p style="margin:0 0 12px"><strong>De știut:</strong> producție €35–50/scuter, o singură dată · exclusivitate pe categorie +20–30% · prețuri în euro fără TVA, facturate în lei la cursul BNR · garantate ${esc(ed.validity)}, în limita scuterelor disponibile.</p>
${note}
<p style="margin:0 0 12px">Hai să stabilim zonele și perioada: răspunde la acest e-mail sau sună-ne la ${esc(PHONE)}.</p>
<p style="margin:18px 0 0">Cu drag,<br><strong>Laura Paveliu</strong> · Co-Founder · Motion Media<br><span style="color:#5B6270">${esc(PHONE)} · office@motionmedia.ro · motionmedia.ro</span></p>${LOGO}
<p style="margin:18px 0 0;font-size:10px;color:#9A9690">EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p>
</div>`;
}


// ---------- invitația la discuție (ciornă editabilă) ----------
const INVITE_DEFAULTS = {
  subject: (d) => `Să stabilim detaliile pentru ${d.o}`,
  intro: (d) => d.p === 'brand'
    ? `Îți mulțumim pentru interesul față de Motion Media. Ne putem auzi la telefon pentru a stabili toate detaliile campaniei ${d.o}, în funcție de obiectivele tale.`
    : `Îți mulțumim că ne-ai scris. Ne putem auzi la telefon pentru a stabili toate detaliile colaborării cu flota ${d.o}, în funcție de obiectivele tale.`,
};
function inviteHtml(d, ed, tok) {
  const days = nextWorkdays(3);
  const base = `${SITE}/programare.html?t=${encodeURIComponent(tok)}`;
  const rows = days.map((ymd) => `<tr><td style="padding:10px 12px 4px 0;font-size:14px;color:#0B1626;font-weight:bold;white-space:nowrap;vertical-align:top">${esc(roDate(ymd))}</td></tr><tr><td style="padding:0 0 6px">${INVITE_TIMES.map((hm) => btn(`${base}&s=${ymd}T${hm}`, hm, true)).join('')}</td></tr>`).join('');
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">Bună, ${esc(firstName(d.n))},</p>
<p style="margin:0 0 16px">${esc(ed.intro).replace(/\n/g, '<br>')}</p>
<p style="margin:0 0 6px">Te rugăm să alegi <strong>minimum 3 intervale orare</strong> în care ai fi disponibil, în zile diferite. Apasă pe o oră și se deschide calendarul, unde poți adăuga celelalte variante. Dacă aceste sugestii nu îți sunt favorabile, selectează „alte zile și ore”.</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 12px">${rows}</table>
<p style="margin:0 0 16px">${btn(base, 'alte zile și ore →')}</p>
<p style="margin:0 0 16px;font-size:13px;color:#5B6270">Orele sunt în ora României. După ce alegi, îți confirmăm o variantă și primești invitația direct în calendar.</p>
${SIGN}${LEGAL}</div>`;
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
    ['Contact', d.k], ['Oraș', d.c], ['Scutere', d.s], ['Start', d.st], ['Logo', logo ? 'atașat, cu simularea' : ''], ['Limba site-ului', { ro: 'română', en: 'engleză', fr: 'franceză', es: 'spaniolă', hi: 'hindi' }[String(b.lang || '').slice(0, 2)] || ''],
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
  const draft = d.p === 'brand' ? `<h3 style="font-family:Arial,sans-serif;margin:32px 0 8px">Previzualizare: ciorna ofertei</h3><div style="border:1px solid #E2DED8;border-radius:12px;padding:20px">${offerHtml(d, { intro: DEFAULTS.intro(d), note: '', validity: DEFAULTS.validity() })}</div>` : '';

  const atts = [];
  if (mock) atts.push({ filename: 'simulare-scuter.jpg', path: mock, cid: 'mock@mm' });
  if (logo) atts.push({ filename: logoName.replace(/\.[^.]*$/, '') + '.png', path: logo });

  const t = transport();
  try {
    await t.sendMail({
      from: { name: 'Formular motionmedia.ro', address: process.env.SMTP_USER },
      to: process.env.LEAD_TO || process.env.SMTP_USER,
      replyTo: email || undefined,
      subject: `${tag} Cerere nouă — ${d.o}`,
      html: `<div style="font-family:Arial,sans-serif;color:#0B1626"><h2 style="margin:0 0 16px">${tag} ${esc(d.o)}</h2>${leadTable(rows)}${mock ? '<p style="margin:20px 0 6px;font-family:Arial,sans-serif">Simularea trimisă clientului:</p><img src="cid:mock@mm" width="560" style="max-width:100%;border-radius:8px">' : ''}${actions}${draft}</div>`,
      attachments: atts,
    });
  } catch (e) {
    console.error('lead mail failed', e && e.message);
    return res.status(502).json({ ok: false, error: 'mail' });
  }

  // confirmare automată pentru client (doar dacă a lăsat e-mail): fără prețuri, cu simularea și cu linkul de programare
  if (email) {
    const brand = d.p === 'brand';
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">Bună, ${esc(firstName(d.n))},</p>
<p style="margin:0 0 16px">Am primit cererea ta. ${brand ? 'Revenim cât de repede putem cu oferta pentru ' + esc(d.o) + '.' : 'Revenim cât de repede putem cu o estimare pentru flota ' + esc(d.o) + '.'}</p>
${mock ? `<p style="margin:0 0 10px">Până atunci, uite cum ar arăta ${esc(d.o)} pe străzile orașului:</p><img src="cid:mock@mm" width="560" alt="Simulare: logo-ul tău pe scuter" style="max-width:100%;border-radius:10px;display:block;margin:0 0 8px"><p style="margin:0 0 16px;font-size:12px;color:#7A808C">Simulare orientativă. Macheta finală o facem împreună.</p>` : ''}
<p style="margin:0 0 16px">Ne putem auzi la telefon pentru a stabili toate detaliile, în funcție de obiectivele tale. Alege minimum 3 intervale orare în care ai fi disponibil:</p>
<p style="margin:0 0 16px">${btn(`${SITE}/programare.html?t=${encodeURIComponent(tok)}`, 'programează o discuție →')}</p>
<p style="margin:24px 0 0">Cu drag,<br><strong>Echipa Motion Media</strong><br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}
<p style="margin:24px 0 0;font-size:11px;color:#9A9690">Primești acest mesaj pentru că ai completat formularul de pe motionmedia.ro. Cum folosim datele tale: ${SITE}/confidentialitate.html<br>EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p></div>`;
    try {
      await t.sendMail({
        from: { name: FROM_NAME, address: process.env.SMTP_USER }, to: email,
        subject: brand && mock ? `${d.o}, uite-ți brandul în mișcare` : 'Am primit cererea ta — Motion Media',
        html, attachments: mock ? [{ filename: 'simulare-motion-media.jpg', path: mock, cid: 'mock@mm' }] : [],
      });
    } catch (e) { console.error('autoreply failed', e && e.message); }
  }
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
    validity: clean(q.validity, 40) || DEFAULTS.validity(),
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
<label>Subiectul e-mailului</label><input name="subject" value="${esc(ed.subject)}">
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
      html: `<div style="font-family:Arial,sans-serif;color:#0B1626"><h2 style="margin:0 0 6px">[PROGRAMARE] ${esc(d.o)}</h2><p style="margin:0 0 16px;color:#5B6270">${esc(d.n)} · ${esc(d.e || d.k)} · ${mode === 'video' ? 'discuție video' : 'apel telefonic la ' + esc(ph)}</p>
<p style="margin:0 0 8px"><strong>Variantele propuse (ora României).</strong> Apasă pe cea care ți se potrivește: se deschide pagina de confirmare, iar clientul primește invitația în calendar.</p>
<p>${slots.map((s) => btn(confirm(s), esc(slotLabel(s)))).join('<br>')}</p>${note ? `<p style="margin:16px 0 0"><strong>Nota clientului:</strong> ${esc(note)}</p>` : ''}</div>`,
    });
  } catch (e) { console.error('slots mail failed', e && e.message); return res.status(502).json({ ok: false, error: 'mail' }); }
  if (d.e) {
    try {
      await transport().sendMail({
        from: { name: FROM_NAME, address: process.env.SMTP_USER }, to: d.e, subject: 'Am primit variantele tale — Motion Media',
        html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px"><p>Bună, ${esc(firstName(d.n))},</p><p>Mulțumim! Am primit variantele tale pentru discuție:</p><ul>${slots.map((s) => `<li>${esc(slotLabel(s))}</li>`).join('')}</ul><p>Îți confirmăm una dintre ele cât de repede putem, iar invitația îți ajunge direct în calendar.</p><p style="margin:24px 0 0">Cu drag,<br><strong>Echipa Motion Media</strong><br>${PHONE} · office@motionmedia.ro · motionmedia.ro</p>${LOGO}${LEGAL}</div>`,
      });
    } catch (e) { console.error('slots ack failed', e && e.message); }
  }
  return res.status(200).json({ ok: true });
}

// Laura confirmă intervalul -> eveniment în calendar (cu Meet) + invitație către client
async function handleConfirm(req, res) {
  const q = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  const d = verify(q.t);
  if (!d || !d.sl) return html(res, 403, 'Link invalid', BAD);
  const label = slotLabel(d.sl), auto = GCAL_ON();
  const details = String(q.details || (d.md === 'video' ? '' : `Te sunăm noi la ${d.ph || d.k}.`)).slice(0, 500);
  const msg = String(q.msg || `Ne auzim ${label}. Invitația îți ajunge și în calendar.`).slice(0, 1500);
  if (req.method === 'POST' && q.action === 'send') {
    let meet = '', calLink = '';
    if (auto) {
      try { const r = await gcalEvent(d, d.sl, d.md, details); meet = r.meet; calLink = r.link; }
      catch (e) { console.error(e && e.message); return html(res, 502, 'Eroare calendar', `<h1>Evenimentul nu s-a creat</h1><p class="s">Google Calendar a refuzat cererea. Creează-l manual: <a href="${esc(gcalTemplate(d, d.sl, d.md, details))}" target="_blank">deschide în Google Calendar</a>.</p>`); }
    } else if (d.md === 'video' && !/^https?:\/\//.test(details.trim())) {
      return html(res, 400, 'Lipsește linkul', '<h1>Adaugă linkul de video</h1><p class="s">Pentru o discuție video, pune în câmpul „Detalii” linkul de Google Meet. Întoarce-te și completează-l.</p>');
    }
    const where = meet || details;
    if (d.e) {
      try {
        await transport().sendMail({
          from: { name: 'Laura Paveliu · Motion Media', address: process.env.SMTP_USER }, to: d.e, bcc: auto ? undefined : (process.env.LEAD_TO || process.env.SMTP_USER),
          subject: `Confirmat: Motion Media × ${d.o}, ${label}`,
          html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px"><p>Bună, ${esc(firstName(d.n))},</p><p>${esc(msg).replace(/\n/g, '<br>')}</p><p style="background:#EDEAE6;border-radius:10px;padding:14px 16px"><strong>${esc(label)}</strong> (ora României), 30 de minute<br>${d.md === 'video' ? 'Discuție video' : 'Apel telefonic'}${where ? '<br>' + (/^https?:\/\//.test(where) ? `<a href="${esc(where)}">${esc(where)}</a>` : esc(where)) : ''}</p>${SIGN}${LEGAL}</div>`,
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
${d.e ? `<label>Mesajul către client</label><textarea name="msg">${esc(msg)}</textarea>` : '<div class="warn">Clientul a lăsat doar telefon. Evenimentul se adaugă doar în calendarul tău.</div>'}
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
