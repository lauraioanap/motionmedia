/* Motion Media — statistici și pixeli, cu acord pentru cookie-uri.
   Completează ID-urile de mai jos. Un ID gol = acel instrument nu se încarcă.
   Vercel Web Analytics nu folosește cookie-uri și se încarcă fără banner. */
(function () {
  var CFG = {
    vercelPath: '',   // din Vercel → Analytics → Enable; ex. '/a1b2c3' (fără /script.js)
    ga4: '',          // Google Analytics 4, ex. 'G-XXXXXXXXXX'
    meta: '',         // Meta Pixel ID, ex. '123456789012345'
    tiktok: '',       // TikTok Pixel ID, ex. 'CABCDE1234567890'
    linkedin: ''      // LinkedIn Insight Tag partner ID, ex. '1234567'
  };
  var KEY = 'mm-consent-v1', VERSION = '2026-12-11';

  /* 1. Statistici fără cookie-uri (Vercel Web Analytics) */
  if (CFG.vercelPath) {
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    add(CFG.vercelPath.replace(/\/$/, '') + '/script.js');
  }

  var needAnalytics = !!CFG.ga4, needMarketing = !!(CFG.meta || CFG.tiktok || CFG.linkedin);
  var forcePreview = /[?&]cookie-preview\b/.test(location.search);
  if (!needAnalytics && !needMarketing && !forcePreview) { hideFooterLinks(); return; }

  function add(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(c) { c.v = VERSION; c.t = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  function hideFooterLinks() { document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('[data-cookie-settings]'), function (a) { a.style.display = 'none'; var p = a.previousSibling; if (p && p.nodeType === 3) p.nodeValue = p.nodeValue.replace(/\s*·\s*$/, ''); }); }); }

  var loaded = {};
  function apply(c) {
    if (c.analytics && CFG.ga4 && !loaded.ga4) {
      loaded.ga4 = 1; add('https://www.googletagmanager.com/gtag/js?id=' + CFG.ga4);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', CFG.ga4, { anonymize_ip: true });
    }
    if (c.marketing && CFG.meta && !loaded.meta) {
      loaded.meta = 1;
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', CFG.meta); fbq('track', 'PageView');
    }
    if (c.marketing && CFG.tiktok && !loaded.tiktok) {
      loaded.tiktok = 1;
      !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"]; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } }; for (var i = 0; i < ttq.methods.length; i++)ttq.setAndDefer(ttq, ttq.methods[i]); ttq.load = function (e, n) { var i = "https://analytics.tiktok.com/i18n/pixel/events.js"; ttq._i = ttq._i || {}, ttq._i[e] = [], ttq._i[e]._u = i, ttq._t = ttq._t || {}, ttq._t[e] = +new Date, ttq._o = ttq._o || {}, ttq._o[e] = n || {}; var o = d.createElement("script"); o.type = "text/javascript", o.async = !0, o.src = i + "?sdkid=" + e + "&lib=" + t; var a = d.getElementsByTagName("script")[0]; a.parentNode.insertBefore(o, a) }; ttq.load(CFG.tiktok); ttq.page(); }(window, document, 'ttq');
    }
    if (c.marketing && CFG.linkedin && !loaded.linkedin) {
      loaded.linkedin = 1;
      window._linkedin_partner_id = CFG.linkedin; window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || []; window._linkedin_data_partner_ids.push(CFG.linkedin);
      add('https://snap.licdn.com/li.lms-analytics/insight.min.js');
    }
  }

  /* Conversie: formularul trimis cu succes declanșează evenimentul 'mm:lead' */
  window.addEventListener('mm:lead', function (e) {
    var p = (e && e.detail && e.detail.profile) || '';
    if (window.gtag && loaded.ga4) gtag('event', 'generate_lead', { profile: p });
    if (window.fbq && loaded.meta) fbq('track', 'Lead', { content_category: p });
    if (window.ttq && loaded.tiktok) ttq.track('SubmitForm', { content_type: p });
  });

  /* 2. Bannerul (butoanele „Refuz” și „Accept” au aceeași formă și vizibilitate) */
  var css = '#mmck{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin-left:auto;background:#0B1626;color:#EDEAE6;border-radius:14px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px/1.5 "Inter Tight",system-ui,sans-serif}'
    + '#mmck p{margin:0 0 14px;color:#C9CED6}#mmck a{color:#CAD49A}#mmck strong{color:#EDEAE6;font-weight:600}'
    + '#mmck .r{display:flex;gap:8px;flex-wrap:wrap}#mmck button{flex:1 1 0;min-height:46px;min-width:0;padding:0 8px;border-radius:999px;border:1px solid #CAD49A;font:12px "JetBrains Mono",ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}'
    + '#mmck .y,#mmck .n{background:#CAD49A;color:#0B1626}#mmck .s{background:transparent;color:#EDEAE6;border-color:#4A5566}'
    + '#mmck .opt{display:none;margin:0 0 14px}#mmck.o .opt{display:block}#mmck label{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid #1E2A3C}#mmck input{margin-top:4px;accent-color:#CAD49A;width:18px;height:18px}'
    + '#mmck label span{color:#A9B2C0;font-size:13px}#mmck label b{display:block;color:#EDEAE6;font-weight:600;font-size:14px}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstChild; }
  function show(prev) {
    if (document.getElementById('mmck')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var b = el('<div id="mmck" role="dialog" aria-live="polite" aria-label="Setări cookie">'
      + '<p><strong>Cookie-uri, doar cu acordul tău.</strong> Folosim cookie-uri de analiză și de marketing ca să vedem ce funcționează pe site și să-ți arătăm reclame relevante. Detalii în <a href="confidentialitate.html#cookie">Politica de confidențialitate</a>. Poți schimba oricând alegerea din „Setări cookie”, în subsolul paginii.</p>'
      + '<div class="opt">'
      + '<label><input type="checkbox" checked disabled><span><b>Necesare</b>Țin minte alegerea ta. Mereu active.</span></label>'
      + (needAnalytics ? '<label><input type="checkbox" id="mmck-a"><span><b>Analiză</b>Google Analytics: câte persoane vizitează site-ul și ce pagini citesc.</span></label>' : '')
      + (needMarketing ? '<label><input type="checkbox" id="mmck-m"><span><b>Marketing</b>' + [CFG.meta && 'Meta (Facebook, Instagram)', CFG.tiktok && 'TikTok', CFG.linkedin && 'LinkedIn'].filter(Boolean).join(', ') + '<span>: măsurăm reclamele și îți putem arăta reclame Motion Media pe aceste platforme.</span></span></label>' : '')
      + '</div>'
      + '<div class="r"><button type="button" class="n">Refuz</button><button type="button" class="s">Setări</button><button type="button" class="y">Accept</button></div></div>');
    document.body.appendChild(b);
    var a = b.querySelector('#mmck-a'), m = b.querySelector('#mmck-m');
    if (prev) { if (a) a.checked = !!prev.analytics; if (m) m.checked = !!prev.marketing; }
    function done(c) { save(c); b.remove(); if (c.analytics || c.marketing) apply(c); else if (prev && (prev.analytics || prev.marketing)) location.reload(); }
    b.querySelector('.n').onclick = function () { done({ analytics: false, marketing: false }); };
    b.querySelector('.y').onclick = function () { done({ analytics: needAnalytics, marketing: needMarketing }); };
    var s = b.querySelector('.s');
    s.onclick = function () {
      if (!b.classList.contains('o')) { b.classList.add('o'); s.textContent = 'Salvez alegerea'; return; }
      done({ analytics: !!(a && a.checked), marketing: !!(m && m.checked) });
    };
  }
  window.mmCookieSettings = function () { show(read()); };
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-cookie-settings]'); if (t) { e.preventDefault(); window.mmCookieSettings(); } });

  var c = read();
  if (c && c.v === VERSION && !forcePreview) apply(c);
  else if (document.body) show(null); else document.addEventListener('DOMContentLoaded', function () { show(null); });
})();
