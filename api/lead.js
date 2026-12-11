// Motion Media: formular de contact -> e-mailuri (Google Workspace SMTP) + aprobarea ofertei.
// Variabile de mediu (Vercel > Project > Settings > Environment Variables):
//   SMTP_USER       office@motionmedia.ro
//   SMTP_PASS       parola de aplicație Google (16 caractere) a contului de mai sus
//   APPROVE_SECRET  un șir lung, aleator (semnează linkurile de aprobare)
//   LEAD_TO         (opțional) unde ajung cererile; implicit SMTP_USER
//   SITE_URL        (opțional) implicit https://motionmedia.ro
//   PHONE           (opțional) telefonul din oferta trimisă clienților

const crypto = require('crypto');
const nodemailer = require('nodemailer');

const SITE = (process.env.SITE_URL || 'https://motionmedia.ro').replace(/\/$/, '');
const PHONE = process.env.PHONE || '0745 222 082';
const FROM_NAME = 'Motion Media';

const PACKAGES = [
  { name: 'Pilot', range: '30–99', min: 30, price: 120 },
  { name: 'Cartier', range: '100–199', min: 100, price: 110 },
  { name: 'Oraș', range: '200–299', min: 200, price: 95 },
  { name: 'Takeover', range: '300+', min: 300, price: 80 },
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
  intro: (d) => `Îți mulțumim pentru interesul față de Motion Media. Mai jos găsești oferta pentru campania ${d.o} pe cutiile scuterelor de livrare din ${d.c}.`,
  note: () => '',
  validity: () => '30 de zile',
};

function offerHtml(d, ed) {
  const sel = PACKAGES.find((p) => p.range === d.s);
  const rows = PACKAGES.map((p) => {
    const on = sel && p.range === sel.range;
    const st = on ? 'background:#0B1626;color:#EDEAE6;font-weight:600' : 'color:#0B1626';
    return `<tr><td style="padding:10px 12px;border-bottom:1px solid #E2DED8;${st}">${p.name}${on ? ' · ales de tine' : ''}</td><td style="padding:10px 12px;border-bottom:1px solid #E2DED8;${st}">${p.range} scutere</td><td style="padding:10px 12px;border-bottom:1px solid #E2DED8;text-align:right;${st}">${eur(p.price)}</td></tr>`;
  }).join('');
  const example = sel
    ? `<p style="margin:0 0 16px">Exemplu pentru pachetul ales: <strong>${sel.min} scutere × ${eur(sel.price)} = ${eur(sel.min * sel.price)} pe lună</strong>, plus TVA.</p>`
    : `<p style="margin:0 0 16px">Alegem împreună pachetul potrivit, în funcție de zonele și de perioada campaniei.</p>`;
  const note = ed.note ? `<p style="margin:0 0 16px">${esc(ed.note).replace(/\n/g, '<br>')}</p>` : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">Bună, ${esc(firstName(d.n))},</p>
<p style="margin:0 0 16px">${esc(ed.intro).replace(/\n/g, '<br>')}</p>
<p style="margin:24px 0 8px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#5B6270">Pachete · preț pe scuter, pe lună</p>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:14px;margin:0 0 16px">${rows}</table>
${example}
<p style="margin:24px 0 8px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#5B6270">Ce primești</p>
<ul style="margin:0 0 16px;padding-left:20px">
<li>Reclama ta pe cutiile scuterelor, la nivelul ochilor, în tot traficul orașului.</li>
<li>Raport GPS cu traseele reale ale scuterelor pe durata campaniei.</li>
<li>Macheta grafică, pe care o aprobi tu înainte de producție.</li>
</ul>
<p style="margin:24px 0 8px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#5B6270">De știut</p>
<ul style="margin:0 0 16px;padding-left:20px">
<li>Producția materialelor: între €35 și €50 pe scuter, o singură dată.</li>
<li>Exclusivitate pe categoria ta de produse: +20–30% la prețul pachetului.</li>
<li>Prețurile sunt în euro, fără TVA. Facturăm în lei, la cursul BNR din ziua facturării.</li>
<li>Oferta este valabilă ${esc(ed.validity)} de la data trimiterii.</li>
</ul>
${note}
<p style="margin:0 0 16px">Dacă vrei să mergem mai departe, răspunde la acest e-mail sau sună-ne la ${esc(PHONE)}. Stabilim împreună zonele, perioada și macheta.</p>
<p style="margin:24px 0 0">Cu drag,<br><strong>Laura Paveliu</strong><br>Director Comercial · Motion Media<br>${esc(PHONE)} · office@motionmedia.ro · motionmedia.ro</p>
<p style="margin:24px 0 0;font-size:11px;color:#9A9690">EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p>
</div>`;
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
  if (!STARTS.includes(d.st)) d.st = '';
  const email = isMail(d.k) ? d.k : '';

  const img = (v, re, max) => (typeof v === 'string' && re.test(v) && v.length <= max ? v : null);
  const mock = d.p === 'brand' ? img(b.mockup, /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, 2_000_000) : null;
  const logo = d.p === 'brand' ? img(b.logo, /^data:image\/png;base64,[A-Za-z0-9+/=]+$/, 2_000_000) : null;
  const logoName = clean(b.logoName, 80).replace(/[^\w.\- ]/g, '') || 'logo.png';

  const tag = d.p === 'brand' ? '[BRAND]' : '[FLOTĂ]';
  const rows = [
    ['Profil', d.p === 'brand' ? 'Brand' : 'Flotă de scutere'], ['Nume', d.n], [d.p === 'brand' ? 'Brand' : 'Firmă / flotă', d.o],
    ['Contact', d.k], ['Oraș', d.c], ['Scutere', d.s], ['Start', d.st], ['Logo', logo ? 'atașat, cu simularea' : ''],
  ];

  let draft = '';
  if (d.p === 'brand') {
    const ed = { intro: DEFAULTS.intro(d), note: '', validity: DEFAULTS.validity() };
    const link = `${SITE}/api/lead?a=review&t=${encodeURIComponent(sign({ ...d, e: email, ts: Date.now() }))}`;
    draft = `<h3 style="font-family:Arial,sans-serif;margin:32px 0 8px">Ciorna ofertei</h3>
<p style="font-family:Arial,sans-serif;font-size:14px;color:#5B6270;margin:0 0 12px">${email ? 'Verific-o, modific-o dacă vrei, apoi trimite-o clientului dintr-un singur click.' : 'Clientul a lăsat doar telefon: sună-l. Poți folosi textul de mai jos ca reper.'}</p>
${email ? `<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#CAD49A;color:#0B1626;padding:14px 22px;border-radius:999px;font-family:Arial,sans-serif;font-weight:bold;text-decoration:none">Verifică și trimite oferta →</a></p>` : ''}
<div style="border:1px solid #E2DED8;border-radius:12px;padding:20px">${offerHtml(d, ed)}</div>`;
  }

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
      html: `<div style="font-family:Arial,sans-serif;color:#0B1626"><h2 style="margin:0 0 16px">${tag} ${esc(d.o)}</h2>${leadTable(rows)}${mock ? '<p style="margin:20px 0 6px;font-family:Arial,sans-serif">Simularea trimisă clientului:</p><img src="cid:mock@mm" width="560" style="max-width:100%;border-radius:8px">' : ''}${draft}</div>`,
      attachments: atts,
    });
  } catch (e) {
    console.error('lead mail failed', e && e.message);
    return res.status(502).json({ ok: false, error: 'mail' });
  }

  // confirmare automată pentru client (doar dacă a lăsat e-mail)
  if (email) {
    const brand = d.p === 'brand';
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0B1626;max-width:600px">
<p style="margin:0 0 16px">Bună, ${esc(firstName(d.n))},</p>
<p style="margin:0 0 16px">Am primit cererea ta. ${brand ? 'Revenim în cel mult o zi lucrătoare cu oferta pentru ' + esc(d.o) + '.' : 'Revenim în cel mult o zi lucrătoare cu o estimare pentru flota ' + esc(d.o) + '.'}</p>
${mock ? `<p style="margin:0 0 10px">Până atunci, uite cum ar arăta ${esc(d.o)} pe străzile orașului:</p><img src="cid:mock@mm" width="560" alt="Simulare: logo-ul tău pe cutia scuterului" style="max-width:100%;border-radius:10px;display:block;margin:0 0 8px"><p style="margin:0 0 16px;font-size:12px;color:#7A808C">Simulare orientativă. Macheta finală o facem împreună.</p>` : ''}
<p style="margin:0 0 16px">Dacă vrei să ne spui ceva până atunci, răspunde direct la acest e-mail.</p>
<p style="margin:24px 0 0">Cu drag,<br><strong>Echipa Motion Media</strong><br>office@motionmedia.ro · motionmedia.ro</p>
<p style="margin:24px 0 0;font-size:11px;color:#9A9690">Primești acest mesaj pentru că ai completat formularul de pe motionmedia.ro. Cum folosim datele tale: ${SITE}/confidentialitate.html<br>EVN CREACTIV SOLUTIONS SRL · CUI 48725895 · J2023016418405 · Intr. Gheorghe Simionescu nr. 19, Sector 1, București</p></div>`;
    try {
      await t.sendMail({
        from: { name: FROM_NAME, address: process.env.SMTP_USER }, to: email,
        subject: brand ? (mock ? `${d.o}, uite-ți brandul în mișcare` : 'Am primit cererea ta — Motion Media') : 'Am primit cererea ta — Motion Media',
        html, attachments: mock ? [{ filename: 'simulare-motion-media.jpg', path: mock, cid: 'mock@mm' }] : [],
      });
    } catch (e) { console.error('autoreply failed', e && e.message); }
  }
  return res.status(200).json({ ok: true });
}

// ---------- pagina de verificare și trimitere ----------
function page(title, body) {
  return `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{margin:0;background:#EDEAE6;font-family:Arial,Helvetica,sans-serif;color:#0B1626}.w{max-width:680px;margin:0 auto;padding:24px 18px 60px}h1{font-size:26px;letter-spacing:-.5px;margin:8px 0 6px}p.s{color:#5B6270;margin:0 0 22px;font-size:14px}label{display:block;font-size:13px;color:#5B6270;margin:18px 0 6px}input,textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border:1px solid #9AA0AA;border-radius:10px;background:#fff;color:#0B1626}textarea{min-height:110px}.row{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0}button{font:inherit;font-weight:bold;min-height:48px;padding:0 22px;border-radius:999px;border:1px solid #0B1626;cursor:pointer}.go{background:#CAD49A;border-color:#CAD49A}.pv{background:transparent}.box{background:#fff;border-radius:14px;padding:20px;margin-top:10px}.ok{background:#0B1626;color:#EDEAE6;border-radius:14px;padding:24px}.warn{background:#FFF4D6;border-radius:10px;padding:12px 14px;font-size:14px}</style></head><body><div class="w">${body}</div></body></html>`;
}

async function handleReview(req, res) {
  const q = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  const d = verify(q.t);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!d) return res.status(403).send(page('Link invalid', '<h1>Linkul nu mai este valabil</h1><p class="s">Linkul a expirat sau a fost modificat. Ia datele din e-mailul cererii și trimite oferta manual.</p>'));
  const ed = {
    subject: clean(q.subject, 150) || DEFAULTS.subject(d),
    intro: String(q.intro || DEFAULTS.intro(d)).slice(0, 2000),
    note: String(q.note || '').slice(0, 2000),
    validity: clean(q.validity, 40) || DEFAULTS.validity(),
  };
  if (req.method === 'POST' && q.action === 'send') {
    if (!d.e) return res.status(400).send(page('Fără e-mail', '<h1>Clientul nu a lăsat e-mail</h1>'));
    try {
      await transport().sendMail({
        from: { name: 'Laura Paveliu · Motion Media', address: process.env.SMTP_USER }, to: d.e,
        bcc: process.env.LEAD_TO || process.env.SMTP_USER, subject: ed.subject, html: offerHtml(d, ed),
      });
    } catch (e) {
      console.error('offer mail failed', e && e.message);
      return res.status(502).send(page('Eroare', '<h1>Oferta nu a plecat</h1><p class="s">Serverul de e-mail a refuzat mesajul. Încearcă din nou peste câteva minute.</p>'));
    }
    return res.status(200).send(page('Trimis', `<div class="ok"><h1 style="margin:0 0 8px">Oferta a plecat.</h1><p style="margin:0;color:#A9B2C0">Trimisă către ${esc(d.e)}. O copie a ajuns în căsuța office@.</p></div>`));
  }
  const form = `<h1>Oferta pentru ${esc(d.o)}</h1><p class="s">${esc(d.n)} · ${esc(d.e || d.k)} · ${esc(d.c)} · ${esc(d.s)} scutere${d.st ? ' · start: ' + esc(d.st) : ''}</p>
<div class="warn">Linkul poate trimite oferta de mai multe ori. Dacă ai trimis-o deja, nu o retrimite.</div>
<form method="post" action="/api/lead?a=review">
<input type="hidden" name="t" value="${esc(q.t)}">
<label>Subiectul e-mailului</label><input name="subject" value="${esc(ed.subject)}">
<label>Primul paragraf</label><textarea name="intro">${esc(ed.intro)}</textarea>
<label>Notă personală (opțional, apare înainte de încheiere)</label><textarea name="note" placeholder="ex.: Pentru o campanie de 3 luni îți putem oferi...">${esc(ed.note)}</textarea>
<label>Valabilitatea ofertei</label><input name="validity" value="${esc(ed.validity)}">
<div class="row"><button class="pv" name="action" value="preview">actualizează previzualizarea</button>${d.e ? '<button class="go" name="action" value="send">trimite oferta clientului →</button>' : ''}</div>
</form>
<label>Previzualizare</label><div class="box">${offerHtml(d, ed)}</div>`;
  return res.status(200).send(page('Verifică oferta', form));
}

module.exports = async (req, res) => {
  const a = (req.query && req.query.a) || '';
  if (a === 'review') return handleReview(req, res);
  if (req.method === 'POST') return handleLead(req, res);
  res.setHeader('Allow', 'POST');
  return res.status(405).json({ ok: false });
};
module.exports.offerHtml = offerHtml;
module.exports.sign = sign;
module.exports.verify = verify;
