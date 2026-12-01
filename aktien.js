/* Aktien-Bereich der Bilanz-App: Import, Watchlist & Ranking, Detail, (später) Depot, Sparpläne, Logbuch, Screening.
   Grundprinzip: „Claude sammelt, die App rechnet und zeigt“. Gerechnet wird NUR in aktien-kern.js (AK).
   Sicherheit: Importiertes JSON ist nicht vertrauenswürdig. Alles läuft durch pruefeEingabe() (Struktur, Zahlen,
   Wertebereiche, Textlängen, nur https-Links). Texte nur über api.esc() oder textContent ins HTML. Kein eval.
   Eingebunden von app.js über BilanzAktien.init(api). */
(function () {
'use strict';
let api = null;
const AK = window.AK;
const E = s => api.esc(s);

/* ================= Grundlagen ================= */
const MAX_BYTES = 5 * 1024 * 1024, MAX_TAGE = 300;
const SEKTOREN = { allgemein: 'Allgemein', software: 'Software', halbleiter: 'Halbleiter', industrie_robotik: 'Industrie/Robotik',
  biotech_pharma: 'Biotech/Pharma', fruehphase: 'Frühphase', finanz: 'Bank/Versicherung' };
const FIN_KEYS = ['umsatz', 'bruttogewinn', 'ebit', 'ebitda', 'nettogewinn', 'operativer_cf', 'capex', 'sbc', 'bilanzsumme',
  'eigenkapital', 'nettoverschuldung', 'zinsaufwand', 'aktien_verwaessert'];
// [min, max] je Feld; Renditen als Dezimalzahl
const MARKT_KEYS = { ev: [-1e15, 1e15], marktkap: [0, 1e15], kurs_fuer_marktkap: [0, 1e9], beta: [-10, 10], rendite_12_1: [-1, 100],
  sma200_abstand: [-1, 100], umsatzwachstum_erwartet: [-1, 100], kgv_fwd: [-1e5, 1e5], eps_wachstum_erwartet: [-100, 100],
  verwaesserung: [-1, 10], zinsdeckung: [-1e6, 1e6], ttm_umsatz: [-1e15, 1e15], ttm_fcf: [-1e15, 1e15], ttm_ebit: [-1e15, 1e15],
  eps_revision_3m: [-10, 10] };
const TECH_KEYS = { kurs: [1e-6, 1e9], sma50: [1e-6, 1e9], sma200: [1e-6, 1e9], sma200_vor_20t: [1e-6, 1e9], rsi14: [0, 100],
  atr14: [0, 1e9], hoch52: [1e-6, 1e9], tief52: [1e-6, 1e9], rendite_12m: [-1, 1000], rendite_6m: [-1, 1000], rendite_benchmark_12m: [-1, 1000] };
const KAT_KEYS = { eps_revision_3m: [-10, 10], ueberraschung: [-100, 100], kursreaktion: [-10, 10] };

const ctrl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;
const txt = (s, max) => (typeof s === 'string' ? s.replace(ctrl, '').trim().slice(0, max) : null);
const istDatum = s => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
};
const zuDatum = s => {   // akzeptiert JJJJ-MM-TT und TT.MM.JJJJ
  if (istDatum(s)) return s;
  const m = typeof s === 'string' && /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s.trim());
  if (m) { const x = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); if (istDatum(x)) return x; }
  return null;
};
const zahlOk = (v, [lo, hi]) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const isObj = o => o != null && typeof o === 'object' && !Array.isArray(o);
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
const idVon = t => 'a-' + String(t).toUpperCase().replace(/[^A-Z0-9.\-]/g, '_').slice(0, 30);
const dTage = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
function handelstage(von, bis) {   // Werktage nach „von“ bis einschließlich „bis“ (ohne Feiertage)
  let n = 0; const d = new Date(von + 'T00:00:00Z'), e = Date.parse(bis + 'T00:00:00Z');
  for (let i = 0; i < 4000; i++) { d.setUTCDate(d.getUTCDate() + 1); if (d > e) break; const w = d.getUTCDay(); if (w && w < 6) n++; }
  return n;
}
const NF = new Map();
const zahl = (v, st = 2) => { if (v == null || !Number.isFinite(v)) return '–'; if (!NF.has(st)) NF.set(st, new Intl.NumberFormat('de-DE', { minimumFractionDigits: st, maximumFractionDigits: st })); return NF.get(st).format(v).replace('-', '−'); };
const preis = (v, w) => zahl(v) + (w ? ' ' + w : '');
const pz = (v, st = 0) => (v == null || !Number.isFinite(v) ? '–' : zahl(v * 100, st) + ' %');
const sc = v => (v == null ? '–' : String(Math.round(v)));

/* ================= Eingangsprüfung (nicht vertrauenswürdiges JSON) ================= */
function pruefeEingabe(o, nr) {
  const fehler = [], warn = [], fehlt = [];
  const w = (t) => warn.push(t);
  if (!isObj(o)) return { fehler: ['Eintrag ' + nr + ' ist kein Objekt'], warn, fehlt };
  const d = {};
  if (o.format != null && o.format !== 'aktienanalyse-v3') w('Unbekanntes Format „' + txt(String(o.format), 40) + '“ – erwartet „aktienanalyse-v3“');
  d.ticker = txt(o.ticker, 20);
  if (!d.ticker || !/^[A-Za-z0-9.\-:_^ ]{1,20}$/.test(d.ticker)) fehler.push('Ticker fehlt oder enthält ungültige Zeichen');
  d.name = txt(o.name, 120) || d.ticker || '';
  if (!txt(o.name, 120)) w('Name fehlt – der Ticker wird angezeigt');
  if (o.isin != null) { const i = txt(o.isin, 12); if (i && /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(i)) d.isin = i; else w('ISIN ungültig – weggelassen'); }
  if (o.boerse != null) d.boerse = txt(o.boerse, 20);
  const wa = txt(o.waehrung, 3);
  if (wa && /^[A-Z]{3}$/.test(wa)) d.waehrung = wa; else { d.waehrung = null; w('Währung fehlt oder ungültig'); }
  d.art = o.art === 'etf' ? 'etf' : 'einzelaktie';
  if (o.art != null && o.art !== 'etf' && o.art !== 'einzelaktie') w('Unbekannte Art „' + txt(String(o.art), 20) + '“ – als Einzelaktie behandelt');
  const sek = txt(o.sektor, 30);
  if (sek === 'finanz') fehler.push('Banken und Versicherungen (Sektor „finanz“) bewertet das Modell nicht (Abschnitt 2.1)');
  else if (sek && Object.prototype.hasOwnProperty.call(AK.PROFILE, sek)) d.sektor = sek;
  else { d.sektor = 'allgemein'; if (d.art !== 'etf') w('Sektorprofil ' + (sek ? '„' + sek + '“ unbekannt' : 'fehlt') + ' – es gilt „allgemein“'); }
  d.analyse_datum = zuDatum(o.analyse_datum);
  if (!d.analyse_datum) { d.analyse_datum = api.today(); w('Analysedatum fehlt – heute eingesetzt'); }
  if (d.analyse_datum > api.today()) w('Analysedatum liegt in der Zukunft');
  if (o.steuersatz != null) { if (zahlOk(o.steuersatz, [0, 0.8])) d.steuersatz = o.steuersatz; else w('Steuersatz ungültig – 21 % angenommen'); }

  // finanzen
  if (d.art !== 'etf') {
    if (!isObj(o.finanzen)) { fehler.push('„finanzen“ fehlt'); }
    else {
      const f = {}; let len = null;
      for (const k of Object.keys(o.finanzen)) {
        const v = o.finanzen[k];
        if (k === 'geschaeftsjahre') {
          if (Array.isArray(v) && v.length <= 10 && v.every(x => Number.isInteger(x) && x > 1900 && x < 2200)) f.geschaeftsjahre = v.slice();
          else w('Geschäftsjahre ungültig – weggelassen');
          continue;
        }
        if (!FIN_KEYS.includes(k)) { w('Unbekanntes Feld finanzen.' + txt(k, 30) + ' ignoriert'); continue; }
        if (v == null) continue;
        if (!Array.isArray(v) || !v.length || v.length > 10) { fehler.push('finanzen.' + k + ' muss eine Liste mit 1–10 Jahren sein'); continue; }
        const arr = v.map(x => (x == null || (typeof x === 'number' && Number.isNaN(x)) ? NaN : (typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e13 ? x : undefined)));
        if (arr.some(x => x === undefined)) { fehler.push('finanzen.' + k + ' enthält ungültige Werte'); continue; }
        if (len != null && arr.length !== len) { fehler.push('finanzen: Zeitreihen haben unterschiedliche Längen (' + k + ')'); continue; }
        len = arr.length; f[k] = arr;
      }
      if (!f.umsatz) fehler.push('finanzen.umsatz fehlt');
      for (const k of ['bruttogewinn', 'ebit', 'operativer_cf', 'capex', 'eigenkapital', 'nettoverschuldung', 'bilanzsumme']) if (!f[k]) fehlt.push('finanzen.' + k);
      d.finanzen = f;
    }
  } else d.finanzen = {};

  // markt
  const mk = {};
  if (isObj(o.markt)) {
    for (const k of Object.keys(o.markt)) {
      const v = o.markt[k];
      if (!Object.prototype.hasOwnProperty.call(MARKT_KEYS, k)) { w('Unbekanntes Feld markt.' + txt(k, 30) + ' ignoriert'); continue; }
      if (v === null) { mk[k] = null; continue; }
      if (zahlOk(v, MARKT_KEYS[k])) mk[k] = v; else w('markt.' + k + ' ungültig – weggelassen');
    }
  } else if (d.art !== 'etf') fehler.push('„markt“ fehlt');
  d.markt = mk;

  // technik + Tageskurse
  const t = {}, ot = isObj(o.technik) ? o.technik : null;
  if (!ot) fehler.push('„technik“ fehlt');
  let tk = [];
  if (ot) {
    for (const k of Object.keys(TECH_KEYS)) if (ot[k] != null) { if (zahlOk(ot[k], TECH_KEYS[k])) t[k] = ot[k]; else w('technik.' + k + ' ungültig – weggelassen'); }
    if (ot.kurs_datum != null) { const kd = zuDatum(ot.kurs_datum); if (kd) t.kurs_datum = kd; else w('Kursdatum ungültig'); }
    if (ot.kurs_alter_tage != null) { if (Number.isInteger(ot.kurs_alter_tage) && ot.kurs_alter_tage >= 0 && ot.kurs_alter_tage < 4000) t.kurs_alter_tage = ot.kurs_alter_tage; else w('kurs_alter_tage ungültig'); }
    if (ot.tageskurse != null) {
      if (!Array.isArray(ot.tageskurse) || ot.tageskurse.length > 5000) fehler.push('technik.tageskurse muss eine Liste sein (höchstens 5000 Tage)');
      else {
        let bad = 0;
        const m = new Map();
        for (const r of ot.tageskurse) {
          if (!isObj(r)) { bad++; continue; }
          const dt = zuDatum(r.datum), p = [r.open, r.high, r.low, r.close];
          const vol = r.volume == null ? 0 : r.volume;
          if (!dt || !p.every(x => zahlOk(x, [1e-9, 1e9])) || !zahlOk(vol, [0, 1e15]) || r.high < r.low) { bad++; continue; }
          m.set(dt, [dt, r.open, r.high, r.low, r.close, vol]);
        }
        tk = [...m.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
        if (bad) w(bad + (bad === 1 ? ' ungültiger Tageskurs' : ' ungültige Tageskurse') + ' übersprungen');
        if (m.size !== ot.tageskurse.length - bad) w('Doppelte Tage in den Tageskursen zusammengefasst');
        if (tk.length > MAX_TAGE) tk = tk.slice(-MAX_TAGE);
      }
    }
    if (!tk.length) fehlt.push('technik.tageskurse (ohne sie keine Unterstützungen, Muster und kein Kurschart)');
    else if (tk.length < 260) w('Nur ' + tk.length + ' Tageskurse – für 52W-Hoch und 12-Monats-Rendite sind mindestens 260 nötig');
    if (t.kurs == null && tk.length) t.kurs = tk[tk.length - 1][4];
    if (t.kurs == null) fehler.push('Kein Kurs vorhanden');
    if (!t.kurs_datum) { if (tk.length) { t.kurs_datum = tk[tk.length - 1][0]; w('Kursdatum fehlt – Datum des letzten Tageskurses verwendet'); } else fehlt.push('technik.kurs_datum'); }
    if (t.kurs_datum && t.kurs_datum > api.today()) w('Kursdatum liegt in der Zukunft');
  }
  d.technik = t;

  if (o.markt_T != null) { if (zahlOk(o.markt_T, [0, 100])) d.markt_T = o.markt_T; else w('markt_T ungültig'); } else fehlt.push('markt_T (Markt-Ampel)');
  if (o.index != null) {
    const ix = o.index;
    if (isObj(ix) && zahlOk(ix.stand, [1e-6, 1e9])) d.index = { name: txt(ix.name, 60) || 'Index', stand: ix.stand, datum: zuDatum(ix.datum) || d.analyse_datum };
    else w('index ungültig – weggelassen');
  } else fehlt.push('index (Vergleich mit dem MSCI World)');

  // katalysator
  const k = {};
  if (isObj(o.katalysator)) {
    for (const key of Object.keys(KAT_KEYS)) if (o.katalysator[key] != null) { if (zahlOk(o.katalysator[key], KAT_KEYS[key])) k[key] = o.katalysator[key]; else w('katalysator.' + key + ' ungültig'); }
    if (o.katalysator.insider_signal != null) { if (Number.isInteger(o.katalysator.insider_signal) && o.katalysator.insider_signal >= -1 && o.katalysator.insider_signal <= 2) k.insider_signal = o.katalysator.insider_signal; else w('insider_signal muss −1, 0, 1 oder 2 sein'); }
    if (o.katalysator.text_signal != null) { if (Number.isInteger(o.katalysator.text_signal) && Math.abs(o.katalysator.text_signal) <= 2) k.text_signal = o.katalysator.text_signal; else w('text_signal muss zwischen −2 und +2 liegen'); }
    if (o.katalysator.naechste_zahlen != null) { const nz = zuDatum(o.katalysator.naechste_zahlen); if (nz) k.naechste_zahlen = nz; else w('naechste_zahlen ungültig'); }
  }
  if (!Object.keys(k).some(x => x !== 'naechste_zahlen') && d.art !== 'etf') fehlt.push('katalysator (ohne K gilt C = F)');
  d.katalysator = k;
  if (mk.eps_revision_3m != null && k.eps_revision_3m != null) w('EPS-Revision steht in „markt“ UND „katalysator“ – sie zählt doppelt. Richtig wäre nur unter „katalysator“.');

  const liste = (v, max, len, name) => {
    if (v == null) return [];
    if (!Array.isArray(v)) { w(name + ' ist keine Liste – weggelassen'); return []; }
    return v.map(x => txt(x, len)).filter(Boolean).slice(0, max);
  };
  d.qualitative_warnsignale = liste(o.qualitative_warnsignale, 20, 300, 'qualitative_warnsignale');
  d.ereignisse = Array.isArray(o.ereignisse) ? o.ereignisse.filter(isObj).slice(0, 30).map(e => ({ datum: zuDatum(e.datum), text: txt(e.text, 300) || '', offen: e.offen === true })).filter(e => e.text) : [];
  if (isObj(o.swot)) d.swot = { staerken: liste(o.swot.staerken, 12, 300, 'swot'), schwaechen: liste(o.swot.schwaechen, 12, 300, 'swot'), chancen: liste(o.swot.chancen, 12, 300, 'swot'), risiken: liste(o.swot.risiken, 12, 300, 'swot') };
  else if (d.art !== 'etf') fehlt.push('swot');
  d.markt_potenzial = txt(o.markt_potenzial, 3000) || '';
  if (!d.markt_potenzial && d.art !== 'etf') fehlt.push('markt_potenzial');
  d.notizen = {};
  if (isObj(o.notizen)) {
    for (const key of Object.keys(o.notizen).slice(0, 20)) {
      const kk = txt(key, 40), v = o.notizen[key];
      if (!kk) continue;
      if (typeof v === 'string') d.notizen[kk] = txt(v, 3000);
      else if (Array.isArray(v)) d.notizen[kk] = v.map(x => txt(x, 600)).filter(Boolean).slice(0, 10);
    }
  }
  d.quellen = [];
  if (Array.isArray(o.quellen)) {
    let weg = 0;
    for (const q of o.quellen.slice(0, 40)) {
      if (!isObj(q)) continue;
      const url = txt(q.url, 500);
      let ok = false;
      try { ok = !!url && url.startsWith('https://') && new URL(url).protocol === 'https:'; } catch (e) { ok = false; }
      if (!ok) { weg++; continue; }
      d.quellen.push({ titel: txt(q.titel, 200) || url, url, abgerufen: zuDatum(q.abgerufen) });
    }
    if (weg) w(weg + (weg === 1 ? ' Quelle' : ' Quellen') + ' ohne gültigen https-Link weggelassen');
  }
  if (!d.quellen.length) fehlt.push('quellen');

  // Probe-Rechnung: nur speichern, was der Kern auch rechnen kann
  let erg = null;
  if (!fehler.length) {
    try { erg = rechne(d, tk); }
    catch (e) { fehler.push('Rechnen nicht möglich: ' + (e && e.message ? e.message : 'unbekannter Fehler')); }
  }
  return { daten: d, tk, fehler, warn, fehlt, erg };
}

/* ================= Rechnen (nur über AK) ================= */
function eingabeFuerKern(d, tk, kursNeu) {
  const t = Object.assign({}, d.technik);
  if (tk && tk.length) t.tageskurse = tk.map(r => ({ datum: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] }));
  if (kursNeu) { t.kurs = kursNeu.kurs; t.kurs_datum = kursNeu.datum; t.kurs_alter_tage = 0; }
  return Object.assign({}, d, { technik: t, finanzen: Object.assign({}, d.finanzen) });
}
function rechne(d, tk, kursNeu) {
  const x = eingabeFuerKern(d, tk, kursNeu);
  if (d.art === 'etf') {
    const tech = AK.analysiere(x.technik);
    const mg = d.markt_T == null ? null : AK.clip((d.markt_T - 20) / 60, 0, 1);
    return { etf: true, T: tech.score, technik: tech, markt_grad: mg, urteil: 'ETF', handlung: 'ETFs werden nicht fundamental bewertet – nur Technik und Markt-Ampel.' };
  }
  return AK.analyse(x);
}
const cache = new WeakMap();
function ergebnis(a) {
  if (cache.has(a)) return cache.get(a);
  let r;
  try {
    // gespeicherte Daten können aus Sync/Backup stammen: erneut prüfen
    const p = pruefeEingabe(Object.assign({}, a.eingabe, { technik: Object.assign({}, (a.eingabe || {}).technik, { tageskurse: (a.tk || []).map(z => ({ datum: z[0], open: z[1], high: z[2], low: z[3], close: z[4], volume: z[5] })) }) }), 1);
    if (p.fehler.length) r = { fehler: p.fehler.join('; ') };
    else r = { erg: rechne(p.daten, p.tk, a.kursNeu), d: p.daten, tk: p.tk };
  } catch (e) { r = { fehler: e && e.message ? e.message : 'Fehler' }; }
  cache.set(a, r);
  return r;
}

/* ================= Status: Kurs-Alter, Prüfungen ================= */
function kursInfo(a, r) {
  const t = r.erg.technik.werte, datum = (a.kursNeu && a.kursNeu.datum) || t.kurs_datum;
  const heute = api.today();
  const ht = datum ? handelstage(datum, heute) : null;
  return { kurs: t.kurs, datum, tage: datum ? dTage(datum, heute) : null, handelstage: ht, alt: ht != null && ht > 3 };
}
function pruefStatus(a, r) {
  const heute = api.today(), ad = a.analyse_datum;
  const alter = dTage(ad, heute);
  const nz = r.d && r.d.katalysator && r.d.katalysator.naechste_zahlen;
  const zahlenSeit = !!(nz && nz <= heute && nz > ad);
  return { monat: alter > 30, kAlt: !r.erg.etf && (alter > 90 || zahlenSeit), alter, zahlenSeit, nz };
}

/* ================= Urteil-Darstellung (Farbe nie allein – immer mit Text) ================= */
function uKlasse(u) {
  if (!u) return 'u-etf';
  if (u.startsWith('KAUFEN GESTAFFELT')) return 'u-gest';
  if (u.startsWith('KAUFEN')) return 'u-kauf';
  if (u.startsWith('WATCHLIST')) return 'u-watch';
  if (u.startsWith('HALTEN')) return 'u-halt';
  if (u.startsWith('NICHT KAUFEN')) return 'u-nicht';
  if (u.startsWith('VERKAUFEN')) return 'u-verk';
  if (u.startsWith('AUSGESCHLOSSEN')) return 'u-aus';
  return 'u-etf';
}
const badge = (u, gross) => `<span class="ub ${uKlasse(u)}${gross ? ' gross' : ''}">${E(u)}</span>`;

function spark(tk, n = 120) {
  const c = tk.slice(-n).map(r => r[4]);
  if (c.length < 2) return '<svg class="spk" viewBox="0 0 100 30" aria-hidden="true"></svg>';
  const mn = Math.min(...c), mx = Math.max(...c), rg = mx - mn || 1;
  const pts = c.map((v, i) => (i / (c.length - 1) * 100).toFixed(1) + ',' + (28 - (v - mn) / rg * 26).toFixed(1)).join(' ');
  const up = c[c.length - 1] >= c[0];
  return `<svg class="spk" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" aria-label="Kursverlauf ${up ? 'steigend' : 'fallend'}"><polyline points="${pts}" fill="none" stroke="${up ? 'var(--u-kauf)' : 'var(--u-verk)'}" stroke-width="1.6" vector-effect="non-scaling-stroke" pathLength="1" class="draw"/></svg>`;
}
const mini = (l, v) => `<span class="mb"><i>${l}</i><span class="bar"><i style="width:${v == null ? 0 : Math.max(2, Math.min(100, v)).toFixed(0)}%"></i></span><b>${sc(v)}</b></span>`;

/* ================= Watchlist & Ranking ================= */
const filt = { urteil: '', sektor: '', depot: '' };
function liste() {
  const S = api.S;
  const rows = S.aktien.map(a => ({ a, r: ergebnis(a) }));
  const ok = rows.filter(x => x.r.erg && !x.r.erg.etf).sort((x, y) => y.r.erg.C - x.r.erg.C);
  const n = ok.length, kauf = Math.ceil(n * 0.2), halt = Math.ceil(n * 0.4);
  ok.forEach((x, i) => { x.rang = i + 1; x.zone = x.r.erg.urteil === 'AUSGESCHLOSSEN' ? '' : i < kauf ? 'kauf' : i < halt ? 'halt' : ''; });
  const etf = rows.filter(x => x.r.erg && x.r.erg.etf);
  const kaputt = rows.filter(x => !x.r.erg);
  return { ok, etf, kaputt, n, kauf, halt };
}
function imDepot(a) { return (api.S.depot || []).some(p => p.aktie === a.id); }
function zeile(x) {
  const { a, r } = x, e = r.erg, ki = kursInfo(a, r), ps = pruefStatus(a, r), w = r.d.waehrung || '';
  const zone = x.zone === 'kauf' ? '<span class="zt zk">Kaufzone</span>' : x.zone === 'halt' ? '<span class="zt zh">Haltezone</span>' : '';
  return `<button class="arow" data-akt="open" data-id="${E(a.id)}">
<span class="ar1">${x.rang ? `<span class="rk">${x.rang}</span>` : ''}${badge(e.urteil)}${zone}${ps.monat ? '<span class="zt zp">Prüfung fällig</span>' : ''}${ps.kAlt ? '<span class="zt zp">K veraltet</span>' : ''}</span>
<span class="an"><b>${E(a.name)}</b><small>${E(a.ticker)} · ${E(e.etf ? 'ETF' : SEKTOREN[r.d.sektor] || r.d.sektor)} · Daten vom ${E(api.fDE(a.analyse_datum))}</small></span>
<span class="ak"><b>${E(preis(ki.kurs, w))}</b><small class="${ki.alt ? 'kalt' : ''}">${ki.datum ? (ki.tage <= 0 ? 'heute' : 'vor ' + ki.tage + (ki.tage === 1 ? ' Tag' : ' Tagen')) : 'ohne Datum'}${ki.alt ? ' · Kurs alt' : ''}</small></span>
<span class="asp">${spark(r.tk)}</span>
<span class="amb">${e.etf ? mini('T', e.T) : mini('F', e.F) + mini('K', e.K) + mini('C', e.C) + mini('T', e.T)}</span>
</button>`;
}
function vWatchlist() {
  const L = liste(), S = api.S;
  if (!S.aktien.length) return `<div class="narrow"><section class="hero"><div class="lab">Watchlist & Ranking</div><p class="lead">Noch keine Aktie analysiert.</p></section>
<ol class="steps"><li><b>Analyse anfordern:</b> unter „Analyse einfügen“ den Prompt kopieren und im Claude-Projekt „Aktienanalyse“ einfügen.</li><li><b>JSON zurückbekommen</b> und in der App einfügen oder als Datei laden.</li><li><b>Die App rechnet</b> F, K, C, T, Urteil, Marken und Kursziele selbst – ganz ohne Internet.</li></ol>
<div class="btns" style="margin-top:18px"><button class="btn acc grow" data-act="tab" data-tab="import">Analyse einfügen</button></div>
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
  const alle = L.ok.concat(L.etf);
  const faellig = alle.filter(x => pruefStatus(x.a, x.r).monat), kalt = alle.filter(x => pruefStatus(x.a, x.r).kAlt);
  const urteile = [...new Set(alle.map(x => x.r.erg.urteil))];
  const sektoren = [...new Set(alle.map(x => x.r.erg.etf ? 'etf' : x.r.d.sektor))];
  const pass = x => (!filt.urteil || x.r.erg.urteil === filt.urteil) && (!filt.sektor || (x.r.erg.etf ? 'etf' : x.r.d.sektor) === filt.sektor) &&
    (!filt.depot || (filt.depot === 'ja') === imDepot(x.a));
  const o = (v, l, cur) => `<option value="${E(v)}"${v === cur ? ' selected' : ''}>${E(l)}</option>`;
  const okF = L.ok.filter(pass), etfF = L.etf.filter(pass);
  const namen = xs => xs.slice(0, 4).map(x => x.a.ticker).join(', ') + (xs.length > 4 ? ' …' : '');
  return `${faellig.length ? `<div class="ban"><span><b>Monatliche Prüfung fällig:</b> ${E(namen(faellig))} – letzte Analyse älter als 30 Tage.</span><button class="btn sm" data-act="tab" data-tab="import">Neu anfordern</button></div>` : ''}
${kalt.length ? `<div class="ban"><span><b>K veraltet:</b> ${E(namen(kalt))} – älter als 90 Tage oder neue Quartalszahlen seit der Analyse.</span></div>` : ''}
<div class="narrow" style="max-width:980px"><div class="filt"><select class="in" data-af="urteil" aria-label="Nach Urteil filtern">${o('', 'Alle Urteile', filt.urteil)}${urteile.map(u => o(u, u, filt.urteil)).join('')}</select>
<select class="in" data-af="sektor" aria-label="Nach Sektor filtern">${o('', 'Alle Sektoren', filt.sektor)}${sektoren.map(s => o(s, s === 'etf' ? 'ETF' : SEKTOREN[s] || s, filt.sektor)).join('')}</select>
<select class="in" data-af="depot" aria-label="Nach Depot filtern">${o('', 'Depot: alle', filt.depot)}${o('ja', 'Im Depot', filt.depot)}${o('nein', 'Nicht im Depot', filt.depot)}</select></div>
<p class="read" style="margin:8px 0 4px">Sortiert nach Chancen-Score C. <span class="zt zk">Kaufzone</span> = beste 20 % (${L.kauf} von ${L.n}), <span class="zt zh">Haltezone</span> = beste 40 % (${L.halt}) – Rhythmus v3.0: kaufen in der Kaufzone, verkaufen erst, wenn eine Aktie aus der Haltezone fällt.</p>
<div class="alist">${okF.map(zeile).join('') || '<div class="empty">Keine Aktie passt zum Filter.</div>'}</div>
${etfF.length ? `<h2>ETFs <small>nur Technik und Markt-Ampel</small></h2><div class="alist">${etfF.map(zeile).join('')}</div>` : ''}
${L.kaputt.length ? `<h2>Nicht berechenbar</h2>${L.kaputt.map(x => `<button class="lnk" data-akt="open" data-id="${E(x.a.id)}"><b>${E(x.a.name || x.a.ticker)}</b><small>${E(x.r.fehler)}</small>${api.chev}</button>`).join('')}` : ''}
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function afterWatchlist() {
  document.querySelectorAll('[data-af]').forEach(s => { s.onchange = () => { filt[s.dataset.af] = s.value; api.render(); }; });
}

/* ================= Detail (Etappe 3: Zwischenstand, volle Grafik folgt in Etappe 4) ================= */
function vDetail() {
  const a = api.S.aktien.find(x => x.id === api.param);
  if (!a) return `<div class="empty">Diese Aktie gibt es nicht (mehr). <button class="btn sm" data-act="tab" data-tab="aktien">Zur Watchlist</button></div>`;
  const r = ergebnis(a);
  if (!r.erg) return `<div class="narrow"><h2>${E(a.name)}</h2><div class="empty">${E(r.fehler)}</div><div class="btns" style="margin-top:14px"><button class="btn danger" data-akt="del" data-id="${E(a.id)}">Aktie entfernen</button></div></div>`;
  const e = r.erg, ki = kursInfo(a, r);
  const text = e.etf ? '' : AK.bericht(e);
  return `<div class="narrow"><section class="hero"><div class="lab">${E(a.ticker)} · ${E(e.etf ? 'ETF' : SEKTOREN[r.d.sektor])}</div><p class="lead">${E(a.name)}</p>
<div>${badge(e.urteil, true)}</div><p style="margin:10px 0 0">${E(e.handlung)}</p>
<p class="read">Kurs ${E(preis(ki.kurs, r.d.waehrung))} vom ${ki.datum ? E(api.fDE(ki.datum)) : '–'}${ki.alt ? ' · <span class="kalt">älter als 3 Handelstage – Kurs prüfen</span>' : ''}</p></section>
<div class="amb" style="max-width:520px">${e.etf ? mini('T', e.T) : mini('F', e.F) + mini('K', e.K) + mini('C', e.C) + mini('T', e.T)}</div>
<h2>Bericht <small>Zwischenstand – die grafische Detailseite folgt in Etappe 4</small></h2>
${text ? `<pre class="rep">${E(text)}</pre>` : '<div class="empty">Für ETFs gibt es keinen Fundamentalbericht.</div>'}
<div class="btns" style="margin-top:18px"><button class="btn ghost" data-act="tab" data-tab="aktien">Zur Watchlist</button><button class="btn danger" data-akt="del" data-id="${E(a.id)}">Aktie entfernen</button></div>
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}

/* ================= Import ================= */
const PROMPT = n => `Analysiere ${n} nach dem Aktienanalyse-System v3.0.1 (Abschnitt 2, Schritte 1–5, inklusive Kurs-Protokoll 3.2, Katalysator 4.6 und qualitativer Recherche).
Gib mir als Antwort NUR ein JSON im Import-Format der Bilanz-App zurück (format "aktienanalyse-v3"), ohne weiteren Text:
- alle Felder aus Anhang A, eps_revision_3m nur unter "katalysator"
- technik.tageskurse als Liste der letzten 300 Handelstage (datum, open, high, low, close, volume), älteste zuerst
- swot, markt_potenzial, ereignisse, notizen (These, Katalysator, Widerlegung, Textsignal-Begründung) und quellen mit Abrufdatum
- analyse_datum = heute; wenn der Kurs älter als 3 Handelstage ist, kurs_alter_tage entsprechend setzen
Was du nicht findest, lässt du weg. Erfinde keine Zahlen.

Format (genau diese Feldnamen; Platzhalter ersetzen, Felder ohne Daten weglassen):
${VORLAGE}
Regeln: ${REGELN.join(' ')}`;
// Vorlage des Import-Formats (JSON-FORMAT.md / Anhang A) – wird angezeigt und an den Anfrage-Prompt angehängt
const VORLAGE = `{
  "format": "aktienanalyse-v3",
  "analyse_datum": "JJJJ-MM-TT",
  "name": "Firmenname", "ticker": "TICKER", "isin": "US0000000000", "boerse": "NASDAQ",
  "waehrung": "USD",
  "sektor": "software | halbleiter | industrie_robotik | biotech_pharma | fruehphase | allgemein",
  "art": "einzelaktie | etf",
  "finanzen": {
    "geschaeftsjahre": [2021, 2022, 2023, 2024, 2025],
    "umsatz": [], "bruttogewinn": [], "ebit": [], "ebitda": [], "nettogewinn": [],
    "operativer_cf": [], "capex": [], "sbc": [],
    "bilanzsumme": [], "eigenkapital": [], "nettoverschuldung": []
  },
  "markt": {
    "ev": 0, "marktkap": 0, "kurs_fuer_marktkap": 0, "beta": 0,
    "rendite_12_1": 0, "sma200_abstand": 0, "umsatzwachstum_erwartet": 0,
    "kgv_fwd": 0, "eps_wachstum_erwartet": 0, "verwaesserung": 0, "zinsdeckung": 0,
    "ttm_umsatz": 0, "ttm_fcf": 0, "ttm_ebit": 0
  },
  "technik": {
    "kurs": 0, "kurs_datum": "JJJJ-MM-TT", "kurs_alter_tage": 0, "rendite_benchmark_12m": 0,
    "tageskurse": [ { "datum": "JJJJ-MM-TT", "open": 0, "high": 0, "low": 0, "close": 0, "volume": 0 } ]
  },
  "markt_T": 0,
  "index": { "name": "MSCI World", "stand": 0, "datum": "JJJJ-MM-TT" },
  "katalysator": { "eps_revision_3m": 0, "ueberraschung": 0, "kursreaktion": 0,
                   "insider_signal": 0, "text_signal": 0, "naechste_zahlen": "JJJJ-MM-TT" },
  "qualitative_warnsignale": [],
  "ereignisse": [ { "datum": "JJJJ-MM-TT", "text": "…", "offen": true } ],
  "swot": { "staerken": [], "schwaechen": [], "chancen": [], "risiken": [] },
  "markt_potenzial": "3 bis 5 Sätze",
  "notizen": { "These": "…", "Katalysator": "…", "Widerlegung": ["Auslöser 1", "Auslöser 2"], "Textsignal": "2–3 Sätze Begründung" },
  "quellen": [ { "titel": "…", "url": "https://…", "abgerufen": "JJJJ-MM-TT" } ]
}`;
const REGELN = [
  'finanzen: Werte in Mio. Berichtswährung, 5 Geschäftsjahre, alt → neu; fehlende Jahre als NaN oder null. Alle Listen gleich lang.',
  'nettoverschuldung = − Netto-Cash (Nettocash also negativ). ebitda = EBIT + Abschreibungen.',
  'markt: absolute Werte in Kurswährung (z. B. 3.8e10). Renditen und Margen als Dezimalzahl: 0.25 = 25 %.',
  'eps_revision_3m nur unter „katalysator“, nicht unter „markt“ – sonst zählt sie doppelt.',
  'insider_signal: −1, 0, 1 oder 2 · text_signal: −2 bis +2 (ganze Zahlen).',
  'technik.tageskurse: mindestens 260, besser 300 Handelstage, älteste zuerst.',
  'Datum immer als JJJJ-MM-TT. Links nur mit https://. Was fehlt, weglassen – keine Zahlen erfinden.',
  'Mehrere Aktien auf einmal: eine Liste [ {…}, {…} ].',
];
async function kopiere(text, was) {
  try { await navigator.clipboard.writeText(text); api.toast(was + ' kopiert – jetzt im Claude-Projekt „Aktienanalyse“ einfügen'); }
  catch (e) {
    api.openSheet(was, `<div class="stack"><p class="read" style="margin:0">Kopieren war nicht möglich. Markiere den Text und kopiere ihn von Hand.</p><textarea class="in ta" id="cpT" readonly rows="10"></textarea></div>`,
      root => { const t = root.querySelector('#cpT'); t.value = text; t.focus(); t.select(); });
  }
}
let importText = '';
function vImport() {
  const S = api.S;
  const vorschl = S.aktien.slice().sort((a, b) => a.analyse_datum.localeCompare(b.analyse_datum)).slice(0, 6);
  return `<div class="narrow"><section class="hero"><div class="lab">Claude sammelt, die App rechnet</div><p class="lead">Analyse einfügen</p></section>
<h2>1. Analyse anfordern</h2>
<div class="ncf"><input id="aqN" class="in" maxlength="80" placeholder="Name oder Ticker, z. B. Exelixis (EXEL)" aria-label="Name oder Ticker"><button class="btn acc" data-akt="prompt">Prompt kopieren</button></div>
${vorschl.length ? `<div class="chips" style="margin-top:10px">${vorschl.map(a => `<button class="chip" data-akt="prompt" data-pn="${E(a.name + ' (' + a.ticker + ')')}">${E(a.ticker)} · ${E(api.fDE(a.analyse_datum))}</button>`).join('')}</div>` : ''}
<p class="read">Füge den Prompt im Claude-Projekt „Aktienanalyse“ ein. Claude recherchiert und antwortet nur mit einem JSON.</p>
<h2>2. JSON einfügen</h2>
<textarea id="aqJ" class="in ta" rows="8" placeholder='{"format": "aktienanalyse-v3", ...} oder eine Liste [ {...}, {...} ]' aria-label="JSON der Analyse" spellcheck="false"></textarea>
<div class="btns" style="margin-top:10px"><button class="btn acc grow" data-akt="pruefen">Prüfen und Vorschau</button><button class="btn ghost" data-akt="datei">Datei laden</button></div>
<details class="fmt"><summary><b>So muss das JSON aussehen</b> <span class="read">Feldnamen und Regeln</span><button class="btn sm ghost fmtk" data-akt="format">Kopieren</button></summary>
<ul class="hinw" style="margin:10px 0">${REGELN.map(x => `<li>${E(x)}</li>`).join('')}</ul>
<pre class="rep">${E(VORLAGE)}</pre>
<div class="btns" style="margin-top:8px"><button class="btn sm ghost" data-akt="vorlage">Vorlage kopieren</button></div>
<p class="read">Diese Vorlage hängt die App beim „Prompt kopieren“ automatisch an. Pflicht sind nur ticker, finanzen (mindestens umsatz), markt und technik (Kurs oder Tageskurse). Alles andere zeigt die App, wenn es da ist.</p></details>
<p class="read">Die App prüft alles vor dem Speichern: Aufbau, Zahlen und Wertebereiche, höchstens 5 MB, Links nur mit https://. Bei einer schon vorhandenen Aktie kommt die neue Analyse ins Logbuch, ältere bleiben erhalten.</p>
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function afterImport() {
  const t = document.getElementById('aqJ');
  if (t) { t.value = importText; t.oninput = () => { importText = t.value; }; }
}
function lesen(text) {
  if (text.length > MAX_BYTES || new Blob([text]).size > MAX_BYTES) return { fehler: 'Die Daten sind größer als 5 MB.' };
  let s = text.trim();
  const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(s);   // Codeblock aus dem Chat entfernen
  if (m) s = m[1];
  if (!s) return { fehler: 'Bitte zuerst ein JSON einfügen.' };
  let o;
  try { o = AK.parseJsonMitNaN(s); } catch (e) { return { fehler: 'Das ist kein gültiges JSON: ' + (e.message || '').slice(0, 120) }; }
  const arr = Array.isArray(o) ? o : [o];
  if (!arr.length) return { fehler: 'Die Liste ist leer.' };
  if (arr.length > 60) return { fehler: 'Höchstens 60 Aktien auf einmal.' };
  return { teile: arr.map((x, i) => pruefeEingabe(x, i + 1)) };
}
function vorschau(text) {
  const res = lesen(text);
  if (res.fehler) { api.toast(res.fehler); return; }
  const S = api.S, teile = res.teile;
  const gut = teile.filter(p => !p.fehler.length);
  const karte = p => {
    const d = p.daten, alt = d.ticker ? S.aktien.find(a => a.id === idVon(d.ticker)) : null, e = p.erg;
    const li = (xs, cls) => xs.map(x => `<li${cls ? ` class="${cls}"` : ''}>${E(x)}</li>`).join('');
    return `<div class="pv${p.fehler.length ? ' bad' : ''}"><div class="pvh"><b>${E(d.name || '?')}</b><span class="read">${E(d.ticker || '–')}${d.isin ? ' · ' + E(d.isin) : ''}</span></div>
${e ? `<div style="margin:6px 0">${badge(e.urteil)} <span class="read">${e.etf ? 'T ' + sc(e.T) : 'F ' + sc(e.F) + ' · K ' + sc(e.K) + ' · C ' + sc(e.C) + ' · T ' + sc(e.T)}</span></div>` : ''}
<div class="read">${p.fehler.length ? '' : (alt ? 'Schon vorhanden (Analyse vom ' + E(api.fDE(alt.analyse_datum)) + ') – wird aktualisiert, die alte bleibt im Logbuch' : 'Neue Aktie')} · Datenstand ${E(d.analyse_datum ? api.fDE(d.analyse_datum) : '–')}${d.technik && d.technik.kurs_datum ? ' · Kurs vom ' + E(api.fDE(d.technik.kurs_datum)) : ''} · ${p.tk.length} Tageskurse</div>
${p.fehler.length ? `<ul class="pvl">${li(p.fehler, 'bd')}</ul>` : ''}${p.warn.length ? `<ul class="pvl">${li(p.warn, 'wn')}</ul>` : ''}
${p.fehlt.length ? `<p class="read" style="margin:6px 0 0">Fehlt (wird nicht angezeigt): ${E(p.fehlt.join(', '))}</p>` : ''}</div>`;
  };
  api.openSheet(teile.length === 1 ? 'Vorschau' : 'Vorschau: ' + teile.length + ' Aktien', `<div class="stack">${teile.map(karte).join('')}
<div class="btns"><button class="btn acc grow" id="pvOk"${gut.length ? '' : ' disabled'}>${gut.length ? (gut.length === 1 ? 'Speichern' : gut.length + ' Aktien speichern') : 'Nichts zu speichern'}</button><button class="btn ghost" id="pvNo">Abbrechen</button></div>
${gut.length < teile.length ? `<p class="read" style="margin:0">${teile.length - gut.length} ${teile.length - gut.length === 1 ? 'Eintrag hat' : 'Einträge haben'} Fehler und ${teile.length - gut.length === 1 ? 'wird' : 'werden'} nicht gespeichert.</p>` : ''}</div>`, root => {
    root.querySelector('#pvNo').onclick = api.closeSheet;
    const ok = root.querySelector('#pvOk');
    if (gut.length) ok.onclick = () => { speichern(gut); };
  });
}
function speichern(teile) {
  const S = api.S;
  let neu = 0, akt = 0, lastId = null;
  for (const p of teile) {
    const d = p.daten, id = idVon(d.ticker);
    const { tageskurse, ...tech } = d.technik;   // eslint-disable-line no-unused-vars
    const eingabe = Object.assign({}, d, { technik: tech });
    const a = { id, ticker: d.ticker, name: d.name, sektor: d.sektor, art: d.art, waehrung: d.waehrung, analyse_datum: d.analyse_datum,
      importiert: api.today(), eingabe, tk: p.tk };
    const i = S.aktien.findIndex(x => x.id === id);
    if (i >= 0) { S.aktien[i] = a; akt++; } else { S.aktien.push(a); neu++; }
    logEintrag(a, d, p.erg, 'import', fnv(id + '|' + JSON.stringify(eingabe) + '|' + (p.tk.length ? p.tk[p.tk.length - 1].join(',') : '')));
    lastId = id;
  }
  api.closeSheet();
  importText = '';
  api.commit();
  api.toast((neu ? neu + ' neu' : '') + (neu && akt ? ', ' : '') + (akt ? akt + ' aktualisiert' : '') + ' – im Logbuch gespeichert');
  if (teile.length === 1 && lastId) location.hash = 'aktie/' + encodeURIComponent(lastId);
  else api.setTab('aktien');
}
const r2 = v => (v == null ? null : Math.round(v * 100) / 100);
// Logbuch (Abschnitt 12): Datum, Version, F, K, C, T, Urteil, Kurs – Kennung fest, damit zwei Geräte beim Sync keine Duplikate erzeugen
function logEintrag(a, d, e, quelle, schluessel) {
  const S = api.S, k = e.technik.werte, lid = 'lb-' + a.id + '-' + schluessel;
  if (S.analysen.some(x => x.id === lid)) return;
  S.analysen.push({ id: lid, aktie: a.id, ticker: a.ticker, name: a.name, datum: quelle === 'kurs' ? k.kurs_datum : d.analyse_datum, analyse_datum: d.analyse_datum,
    version: AK.VERSION, art: d.art, F: e.etf ? null : r2(e.F), K: e.etf || e.K == null ? null : r2(e.K), C: e.etf ? null : r2(e.C), T: r2(e.T),
    urteil: e.urteil, kurs: k.kurs, kurs_datum: k.kurs_datum || null, waehrung: d.waehrung, index: d.index || null, quelle, erstellt: api.today(), ts: Date.now() });
}

function dateiLaden() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,.txt,application/json,text/plain';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    if (f.size > MAX_BYTES) { api.toast('Die Datei ist größer als 5 MB.'); return; }
    importText = await f.text();
    const t = document.getElementById('aqJ'); if (t) t.value = importText;
    vorschau(importText);
  };
  inp.click();
}

/* ================= Aktionen (eigene data-akt-Attribute) ================= */
const ACT = {
  open: b => { location.hash = 'aktie/' + encodeURIComponent(b.dataset.id); },
  prompt: b => {
    const inp = document.getElementById('aqN');
    const n = (b.dataset.pn || (inp && inp.value) || '').trim();
    if (!n) { if (inp) api.bad(inp); api.toast('Bitte Name oder Ticker eingeben'); return; }
    kopiere(PROMPT(n.replace(ctrl, '').slice(0, 80)), 'Prompt');
  },
  pruefen: () => { const t = document.getElementById('aqJ'); importText = t ? t.value : importText; vorschau(importText); },
  datei: () => dateiLaden(),
  vorlage: () => kopiere(VORLAGE, 'Vorlage'),
  format: () => kopiere('Import-Format der Bilanz-App (aktienanalyse-v3)\n\nRegeln:\n' + REGELN.map(x => '- ' + x).join('\n') + '\n\nVorlage:\n' + VORLAGE, 'Format'),
  del: b => {
    const S = api.S, a = S.aktien.find(x => x.id === b.dataset.id);
    if (!a) return;
    api.confirmBox('Aktie entfernen?', '„' + a.name + '“ verschwindet aus der Watchlist. Die Einträge im Logbuch bleiben erhalten.', 'Entfernen', () => {
      S.aktien = S.aktien.filter(x => x !== a); api.commit(); api.setTab('aktien'); api.toast('Entfernt');
    });
  },
};

const platzhalter = (titel, text) => () =>
  `<div class="narrow"><section class="hero"><div class="lab">Aktien</div><p class="lead">${E(titel)}</p></section>
  <div class="empty">${E(text)}</div><p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;

const TABS = {
  aktien: { title: 'Watchlist', hash: 'aktien', view: vWatchlist, after: afterWatchlist },
  aktie: { title: 'Aktie', hash: 'aktie', view: vDetail },
  depot: { title: 'Depot', hash: 'depot', view: () => platzhalter('Depot', 'Hier verwaltest du deine Positionen: ETF-Kern, Einzelaktien und Spekulation. (Etappe 5)')() },
  sparplaene: { title: 'Sparpläne', hash: 'sparplaene', view: () => platzhalter('Sparpläne', 'Sparpläne erscheinen im Budget automatisch als Rücklage. (Etappe 5)')() },
  logbuch: { title: 'Logbuch', hash: 'logbuch', view: () => platzhalter('Logbuch', api.S.analysen.length + ' Analysen gespeichert. Die Ansicht mit Verlauf folgt in Etappe 5.')() },
  screening: { title: 'Screening', hash: 'screening', view: () => platzhalter('Screening', 'Zeilen im Format des Schnellbewerters einfügen und als Ranking ansehen. (Etappe 5)')() },
  import: { title: 'Analyse einfügen', hash: 'import', view: vImport, after: afterImport },
};

window.BilanzAktien = {
  TABS,
  _akt: ACT,
  init(a) {
    api = a;
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-akt]');
      if (!b || b.disabled) return;
      const f = ACT[b.dataset.akt];
      if (f) { ev.preventDefault(); f(b, ev); }
    });
  },
  depotWert() { return 0; },
  depotWertAm(/* datum */) { return 0; },
  faelligePruefungen() {
    if (!api) return 0;
    return api.S.aktien.filter(a => { const r = ergebnis(a); if (!r.erg) return false; const p = pruefStatus(a, r); return p.monat || p.kAlt; }).length;
  },
  _intern: { pruefeEingabe, lesen, ergebnis, idVon, fnv, kursInfo, pruefStatus, badge, uKlasse, mini, preis, zahl, pz, sc, spark, SEKTOREN,
    PROMPT, kopiere, VORLAGE, handelstage, dTage, logEintrag, r2, istDatum, api: () => api },
};
})();
