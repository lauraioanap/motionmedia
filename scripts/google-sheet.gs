/**
 * Motion Media — copie a cererilor în Google Sheet + reamintire automată după 48 h.
 *
 * Instalare (o singură dată, din contul office@motionmedia.ro):
 * 1. Creează un Google Sheet nou, de ex. „Motion Media — Cereri”.
 * 2. Extensii → Apps Script. Șterge codul existent și lipește tot acest fișier. Salvează.
 * 3. Setări proiect (rotița) → Proprietăți script → adaugă SECRET = același șir ca SHEET_SECRET din Vercel.
 * 4. Din lista de funcții alege „setup” și apasă Rulează. Acceptă permisiunile (Sheets + Gmail).
 * 5. Implementare → Implementare nouă → tip „Aplicație web”:
 *      Execută ca: Eu (office@motionmedia.ro) · Cine are acces: Oricine.
 *    Copiază URL-ul aplicației web și pune-l în Vercel ca SHEET_WEBHOOK. Redeploy.
 *
 * Ce face:
 * - fiecare cerere de pe site devine un rând (status „nou”);
 * - când clientul alege intervale → status „intervale propuse”; când confirmi → „confirmat”;
 * - o dată pe oră verifică cererile cu status „nou”, cu e-mail, mai vechi de 48 h și fără reamintire,
 *   și trimite o singură reamintire, în limba clientului.
 */

const SHEET = 'Cereri';
const COLS = ['ID', 'Primită la', 'Profil', 'Nume', 'Brand / firmă', 'Contact', 'E-mail', 'Oraș', 'Scutere', 'Start', 'Limba', 'Logo',
  'Status', 'Intervale propuse', 'Mod', 'Telefon apel', 'Interval confirmat', 'Reamintire trimisă', 'Link programare', 'TS', 'Subiect reamintire', 'HTML reamintire'];
const C = Object.fromEntries(COLS.map((c, i) => [c, i + 1]));
const HOURS = 48;

function sh_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SHEET);
  if (!s) { s = ss.insertSheet(SHEET); s.appendRow(COLS); s.setFrozenRows(1); s.getRange(1, 1, 1, COLS.length).setFontWeight('bold');
    s.hideColumns(C['TS'], 3); }
  return s;
}

function setup() {
  sh_();
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('remind').timeBased().everyHours(1).create();
}

function rowOf_(s, id) {
  const ids = s.getRange(2, 1, Math.max(s.getLastRow() - 1, 1), 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

function doPost(e) {
  const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false }); }
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
  if (!secret || b.secret !== secret) return out({ ok: false, error: 'secret' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const s = sh_();
    if (b.type === 'lead') {
      const r = new Array(COLS.length).fill('');
      const set = (k, v) => { r[C[k] - 1] = v == null ? '' : v; };
      set('ID', b.id); set('Primită la', b.when); set('Profil', b.profile); set('Nume', b.name); set('Brand / firmă', b.org);
      set('Contact', b.contact); set('E-mail', b.email); set('Oraș', b.city); set('Scutere', b.scooters); set('Start', b.start);
      set('Limba', String(b.lang || '').toUpperCase()); set('Logo', b.logo); set('Status', 'nou'); set('Link programare', b.link);
      set('TS', b.ts); set('Subiect reamintire', b.remindSubject); set('HTML reamintire', b.remindHtml);
      s.appendRow(r.map((v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v)));
    } else if (b.type === 'slots' || b.type === 'confirmed') {
      const row = rowOf_(s, b.id);
      if (row) {
        if (b.type === 'slots') {
          s.getRange(row, C['Status']).setValue('intervale propuse');
          s.getRange(row, C['Intervale propuse']).setValue(b.slots || '');
          s.getRange(row, C['Mod']).setValue(b.mode || '');
          s.getRange(row, C['Telefon apel']).setValue(b.phone ? "'" + b.phone : '');
        } else {
          s.getRange(row, C['Status']).setValue('confirmat');
          s.getRange(row, C['Interval confirmat']).setValue(b.slot || '');
        }
      }
    }
    return out({ ok: true });
  } finally { lock.releaseLock(); }
}

function remind() {
  const s = sh_(), n = s.getLastRow() - 1;
  if (n < 1) return;
  const v = s.getRange(2, 1, n, COLS.length).getValues(), now = Date.now();
  v.forEach((r, i) => {
    const g = (k) => r[C[k] - 1];
    if (g('Status') !== 'nou' || !g('E-mail') || g('Reamintire trimisă') || !g('HTML reamintire')) return;
    const ts = Date.parse(g('TS'));
    if (!ts || now - ts < HOURS * 3600e3) return;
    GmailApp.sendEmail(g('E-mail'), g('Subiect reamintire'), '', { htmlBody: g('HTML reamintire'), name: 'Motion Media' });
    s.getRange(i + 2, C['Reamintire trimisă']).setValue(Utilities.formatDate(new Date(), 'Europe/Bucharest', 'dd.MM.yyyy HH:mm'));
  });
}
