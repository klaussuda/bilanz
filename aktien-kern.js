/* Rechenkern Aktienanalyse v3.0.1 – Übersetzung von bewerter.py (v1.2.1), technik.py (v1.0.1),
   analyse.py (v3.0.1) und schnellbewerter.py nach JavaScript.
   NUR reine Funktionen: kein DOM, kein Speicher, kein Netz. Maßstab sind die Python-Dateien in
   aktien-referenz/python und die Sollwerte in aktien-referenz/fixtures (Prüfung: tests.html).
   Gewichte, Anker und Schwellen NIE ändern – nur mit neuer Modellversion aus dem Aktien-Projekt.

   Nachgebaut, weil die App keine Bibliotheken nutzt:
   - numpy-Summen (paarweise Summation, wie np.sum/np.mean), np.std/np.nanstd (ddof=0), np.median,
     np.polyfit Grad 1 (kleinste Quadrate), np.clip (NaN bleibt NaN)
   - scipy.optimize.brentq (gleicher Algorithmus, xtol 2e-12, rtol 4·eps, 100 Schritte)
   - Python-Eigenheiten: Wahrheitswerte (NaN ist „wahr“, 0 ist „falsch“), max/min mit NaN,
     round() auf die gerade Zahl, Zahlenformate f"{x:.2f}", f"{x:.0%}", repr(float), json.dumps */
(function (root) {
'use strict';

const VERSION = 'v3.0.1';

/* ================= Python-/numpy-Hilfen ================= */
const hasOwn = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const get = (o, k, dflt = null) => (hasOwn(o, k) && o[k] !== undefined ? o[k] : dflt);
const isNum = x => typeof x === 'number';
const isFin = x => typeof x === 'number' && Number.isFinite(x);
// Python-Wahrheitswert: None/0/''/False/leere Liste sind falsch, NaN ist wahr
const tru = x => !(x == null || x === 0 || x === false || x === '' || (Array.isArray(x) && x.length === 0));
const pyMax = (a, b) => (b > a ? b : a);          // Python max(a, b)
const pyMin = (a, b) => (b < a ? b : a);          // Python min(a, b)
const clip = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);   // np.clip: NaN bleibt NaN

// numpy pairwise summation (DOUBLE_pairwise_sum, Blockgröße 128, 8 Akkumulatoren)
function pw(a, i0, n) {
  if (n < 8) { let r = 0; for (let i = 0; i < n; i++) r += a[i0 + i]; return r; }
  if (n <= 128) {
    const r = [a[i0], a[i0 + 1], a[i0 + 2], a[i0 + 3], a[i0 + 4], a[i0 + 5], a[i0 + 6], a[i0 + 7]];
    let i;
    for (i = 8; i < n - (n % 8); i += 8) for (let j = 0; j < 8; j++) r[j] += a[i0 + i + j];
    let res = ((r[0] + r[1]) + (r[2] + r[3])) + ((r[4] + r[5]) + (r[6] + r[7]));
    for (; i < n; i++) res += a[i0 + i];
    return res;
  }
  let n2 = Math.floor(n / 2); n2 -= n2 % 8;
  return pw(a, i0, n2) + pw(a, i0 + n2, n - n2);
}
const npSum = a => 0 + pw(a, 0, a.length);
const npMean = a => (a.length ? npSum(a) / a.length : NaN);
function npStd(a) {
  const m = npSum(a) / a.length;
  return Math.sqrt(npSum(a.map(x => (x - m) * (x - m))) / a.length);
}
function npNanStd(a) {
  const cnt = a.filter(x => !Number.isNaN(x)).length;
  const z = a.map(x => (Number.isNaN(x) ? 0 : x));
  const avg = npSum(z) / cnt;
  const d = a.map((x, i) => (Number.isNaN(x) ? 0 : z[i] - avg));
  return Math.sqrt(npSum(d.map(x => x * x)) / cnt);
}
function npMedian(a) {
  const s = [...a].sort((x, y) => x - y), n = s.length;
  if (!n) return NaN;
  return n % 2 ? s[(n - 1) / 2] : npMean([s[n / 2 - 1], s[n / 2]]);
}
// Steigung von np.polyfit(x, y, 1) (kleinste Quadrate)
function polyfitSlope(x, y) {
  const mx = npMean(x), my = npMean(y);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); }
  return sxy / sxx;
}
// Python-3.12-sum() über echte floats (Neumaier-Kompensation)
function pySum(xs) {
  let f = 0, c = 0;
  for (const x of xs) {
    const t = f + x;
    if (Math.abs(f) >= Math.abs(x)) c += (f - t) + x; else c += (x - t) + f;
    f = t;
  }
  if (c && Number.isFinite(c)) f += c;
  return f;
}
const seqSum = xs => xs.reduce((s, x) => s + x, 0);   // sum() über numpy-Zahlen: einfach der Reihe nach
// Python round(x) ohne Stellen: auf die gerade Zahl
function pyRoundInt(x) {
  const f = Math.floor(x), d = x - f;
  return d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 === 0 ? f : f + 1);
}

/* scipy.optimize.brentq – Brent-Verfahren wie in scipy/optimize/Zeros/brentq.c.
   Kein Vorzeichenwechsel im Intervall -> null (Python: ValueError -> None). */
function brentq(f, xa, xb, xtol = 2e-12, rtol = 8.881784197001252e-16, iter = 100) {
  let xpre = xa, xcur = xb, xblk = 0, fblk = 0, spre = 0, scur = 0;
  let fpre = f(xpre), fcur = f(xcur);
  if (Number.isNaN(fpre) || Number.isNaN(fcur)) return null;
  if (fpre === 0) return xpre;
  if (fcur === 0) return xcur;
  const sb = v => v < 0 || Object.is(v, -0);
  if (sb(fpre) === sb(fcur)) return null;
  for (let i = 0; i < iter; i++) {
    if (fpre !== 0 && fcur !== 0 && sb(fpre) !== sb(fcur)) { xblk = xpre; fblk = fpre; spre = scur = xcur - xpre; }
    if (Math.abs(fblk) < Math.abs(fcur)) {
      xpre = xcur; xcur = xblk; xblk = xpre;
      fpre = fcur; fcur = fblk; fblk = fpre;
    }
    const delta = (xtol + rtol * Math.abs(xcur)) / 2;
    const sbis = (xblk - xcur) / 2;
    if (fcur === 0 || Math.abs(sbis) < delta) return xcur;
    if (Math.abs(spre) > delta && Math.abs(fcur) < Math.abs(fpre)) {
      let stry;
      if (xpre === xblk) stry = -fcur * (xcur - xpre) / (fcur - fpre);
      else {
        const dpre = (fpre - fcur) / (xpre - xcur), dblk = (fblk - fcur) / (xblk - xcur);
        stry = -fcur * (fblk * dblk - fpre * dpre) / (dblk * dpre * (fblk - fpre));
      }
      if (2 * Math.abs(stry) < Math.min(Math.abs(spre), 3 * Math.abs(sbis) - delta)) { spre = scur; scur = stry; }
      else { spre = sbis; scur = sbis; }
    } else { spre = sbis; scur = sbis; }
    xpre = xcur; fpre = fcur;
    if (Math.abs(scur) > delta) xcur += scur; else xcur += (sbis > 0 ? delta : -delta);
    fcur = f(xcur);
  }
  return xcur;   // scipy meldet hier „nicht konvergiert“; kommt bei diesen Funktionen praktisch nicht vor
}

/* ---------- Python-Zahlenformate ---------- */
// f"{x:.{d}f}" – exakt gerundet, bei genau x,5 auf die gerade Ziffer
function pyFixed(x, d) {
  if (x == null) return 'None';
  if (Number.isNaN(x)) return 'nan';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  const neg = x < 0 || Object.is(x, -0), a = Math.abs(x);
  if (a >= 1e21) return (neg ? '-' : '') + String(a);
  let s = a.toFixed(d);
  const full = a.toFixed(Math.min(100, d + 60));
  const dot = full.indexOf('.');
  const rest = full.slice(dot + 1 + d);
  if (/^50*$/.test(rest)) {   // genau in der Mitte: Python rundet auf die gerade Ziffer
    let down = full.slice(0, d > 0 ? dot + 1 + d : dot);
    const last = +down.replace('.', '').slice(-1);
    if (last % 2 === 0) s = down;
  }
  return (neg ? '-' : '') + s;
}
const pyPct = (x, d) => (x == null ? 'None' : pyFixed(x * 100, d) + '%');
const plus = s => (s[0] === '-' ? s : '+' + s);
// repr(float)
function pyRepr(x) {
  if (x == null) return 'None';
  if (typeof x === 'boolean') return x ? 'True' : 'False';
  if (typeof x === 'string') return x;
  if (Number.isNaN(x)) return 'nan';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  let [mant, ex] = x.toExponential().split('e');
  const exp = +ex, neg = mant[0] === '-';
  if (neg) mant = mant.slice(1);
  const dg = mant.replace('.', '');
  let s;
  if (exp >= -5 + 1 && exp < 16) {
    if (exp >= 0) {
      const ip = dg.slice(0, exp + 1).padEnd(exp + 1, '0'), fp = dg.slice(exp + 1);
      s = ip + '.' + (fp || '0');
    } else s = '0.' + '0'.repeat(-exp - 1) + dg;
  } else {
    s = dg[0] + (dg.length > 1 ? '.' + dg.slice(1) : '') + 'e' + (exp < 0 ? '-' : '+') + String(Math.abs(exp)).padStart(2, '0');
  }
  return (neg ? '-' : '') + s;
}
// str() eines Werts im f-String (Zahlen aus Rechnungen sind floats)
const pyStr = x => (typeof x === 'number' ? pyRepr(x) : pyRepr(x));
// json.dumps(..., ensure_ascii=False); floats=true: alle Zahlen sind Python-floats
function pyJson(v, floats) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return 'NaN';
    if (v === Infinity) return 'Infinity';
    if (v === -Infinity) return '-Infinity';
    return floats || !Number.isInteger(v) ? pyRepr(v) : String(v);
  }
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(x => pyJson(x, floats)).join(', ') + ']';
  if (typeof v === 'object') return '{' + Object.keys(v).map(k => JSON.stringify(k) + ': ' + pyJson(v[k], floats)).join(', ') + '}';
  return 'null';
}
// analyse.z(): deutsches Zahlenformat mit 2 Stellen und Tausenderpunkt
function zDE(x, w = '') {
  if (x == null) return '–';
  let s = pyFixed(x, 2);
  const neg = s[0] === '-'; if (neg) s = s.slice(1);
  let [ip, fp] = s.split('.');
  if (/^\d+$/.test(ip)) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  s = (neg ? '-' : '') + ip + (fp !== undefined ? '.' + fp : '');
  return (s + ' ' + w).replace(/,/g, 'X').replace(/\./g, ',').replace(/X/g, '.').trim();
}
// JSON lesen, das (wie bei Python) NaN/Infinity enthalten darf – außerhalb von Texten wird es zu NaN/±Infinity
function parseJsonMitNaN(txt) {
  const MARK = { NaN: '"\\u0000NaN"', Infinity: '"\\u0000Inf"', '-Infinity': '"\\u0000-Inf"' };
  let out = '', i = 0, inStr = false;
  while (i < txt.length) {
    const ch = txt[i];
    if (inStr) {
      out += ch;
      if (ch === '\\') { out += txt[i + 1] || ''; i += 2; continue; }
      if (ch === '"') inStr = false;
      i++; continue;
    }
    if (ch === '"') { inStr = true; out += ch; i++; continue; }
    let hit = null;
    for (const t of ['-Infinity', 'Infinity', 'NaN']) if (txt.startsWith(t, i)) { hit = t; break; }
    if (hit) { out += MARK[hit]; i += hit.length; continue; }
    out += ch; i++;
  }
  return JSON.parse(out, (k, v) => (v === '\u0000NaN' ? NaN : v === '\u0000Inf' ? Infinity : v === '\u0000-Inf' ? -Infinity : v));
}

/* ================= bewerter.py v1.2.1 ================= */
const SAEULEN_GEWICHTE = { 'Qualität': 0.20, 'Sicherheit': 0.15, 'Bewertung': 0.15, 'Momentum': 0.10, 'Kapitaldisziplin': 0.20, 'Wachstum': 0.20 };
const ANKER = {
  roic: [0.03, 0.10, 0.25], bruttomarge: [0.25, 0.40, 0.60], fcf_marge: [-0.05, 0.08, 0.20], gp_assets: [0.10, 0.30, 0.55],
  accruals: [0.10, 0.00, -0.05], netdebt_ebitda: [4.0, 1.5, -0.5], zinsdeckung: [2.0, 8.0, 25.0], ek_quote: [0.15, 0.40, 0.65],
  margen_vola: [0.10, 0.04, 0.01], beta: [2.0, 1.2, 0.7], fcf_rendite: [0.0, 0.035, 0.07], ev_ebit: [40.0, 20.0, 10.0],
  rdcf_luecke: [0.20, 0.0, -0.08], peg: [3.0, 1.5, 0.8], rendite_12_1: [-0.20, 0.08, 0.40], sma200_abstand: [-0.20, 0.0, 0.15],
  eps_revision_3m: [-0.10, 0.0, 0.08], verwaesserung: [0.05, 0.01, -0.02], sbc_quote: [0.15, 0.05, 0.01],
  bilanz_vs_umsatz: [0.15, 0.0, -0.05], inkr_roic: [0.0, 0.12, 0.30], umsatz_cagr: [0.0, 0.08, 0.20], ebit_cagr: [-0.05, 0.10, 0.25],
  erw_wachstum: [0.0, 0.08, 0.20], rule_of_40: [10.0, 30.0, 50.0], margentrend: [-0.03, 0.0, 0.03],
};
const PROFILE = {
  allgemein: { ziel_fcf_marge: 0.12, wacc: 0.09, anker: {} },
  software: { ziel_fcf_marge: 0.28, wacc: 0.095, anker: {
    bruttomarge: [0.55, 0.70, 0.82], fcf_marge: [0.0, 0.15, 0.30], roic: [0.05, 0.12, 0.30],
    fcf_rendite: [-0.01, 0.025, 0.05], ev_ebit: [60, 30, 15], sbc_quote: [0.20, 0.08, 0.02],
    umsatz_cagr: [0.05, 0.15, 0.30], erw_wachstum: [0.05, 0.15, 0.30] } },
  halbleiter: { ziel_fcf_marge: 0.25, wacc: 0.095, anker: {
    bruttomarge: [0.35, 0.50, 0.65], roic: [0.05, 0.12, 0.30], fcf_rendite: [-0.01, 0.025, 0.05],
    ev_ebit: [60, 30, 15], umsatz_cagr: [0.03, 0.12, 0.25], erw_wachstum: [0.03, 0.12, 0.25] } },
  industrie_robotik: { ziel_fcf_marge: 0.10, wacc: 0.09, anker: { bruttomarge: [0.20, 0.32, 0.45], ev_ebit: [35, 20, 11] } },
  biotech_pharma: { ziel_fcf_marge: 0.25, wacc: 0.10, anker: {
    bruttomarge: [0.50, 0.70, 0.85], ev_ebit: [45, 22, 12], sbc_quote: [0.15, 0.06, 0.02] } },
  fruehphase: { ziel_fcf_marge: 0.20, wacc: 0.12, anker: {
    umsatz_cagr: [0.10, 0.30, 0.60], erw_wachstum: [0.10, 0.30, 0.60], sbc_quote: [0.30, 0.12, 0.04],
    fcf_rendite: [-0.10, -0.02, 0.02] } },
};
const GRENZEN = [[72, 'Starker Kauf'], [60, 'Kauf'], [45, 'Halten'], [35, 'Reduzieren'], [-1, 'Verkaufen / Meiden']];
const STUFEN = GRENZEN.map(g => g[1]);
const SAEULEN = {
  'Qualität': ['roic', 'bruttomarge', 'fcf_marge', 'gp_assets', 'accruals'],
  'Sicherheit': ['netdebt_ebitda', 'zinsdeckung', 'ek_quote', 'margen_vola', 'beta'],
  'Bewertung': ['fcf_rendite', 'ev_ebit', 'rdcf_luecke', 'peg'],
  'Momentum': ['rendite_12_1', 'sma200_abstand', 'eps_revision_3m'],
  'Kapitaldisziplin': ['verwaesserung', 'sbc_quote', 'bilanz_vs_umsatz', 'inkr_roic'],
  'Wachstum': ['umsatz_cagr', 'ebit_cagr', 'erw_wachstum', 'rule_of_40', 'margentrend'],
};
const profilVon = sek => (typeof sek === 'string' && hasOwn(PROFILE, sek) ? PROFILE[sek] : PROFILE.allgemein);

function score(wert, anker) {
  let [s, m, g] = anker;
  if (wert == null || !isFin(wert)) return null;
  const sign = g > s ? 1 : -1;
  const x = wert * sign; s *= sign; m *= sign; g *= sign;
  if (x <= s) return 0.0;
  if (x >= g) return 100.0;
  return x < m ? 50 * (x - s) / (m - s) : 50 + 50 * (x - m) / (g - m);
}
function arr(d, k) {
  const v = get(d, k);
  if (v == null) return null;
  if (!Array.isArray(v)) throw new Error('„' + k + '“ muss eine Liste sein');
  return v.map(x => (x == null ? NaN : +x));
}
function ew(a, b, fn) {   // elementweise wie numpy (gleiche Länge oder Zahl)
  const A = Array.isArray(a), B = Array.isArray(b);
  if (A && B && a.length !== b.length) throw new Error('Zeitreihen haben unterschiedliche Längen');
  const n = A ? a.length : b.length, out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(A ? a[i] : a, B ? b[i] : b);
  return out;
}
const div = (a, b) => ew(a, b, (x, y) => (y === 0 ? NaN : x / y));
const last = (a, k = 1) => a[a.length - k];

function cagr(reihe, jahre = 3) {
  if (reihe == null || reihe.length <= jahre) return null;
  const a = reihe[reihe.length - 1 - jahre], b = last(reihe);
  if (a <= 0 || b <= 0) return null;
  return Math.pow(b / a, 1 / jahre) - 1;
}
function reverseDcf(ev, umsatz0, marge0, zielMarge, wacc, gTerm = 0.03, jahre = 10) {
  const ziel = pyMax(marge0, zielMarge);
  const wert = g => {
    let v = 0.0, u = umsatz0;
    for (let t = 1; t <= jahre; t++) {
      u *= 1 + g;
      const m = marge0 + (ziel - marge0) * Math.min(t, 5) / 5;
      v += u * m / Math.pow(1 + wacc, t);
    }
    const tv = u * ziel * (1 + gTerm) / (wacc - gTerm) / Math.pow(1 + wacc, jahre);
    return v + tv - ev;
  };
  return brentq(wert, -0.5, 2.0);
}

function bewerte(d) {
  const sektor = get(d, 'sektor', 'allgemein');
  const prof = profilVon(sektor);
  const anker = Object.assign({}, ANKER, prof.anker);
  const f = get(d, 'finanzen');
  if (f == null || typeof f !== 'object') throw new Error('„finanzen“ fehlt');
  const mk = get(d, 'markt') || {};
  const U = arr(f, 'umsatz'), BG = arr(f, 'bruttogewinn'), EBIT = arr(f, 'ebit'), NI = arr(f, 'nettogewinn');
  const OCF = arr(f, 'operativer_cf'), CAPEX = arr(f, 'capex'), SBC = arr(f, 'sbc');
  const BS = arr(f, 'bilanzsumme'), EK = arr(f, 'eigenkapital'), ND = arr(f, 'nettoverschuldung'), EBITDA = arr(f, 'ebitda');
  const ZINS = arr(f, 'zinsaufwand'), AKT = arr(f, 'aktien_verwaessert');
  const steuer = get(d, 'steuersatz', 0.21);
  const FCF = OCF && CAPEX ? ew(OCF, CAPEX, (o, c) => o - Math.abs(c)) : null;
  let IC = EK && ND ? ew(EK, ND, (e, n) => e + n) : null;
  if (IC) IC = IC.map(x => (x > 0 ? x : NaN));
  const NOPAT = EBIT ? EBIT.map(x => x * (1 - steuer)) : null;
  const margeEbit = EBIT ? div(EBIT, U) : null;

  const reihen = {
    roic: IC ? div(NOPAT, IC) : null,
    bruttomarge: BG ? div(BG, U) : null,
    fcf_marge: FCF ? div(FCF, U) : null,
    gp_assets: BG && BS ? div(BG, BS) : null,
    accruals: NI && OCF && BS ? div(ew(NI, OCF, (a, b) => a - b), BS) : null,
    netdebt_ebitda: ND && EBITDA ? div(ND, EBITDA) : null,
    zinsdeckung: ZINS && EBIT ? div(EBIT, ZINS.map(Math.abs)) : null,
    ek_quote: EK && BS ? div(EK, BS) : null,
    sbc_quote: SBC ? div(SBC, U) : null,
  };
  if (reihen.netdebt_ebitda) reihen.netdebt_ebitda = reihen.netdebt_ebitda.map((r, i) => (EBITDA[i] <= 0 ? (ND[i] > 0 ? 10.0 : -1.0) : r));
  if (reihen.zinsdeckung) reihen.zinsdeckung = reihen.zinsdeckung.map((r, i) => (Math.abs(ZINS[i]) < 1e-9 ? 100.0 : r));

  const werte = {}, scores = {}, details = {};
  for (const k of Object.keys(reihen)) {
    const r = reihen[k];
    if (!r || !r.length || r.every(x => !Number.isFinite(x))) continue;
    const idx = [];
    r.forEach((x, i) => { if (Number.isFinite(x)) idx.push(i); });
    const letzte = idx.slice(-3).map(i => r[i]).reverse();
    const gew = [0.5, 0.3, 0.2].slice(0, letzte.length);
    const niveau = npSum(letzte.map((x, i) => x * gew[i])) / npSum(gew);
    const sc = score(niveau, anker[k]);
    let trend = 0.0;
    const j = last(idx);
    if (j >= 3 && Number.isFinite(r[j - 3])) trend = clip((score(r[j], anker[k]) - score(r[j - 3], anker[k])) * 0.25, -10, 10);
    werte[k] = niveau; scores[k] = clip(sc + trend, 0, 100); details[k] = trend;
  }

  const setze = (k, v) => { if (v != null && isFin(v)) { werte[k] = v; scores[k] = score(v, anker[k]); } };
  if (margeEbit && margeEbit.length >= 3) {
    const m5 = margeEbit.slice(-5);
    if (m5.some(x => x < -0.5)) setze('margen_vola', 0.20);
    else {
      setze('margen_vola', npNanStd(m5));
      setze('margentrend', m5.some(Number.isNaN) ? NaN : polyfitSlope(m5.map((_, i) => i), m5));
    }
  }
  setze('beta', get(mk, 'beta'));
  if (!hasOwn(scores, 'zinsdeckung')) setze('zinsdeckung', get(mk, 'zinsdeckung'));
  const ev = get(mk, 'ev');
  const U_b = hasOwn(mk, 'ttm_umsatz') ? mk.ttm_umsatz : (U ? last(U) : null);
  const FCF_b = hasOwn(mk, 'ttm_fcf') ? mk.ttm_fcf : (FCF ? last(FCF) : null);
  const EBIT_b = hasOwn(mk, 'ttm_ebit') ? mk.ttm_ebit : (EBIT ? last(EBIT) : null);
  if (tru(ev) && FCF_b != null) setze('fcf_rendite', FCF_b / ev);
  if (tru(ev) && EBIT_b != null && EBIT_b > 0) setze('ev_ebit', ev / EBIT_b);
  else if (tru(ev) && EBIT_b != null) { werte.ev_ebit = NaN; scores.ev_ebit = 0.0; }
  if (tru(get(mk, 'kgv_fwd')) && tru(get(mk, 'eps_wachstum_erwartet')) && mk.eps_wachstum_erwartet > 0)
    setze('peg', mk.kgv_fwd / (mk.eps_wachstum_erwartet * 100));
  setze('rendite_12_1', get(mk, 'rendite_12_1'));
  setze('sma200_abstand', get(mk, 'sma200_abstand'));
  setze('eps_revision_3m', get(mk, 'eps_revision_3m'));
  if (AKT && AKT.length >= 2) {
    const n = Math.min(3, AKT.length - 1);
    setze('verwaesserung', Math.pow(last(AKT) / AKT[AKT.length - 1 - n], 1 / n) - 1);
  } else setze('verwaesserung', get(mk, 'verwaesserung'));
  const g_u = U && U.length >= 4 ? cagr(U, 3) : U && U.length >= 2 ? cagr(U, U.length - 1) : null;
  const g_b = BS && BS.length >= 4 ? cagr(BS, 3) : null;
  if (g_u != null && g_b != null) setze('bilanz_vs_umsatz', g_b - g_u);
  if (NOPAT && IC && IC.length >= 4 && last(IC) - last(IC, 4) > 0)
    setze('inkr_roic', (last(NOPAT) - last(NOPAT, 4)) / (last(IC) - last(IC, 4)));
  setze('umsatz_cagr', g_u);
  if (EBIT && EBIT.length >= 4) setze('ebit_cagr', cagr(EBIT, 3));
  const g_erw = get(mk, 'umsatzwachstum_erwartet');
  setze('erw_wachstum', g_erw);
  const g_akt = g_erw != null ? g_erw : (U && U.length >= 2 ? last(U) / last(U, 2) - 1 : null);
  const fcfm_akt = FCF_b != null && tru(U_b) ? FCF_b / U_b : null;
  if (g_akt != null && fcfm_akt != null) setze('rule_of_40', 100 * (g_akt + fcfm_akt));

  let rdcf = null;
  if (tru(ev) && tru(U_b) && FCF_b != null) {
    rdcf = reverseDcf(ev, U_b, pyMax(fcfm_akt, -1.0), prof.ziel_fcf_marge, prof.wacc);
    const pl = [g_erw, g_u].filter(x => x != null);
    const plausibel = pl.length ? npMean(pl) : null;
    if (rdcf != null && plausibel != null) setze('rdcf_luecke', rdcf - 0.6 * plausibel);
  }

  const saeulen = {}, abdeckung = [];
  for (const s of Object.keys(SAEULEN)) {
    const ks = SAEULEN[s];
    const vorh = ks.filter(k => hasOwn(scores, k) && scores[k] != null).map(k => scores[k]);
    abdeckung.push(vorh.length / ks.length);
    saeulen[s] = vorh.length ? npMean(vorh) : null;
  }
  const gew = Object.keys(SAEULEN_GEWICHTE).filter(s => saeulen[s] != null);
  if (!gew.length) throw new Error('Zu wenige Fundamentaldaten für einen Score');
  const gesamt = pySum(gew.map(s => saeulen[s] * SAEULEN_GEWICHTE[s])) / pySum(gew.map(s => SAEULEN_GEWICHTE[s]));

  const flags = []; let deckel = 0;
  const flag = (text, max) => { flags.push(text); deckel = Math.max(deckel, STUFEN.indexOf(max)); };
  const w0 = k => (hasOwn(werte, k) ? werte[k] : 0);
  if (w0('netdebt_ebitda') > 4) flag('Hohe Verschuldung (Nettoschulden > 4× EBITDA)', 'Halten');
  if (w0('verwaesserung') > 0.05) flag('Starke Verwässerung (> 5 % neue Aktien pro Jahr)', 'Halten');
  if (w0('accruals') > 0.10) flag('Gewinne deutlich über Cashflow (Accruals > 10 % der Bilanz)', 'Halten');
  if (FCF && FCF.slice(-5).filter(x => x < 0).length >= 3) {
    const cash = ND ? -last(ND) : 0;
    const burn = last(FCF) < 0 ? -last(FCF) : 0;
    if (burn > 0 && cash < 2 * burn) flag('Finanzierungsrisiko: Cash reicht < 2 Jahre bei aktuellem Mittelabfluss', 'Reduzieren');
    else flags.push('Hinweis: in ≥ 3 der letzten 5 Jahre negativer Free Cashflow');
  }
  if (rdcf != null && rdcf > 0.30) flag('Bewertung preist ' + pyPct(rdcf, 0) + ' Umsatzwachstum p. a. für 10 Jahre ein', 'Halten');
  if (w0('sma200_abstand') < -0.20 && w0('eps_revision_3m') < 0)
    flag('Fallendes Messer: Kurs > 20 % unter 200-Tage-Linie und sinkende Gewinnschätzungen', 'Halten');
  if (gesamt >= GRENZEN[0][0] && saeulen['Bewertung'] != null && saeulen['Bewertung'] < 40)
    flag("Bewertungs-Säule < 40: kein 'Starker Kauf' – gutes Unternehmen, aber teurer Preis", 'Kauf');
  if (margeEbit) {
    const mm = margeEbit.filter(Number.isFinite);
    if (mm.length >= 4) {
      const med = npMedian(mm);
      if (mm.filter(x => Math.abs(x - med) > 0.30).length >= 2)
        flags.push('Datenhinweis: EBIT-Marge springt in ≥ 2 Jahren um > 30 %-Punkte – Sondereffekt, Zyklus oder Datenfehler prüfen');
    }
  }
  const fruehphase = !!(U && last(U) < 100 && (EBIT == null || last(EBIT) < 0));
  if (fruehphase) flags.push('Frühphase (Umsatz < 100 Mio., operativ unprofitabel): Score nur bedingt aussagekräftig');

  let stufe = GRENZEN.findIndex(g => gesamt >= g[0]);
  if (stufe < 0) throw new Error('Score nicht berechenbar');
  stufe = Math.max(stufe, deckel);
  const empf = STUFEN[stufe] + (fruehphase && stufe <= 1 ? ' (spekulativ)' : '');
  return {
    name: get(d, 'name'), ticker: get(d, 'ticker'), sektor: sektor,
    gesamt, empfehlung: empf, empfehlung_ohne_flags: GRENZEN.find(g => gesamt >= g[0])[1],
    saeulen, werte, scores, trends: details, flags, reverse_dcf_wachstum: rdcf,
    datenabdeckung: npMean(abdeckung), saeulen_kennzahlen: SAEULEN, fruehphase,
    anker,   // für die Ankerskalen in der Oberfläche (Zusatz, ändert nichts am Ergebnis)
  };
}

const NAMEN = { roic: 'ROIC', bruttomarge: 'Bruttomarge', fcf_marge: 'FCF-Marge', gp_assets: 'Bruttogewinn/Bilanz',
  accruals: 'Accruals', netdebt_ebitda: 'Nettoschulden/EBITDA', zinsdeckung: 'Zinsdeckung',
  ek_quote: 'Eigenkapitalquote', margen_vola: 'Margen-Schwankung', beta: 'Beta',
  fcf_rendite: 'FCF-Rendite', ev_ebit: 'EV/EBIT', rdcf_luecke: 'Reverse-DCF-Lücke', peg: 'PEG',
  rendite_12_1: 'Kurs 12-1 M.', sma200_abstand: 'Abstand 200-Tage', eps_revision_3m: 'EPS-Revision 3 M.',
  verwaesserung: 'Verwässerung p. a.', sbc_quote: 'Aktienvergütung/Umsatz', bilanz_vs_umsatz: 'Bilanz- minus Umsatzwachstum',
  inkr_roic: 'Inkrementeller ROIC', umsatz_cagr: 'Umsatz-CAGR 3 J.', ebit_cagr: 'EBIT-CAGR 3 J.',
  erw_wachstum: 'Erw. Umsatzwachstum', rule_of_40: 'Rule of 40', margentrend: 'Margentrend p. a.' };
const PROZENT = new Set(['roic', 'bruttomarge', 'fcf_marge', 'gp_assets', 'accruals', 'ek_quote', 'margen_vola', 'fcf_rendite',
  'rdcf_luecke', 'rendite_12_1', 'sma200_abstand', 'eps_revision_3m', 'verwaesserung', 'sbc_quote',
  'bilanz_vs_umsatz', 'inkr_roic', 'umsatz_cagr', 'ebit_cagr', 'erw_wachstum', 'margentrend']);

/* ================= technik.py v1.0.1 ================= */
const GEWICHTE = { 'Trend': 0.35, 'Momentum': 0.35, '52W-Hoch': 0.15, 'Timing': 0.15 };
const _sma = (x, n) => (x.length >= n ? npMean(x.slice(-n)) : null);
function _rsi(c, n = 14) {
  if (c.length < n + 1) return null;
  const d = []; for (let i = 1; i < c.length; i++) d.push(c[i] - c[i - 1]);
  const up = d.map(x => clip(x, 0, Infinity)), dn = d.map(x => clip(-x, 0, Infinity));
  let au = npMean(up.slice(0, n)), ad = npMean(dn.slice(0, n));
  for (let i = n; i < d.length; i++) { au = (au * (n - 1) + up[i]) / n; ad = (ad * (n - 1) + dn[i]) / n; }
  return ad === 0 ? 100.0 : 100 - 100 / (1 + au / ad);
}
function _atr(h, l, c, n = 14) {
  if (c.length < n + 1) return null;
  const tr = [];
  for (let i = 1; i < c.length; i++)
    tr.push(Math.max(h[i] - l[i], Math.max(Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]))));
  return npMean(tr.slice(-n));
}
function _swings(h, l, fenster = 5) {
  const hochs = [], tiefs = [];
  for (let i = fenster; i < h.length - fenster; i++) {
    if (h[i] === Math.max(...h.slice(i - fenster, i + fenster + 1))) hochs.push([i, h[i]]);
    if (l[i] === Math.min(...l.slice(i - fenster, i + fenster + 1))) tiefs.push([i, l[i]]);
  }
  return [hochs, tiefs];
}
function _cluster(levels, toleranz) {
  const zonen = [];
  for (const lv of [...levels].sort((a, b) => a - b)) {
    if (zonen.length && lv - last(last(zonen)) <= toleranz) last(zonen).push(lv);
    else zonen.push([lv]);
  }
  return zonen.map(z => [npMean(z), z.length]);
}
const pyMaxList = a => a.reduce((m, x) => (x > m ? x : m));
const pyMinList = a => a.reduce((m, x) => (x < m ? x : m));

function muster(t, c, h, l, v) {
  const hinweise = []; let punkte = 0;
  if (c.length < 30) return [hinweise, 0];
  const [hochs, tiefs] = _swings(h, l);
  if (hochs.length >= 2 && tiefs.length >= 2) {
    const H1 = last(hochs), H2 = last(hochs, 2), T1 = last(tiefs), T2 = last(tiefs, 2);
    const hh = H1[1] > H2[1], hl = T1[1] > T2[1];
    if (hh && hl) { hinweise.push('Aufwärtsstruktur: höhere Hochs und höhere Tiefs'); punkte += 2; }
    else if (!hh && !hl) { hinweise.push('Abwärtsstruktur: tiefere Hochs und tiefere Tiefs'); punkte -= 2; }
    if (Math.abs(H1[1] / H2[1] - 1) < 0.02 && last(c) < pyMinList(l.slice(H2[0], H1[0] + 1)) * 1.0) {
      hinweise.push('Mögliches Doppel-Top (Bestätigung durch Bruch des Zwischentiefs)'); punkte -= 3;
    }
    if (Math.abs(T1[1] / T2[1] - 1) < 0.02 && last(c) > pyMaxList(h.slice(T2[0], T1[0] + 1))) {
      hinweise.push('Doppel-Boden bestätigt (Ausbruch über Zwischenhoch)'); punkte += 3;
    }
  }
  if (hochs.length >= 2 && c.length >= 40) {
    const i1 = last(hochs, 2)[0], i2 = last(hochs)[0];
    const r1 = _rsi(c.slice(0, i1 + 1)), r2 = _rsi(c.slice(0, i2 + 1));
    if (tru(r1) && tru(r2) && last(hochs)[1] > last(hochs, 2)[1] && r2 < r1 - 3) {
      hinweise.push('Bärische RSI-Divergenz (Kurs höheres Hoch, RSI ' + pyFixed(r1, 0) + '→' + pyFixed(r2, 0) + ')'); punkte -= 3;
    }
  }
  if (c.length >= 21 && v != null && v.length === c.length) {
    const hmax = pyMaxList(h.slice(-21, -1));
    if (last(c) > hmax && last(v) > 1.5 * npMean(v.slice(-21, -1))) { hinweise.push('Ausbruch auf 20-Tage-Hoch mit erhöhtem Volumen'); punkte += 3; }
    else if (last(c) > hmax) { hinweise.push('Neues 20-Tage-Hoch (Volumen unauffällig)'); punkte += 1; }
  }
  if (c.length >= 40) {
    const bb = [];
    for (let i = 20; i <= c.length; i++) { const w = c.slice(i - 20, i); bb.push(npStd(w) / npMean(w)); }
    if (last(bb) <= pyMinList(bb) * 1.05) hinweise.push('Bollinger-Squeeze: Volatilität sehr niedrig, größere Bewegung wahrscheinlich');
  }
  return [hinweise, Math.trunc(clip(punkte, -5, 5))];
}

function analysiere(t0) {
  const t = Object.assign({}, t0), quelle = [];
  const reihe = get(t, 'tageskurse');
  let c = null, h = null, l = null, v = null;
  if (Array.isArray(reihe) && reihe.length) {
    c = reihe.map(r => +r.close); h = reihe.map(r => +r.high); l = reihe.map(r => +r.low);
    v = reihe.map(r => +(get(r, 'volume', 0)));
    const ber = [['atr14', _atr(h, l, c)], ['rsi14', _rsi(c)], ['sma50', _sma(c, 50)], ['sma200', _sma(c, 200)]];
    for (const [k, wert] of ber) if (get(t, k) == null && wert != null) { t[k] = wert; quelle.push(k + ' aus Tageskursen berechnet'); }
    if (get(t, 'kurs') == null) t.kurs = last(c);
    const ext = [];
    if (c.length >= 220) ext.push(['sma200_vor_20t', npMean(c.slice(-220, -20))]);
    if (c.length >= 200) { ext.push(['hoch52', pyMaxList(h.slice(-252))]); ext.push(['tief52', pyMinList(l.slice(-252))]); }
    if (c.length >= 253) ext.push(['rendite_12m', last(c) / c[c.length - 253] - 1]);
    if (c.length >= 127) ext.push(['rendite_6m', last(c) / c[c.length - 127] - 1]);
    for (const [k, wert] of ext) if (get(t, k) == null) { t[k] = wert; quelle.push(k + ' aus Tageskursen berechnet'); }
  }
  const p = get(t, 'kurs');
  if (p == null) throw new Error('Kein Kurs vorhanden');
  const alter = get(t, 'kurs_alter_tage');
  if (alter != null && alter > 3)
    quelle.push('WARNUNG: Kurs ist ' + (Number.isInteger(alter) ? String(alter) : pyRepr(alter)) + ' Tage alt – aktuellen Kurs prüfen, Marken ggf. neu rechnen');
  if (get(t, 'atr14') == null) { t.atr14 = p * 0.025; quelle.push('ATR geschätzt (2,5 % vom Kurs) – keine Tageskurse'); }

  const s50 = get(t, 'sma50'), s200 = get(t, 'sma200');
  const trend = [];
  if (tru(s200)) trend.push(p > s200 ? 100 : 0);
  if (tru(s50) && tru(s200)) trend.push(s50 > s200 ? 100 : 0);
  if (tru(s200) && tru(get(t, 'sma200_vor_20t'))) trend.push(s200 > t.sma200_vor_20t ? 100 : 0);
  const mom = [], r12 = get(t, 'rendite_12m'), r6 = get(t, 'rendite_6m'), rb = get(t, 'rendite_benchmark_12m');
  if (r12 != null) mom.push(clip(50 + r12 * 250, 0, 100));
  if (r6 != null) mom.push(clip(50 + r6 * 400, 0, 100));
  if (r12 != null && rb != null) mom.push(clip(50 + (r12 - rb) * 200, 0, 100));
  const h52 = get(t, 'hoch52');
  const hoch = tru(h52) ? clip((p / h52 - 0.70) / 0.30 * 100, 0, 100) : null;
  const r = get(t, 'rsi14'), ueber = tru(s50) ? p / s50 - 1 : 0;
  let timing;
  if (r != null && r < 30) timing = 70.0;
  else timing = 100 - (r != null ? clip((r - 70) * 5, 0, 60) : 0) - clip((ueber - 0.15) * 300, 0, 40);
  const teile = { 'Trend': trend.length ? npMean(trend) : null, 'Momentum': mom.length ? npMean(mom) : null, '52W-Hoch': hoch, 'Timing': timing };
  const g = Object.keys(GEWICHTE).filter(k => teile[k] != null);
  if (!g.length) throw new Error('Zu wenige Kursdaten für den Technik-Score');
  let sc = seqSum(g.map(k => teile[k] * GEWICHTE[k])) / pySum(g.map(k => GEWICHTE[k]));
  const [hinweise, mp] = c ? muster(t, c, h, l, v) : [[], 0];
  sc = clip(sc + mp, 0, 100);
  const exposure = clip((sc - 20) / 60, 0, 1);

  const atr = t.atr14, stuetz = [], wider = [];
  for (const [name, lv] of [['50-Tage-Linie', s50], ['200-Tage-Linie', s200], ['52W-Tief', get(t, 'tief52')]])
    if (tru(lv)) (lv < p ? stuetz : wider).push([lv, name]);
  if (tru(h52)) (h52 > p * 1.001 ? wider : stuetz).push([h52, '52W-Hoch']);
  if (c) {
    const [hochs, tiefs] = _swings(h, l);
    for (const [niveau, n] of _cluster(tiefs.map(x => x[1]), atr * 0.5))
      if (niveau < p) stuetz.push([niveau, 'Swing-Tief-Zone (' + n + '×)']);
    for (const [niveau, n] of _cluster(hochs.map(x => x[1]), atr * 0.5)) {
      if (niveau > p) wider.push([niveau, 'Swing-Hoch-Zone (' + n + '×)']);
      else stuetz.push([niveau, 'ehem. Widerstand, Swing-Hoch (' + n + '×)']);
    }
  }
  stuetz.sort((a, b) => (-a[0]) - (-b[0]) || 0);
  wider.sort((a, b) => a[0] - b[0] || 0);

  const ueberdehnt = (r != null && r > 70) || ueber > 0.15 || (s200 != null && p > 1.3 * s200);
  const stoppFuer = entry => {
    const unter = stuetz.filter(x => x[0] < entry - 0.5 * atr).map(x => x[0]);
    const s = unter.length ? unter[0] - 0.5 * atr : entry - 3 * atr;
    return Math.min(Math.max(s, entry - 5 * atr), entry - 2 * atr);
  };
  const einstiege = [];
  if (sc >= 60 && !ueberdehnt) einstiege.push(['Sofort (Trend intakt, nicht überdehnt)', p]);
  if (tru(s50) && s50 < p) {
    const grenze = pyMin(s50 + 0.5 * atr, p - 0.25 * atr);
    const kand = stuetz.filter(x => x[0] <= grenze).map(x => x[0]).concat([pyMin(s50, p) - 0.5 * atr]);
    einstiege.push(['Rücksetzer-Limit an 50-Tage-Linie/Unterstützung', pyMaxList(kand)]);
  } else if (tru(s200) && s200 < p) einstiege.push(['Rücksetzer-Limit an 200-Tage-Linie', s200 + 0.25 * atr]);
  if (tru(h52) && p >= 0.95 * h52) einstiege.push(['Ausbruch: Kauf-Stopp über 52W-Hoch', h52 * 1.01]);
  if (sc < 40 && tru(s200)) einstiege.push(['Trendwende abwarten: Wochenschluss über 200-Tage-Linie +2 %', s200 * 1.02]);
  const stufen = einstiege.map(([name, e]) => {
    const sl = stoppFuer(e);
    const w = wider.find(x => x[0] > e * 1.02);
    const ziel = w ? w[0] : e + 3 * (e - sl);
    const crv = e > sl ? (ziel - e) / (e - sl) : null;
    return { typ: name, einstieg: e, stopp: sl, ziel_technisch: ziel, crv };
  });
  const ausstieg = {
    trend_ausstieg: tru(s200) ? s200 * 0.98 : null,
    teilgewinn_ab: tru(s200) ? s200 * 1.30 : null,
    nachzieh_stopp: p - 3 * atr,
  };
  const werte = {};
  for (const k of ['kurs', 'kurs_datum', 'sma50', 'sma200', 'rsi14', 'atr14', 'hoch52', 'tief52', 'rendite_12m', 'rendite_6m', 'rendite_benchmark_12m'])
    werte[k] = get(t, k);
  return { score: sc, teile, muster_punkte: mp, muster: hinweise, exposure, ueberdehnt,
    stuetzen: stuetz.slice(0, 4), widerstaende: wider.slice(0, 4), einstiege: stufen, ausstieg, werte,
    datenhinweise: quelle, sma200_vor_20t: get(t, 'sma200_vor_20t') };
}

/* ================= analyse.py v3.0.1 ================= */
function fairValue(ev, mcap, kurs, umsatz, fcfMarge, zielMarge, wacc, g0, gTerm = 0.03, jahre = 10) {
  let u = umsatz, wert = 0.0;
  for (let t = 1; t <= jahre; t++) {
    const g = g0 + (gTerm - g0) * (t - 1) / (jahre - 1);
    u *= 1 + g;
    const m = fcfMarge + (zielMarge - fcfMarge) * Math.min(t, 5) / 5;
    wert += u * m / Math.pow(1 + wacc, t);
  }
  wert += u * zielMarge * (1 + gTerm) / (wacc - gTerm) / Math.pow(1 + wacc, jahre);
  return (wert - (ev - mcap)) / (mcap / kurs);
}
function szenarien(mk, f, prof) {
  let g = get(mk, 'umsatzwachstum_erwartet');
  if (g == null) g = get(f.werte, 'umsatz_cagr');
  if (g == null) return null;
  g = clip(g, -0.10, 0.50);
  const fm = mk.ttm_fcf / mk.ttm_umsatz, zm = prof.ziel_fcf_marge;
  const kurs = get(mk, 'kurs_fuer_marktkap');
  const A = [mk.ev, mk.marktkap, kurs, mk.ttm_umsatz, fm];
  if (fm < -0.5) return null;
  return {
    'Bär': fairValue(...A, pyMin(fm, zm), prof.wacc + 0.01, 0.5 * g),
    'Basis': fairValue(...A, (fm + zm) / 2, prof.wacc, 0.8 * g),
    'Bulle': fairValue(...A, pyMax(fm, zm), prof.wacc, 1.0 * g), g_start: g,
  };
}
const MATRIX = [
  [60, 60, 'KAUFEN', 'Einstieg jetzt möglich, bei Überdehnung gestaffelt (½ jetzt, ½ per Rücksetzer-Limit)'],
  [60, 40, 'KAUFEN GESTAFFELT', 'Teilposition (⅓–½) jetzt oder per Limit, Rest bei Trendbestätigung'],
  [60, 0, 'WATCHLIST', 'Fundamental gut, Trend negativ: erst kaufen, wenn der Trendwende-Trigger auslöst'],
  [45, 60, 'HALTEN / KLEINE POSITION', 'Nur kleine Position; bestehende halten, Stopp nachziehen'],
  [45, 0, 'HALTEN / BEOBACHTEN', 'Keine neuen Käufe; Bestand mit Trend-Ausstieg absichern'],
  [0, 40, 'NICHT KAUFEN', 'Hohes Absturzrisiko: Bestand abbauen, spätestens beim Trend-Ausstieg; höchstens als kleine Spekulation'],
  [0, 0, 'VERKAUFEN / MEIDEN', 'Fundamental schwach (hohes Absturzrisiko) und Abwärtstrend'],
];
const K_ANKER = { eps_revision_3m: [-0.10, 0.0, 0.08], ueberraschung: [-0.10, 0.02, 0.10], kursreaktion: [-0.08, 0.0, 0.08] };
const K_STUFEN = { insider_signal: { '-1': 25, '0': 50, '1': 70, '2': 90 }, text_signal: { '-2': 10, '-1': 30, '0': 50, '1': 70, '2': 90 } };
const K_NAMEN = { eps_revision_3m: 'EPS-Revision 3 M.', ueberraschung: 'Gewinnüberraschung', kursreaktion: 'Kursreaktion auf Zahlen',
  insider_signal: 'Insider', text_signal: 'KI-Textsignal' };

function katalysator(d) {
  const k = get(d, 'katalysator') || {}, teile = {};
  for (const name of Object.keys(K_ANKER)) if (get(k, name) != null) teile[name] = score(k[name], K_ANKER[name]);
  for (const name of Object.keys(K_STUFEN)) {
    if (get(k, name) == null) continue;
    const st = K_STUFEN[name], keys = Object.keys(st).map(Number);
    teile[name] = st[String(Math.trunc(clip(pyRoundInt(k[name]), Math.min(...keys), Math.max(...keys))))];
  }
  const q = [];
  for (const x of ['ueberraschung', 'kursreaktion']) if (hasOwn(teile, x)) { q.push(teile[x]); delete teile[x]; }
  if (q.length) teile.quartal = npMean(q);
  const vals = Object.values(teile);
  return [vals.length ? npMean(vals) : null, teile];
}
function ausschluesse(d, f) {
  const fin = get(d, 'finanzen') || {}, mk = get(d, 'markt') || {}, grund = [];
  if (hasOwn(f.werte, 'verwaesserung') && f.werte.verwaesserung > 0.05) grund.push('Verwässerung > 5 % p. a.');
  const ebit = (get(fin, 'ebit') || []).map(x => (x == null ? NaN : x)).filter(x => x === x);
  if (ebit.length && last(ebit) < 0 && ebit.slice(-5).filter(x => x < 0).length >= 2)
    grund.push('Verlustserie (Verlust im letzten GJ, ≥ 2 Verlustjahre in 5)');
  const u = get(mk, 'ttm_umsatz'), e = get(mk, 'ttm_ebit'), m = get(mk, 'marktkap');
  if (tru(u) && tru(m) && e != null && m / u > 10 && e / u < 0.05) grund.push('Lotterie-Profil (KUV > 10 bei operativer Marge < 5 %)');
  if (f.flags.some(x => x.startsWith('Finanzierungsrisiko'))) grund.push('Cash reicht < 2 Jahre');
  return grund;
}
function urteil(F, T, quali) {
  let u = null, h = null;
  for (const [fmin, tmin, uu, hh] of MATRIX) { u = uu; h = hh; if (F >= fmin && T >= tmin) break; }
  if (tru(quali) && (u === 'KAUFEN' || u === 'KAUFEN GESTAFFELT')) {
    u = 'WATCHLIST'; h = 'Zahlen gut, aber qualitatives Warnsignal: Klärung abwarten (' + quali.join('; ') + ')';
  }
  return [u, h];
}
function analyse(d) {
  const f = bewerte(d);
  const tech = analysiere(get(d, 'technik') || {});
  if (get(get(d, 'markt') || {}, 'eps_revision_3m') != null && get(get(d, 'katalysator') || {}, 'eps_revision_3m') != null)
    tech.datenhinweise.push("EPS-Revision steht in 'markt' und 'katalysator' – sie zählt doppelt (F-Momentum und K). Nur in 'katalysator' eintragen.");
  const mk = get(d, 'markt');
  if (mk == null || typeof mk !== 'object') throw new Error('„markt“ fehlt');
  const prof = profilVon(get(d, 'sektor', 'allgemein'));
  const F = f.gesamt, T = tech.score;
  const [K, kTeile] = katalysator(d);
  const C = K == null ? F : 0.4 * F + 0.6 * K;
  const aus = ausschluesse(d, f);
  const quali = get(d, 'qualitative_warnsignale', []) || [];
  let [u, handlung] = urteil(C, T, quali);
  if (aus.length) {
    u = 'AUSGESCHLOSSEN';
    handlung = 'Harte Ausschlussregel: ' + aus.join('; ') + ' – höchstens im Spekulationstopf (alle Spekulationen zusammen ≤ 10 % des Depots).';
  } else if (F < 45 && (u.startsWith('KAUFEN') || u.startsWith('HALTEN / KLEINE'))) {
    handlung += ' – Fundament schwach (F < 45): nur halbe Positionsgröße.';
  }
  let ziele = null;
  if (tru(get(mk, 'ev')) && tru(get(mk, 'marktkap')) && tru(get(mk, 'ttm_umsatz')) && get(mk, 'ttm_fcf') != null && tru(get(mk, 'kurs_fuer_marktkap')))
    ziele = szenarien(mk, f, prof);
  const mt = get(d, 'markt_T');
  const marktGrad = mt == null ? null : clip((mt - 20) / 60, 0, 1);
  const meta = {}; for (const k of ['name', 'ticker', 'waehrung', 'sektor']) meta[k] = get(d, k);
  return { meta, F, T, K, C, k_teile: kTeile, ausschluesse: aus, markt_grad: marktGrad,
    urteil: u, handlung, fundamental: f, technik: tech, kursziele: ziele,
    quali, notizen: get(d, 'notizen', {}), version: VERSION };
}

function bericht(a) {
  const m = a.meta, f = a.fundamental, t = a.technik, w = m.waehrung == null ? '' : m.waehrung;
  const kurs = t.werte.kurs;
  const kwert = a.K == null ? '–' : pyFixed(a.K, 0) + '/100';
  const kteile = Object.keys(a.k_teile).map(k => (K_NAMEN[k] || 'Quartal (Überraschung + Reaktion)') + ' ' + pyFixed(a.k_teile[k], 0)).join(', ') || 'keine Daten – C = F';
  let L = ['# ' + pyStr(m.name) + ' (' + pyStr(m.ticker) + ') – Gesamtanalyse',
    'Kurs ' + zDE(kurs, w) + ' (Stand ' + pyStr(t.werte.kurs_datum) + ') · Sektorprofil ' + pyStr(m.sektor), '',
    '## Urteil: **' + a.urteil + '**', a.handlung, '',
    '| Teil | Score | Einordnung |', '|---|---|---|',
    '| Fundamental F | ' + pyFixed(a.F, 0) + '/100 | ' + f.empfehlung + ' (Risikofilter) |',
    '| Katalysator K | ' + kwert + ' | ' + kteile + ' |',
    '| **Chancen-Score C** | **' + pyFixed(a.C, 0) + '/100** | ' + (a.K != null ? '0,4 × F + 0,6 × K' : 'ohne K-Daten = F') + ', entscheidet in der Matrix |',
    '| Technik | ' + pyFixed(a.T, 0) + '/100 | Investitionsgrad laut Trendmodell: ' + pyPct(t.exposure, 0) + ' |', '',
    ...(a.ausschluesse.length ? ['**Ausschluss:** ' + a.ausschluesse.join('; '), ''] : []),
    '*F ist vor allem ein Risikofilter: Im Test (59 Firmen, 2001–2025) schwankte das beste F-Drittel nur gut halb so stark ' +
    'und stürzte halb so oft um > 30 % ab wie das schlechteste – bei ähnlicher Median-Rendite. Eine Mehrrendite ist nicht belegt.*', ''];
  L.push('## Fundamental (6 Säulen)', '| Säule | Score |', '|---|---|');
  for (const s of Object.keys(f.saeulen)) L.push('| ' + s + ' | ' + (f.saeulen[s] == null ? '–' : pyFixed(f.saeulen[s], 0)) + ' |');
  if (f.reverse_dcf_wachstum != null) L.push('\nReverse-DCF: Der Kurs preist rund **' + pyPct(f.reverse_dcf_wachstum, 1) + ' Umsatzwachstum p. a.** (10 J.) ein.');
  if (f.flags.length) L.push('Fundamentale Red Flags:', ...f.flags.map(x => '- ' + x));
  L.push('', '## Technik', '| Komponente | Score |', '|---|---|');
  for (const k of Object.keys(t.teile)) L.push('| ' + k + ' | ' + (t.teile[k] == null ? '–' : pyFixed(t.teile[k], 0)) + ' |');
  L.push('| Muster-Anpassung | ' + (t.muster_punkte >= 0 ? '+' : '') + t.muster_punkte + ' |', '');
  const tw = t.werte;
  const r12 = tw.rendite_12m == null ? '–' : plus(pyPct(tw.rendite_12m, 0));
  L.push('50-Tage-Linie ' + zDE(tw.sma50) + ' · 200-Tage-Linie ' + zDE(tw.sma200) + ' · RSI(14) ' + zDE(tw.rsi14) + ' · ATR(14) ' + zDE(tw.atr14) + ' · ' +
    '52W-Hoch ' + zDE(tw.hoch52) + ' · 12-M-Rendite ' + r12);
  if (t.muster.length) L.push('', 'Muster/Hinweise:', ...t.muster.map(x => '- ' + x));
  L.push('', 'Unterstützungen: ' + t.stuetzen.map(([lv, n]) => zDE(lv) + ' (' + n + ')').join(', '),
    'Widerstände: ' + (t.widerstaende.map(([lv, n]) => zDE(lv) + ' (' + n + ')').join(', ') || 'keine (Kurs am Hoch)'));
  L.push('', '## Einstieg, Stopp, Ziel', '| Variante | Einstieg | Stopp | Risiko | Technisches Ziel | CRV |', '|---|---|---|---|---|---|');
  for (const e of t.einstiege) {
    const crv = e.crv == null ? '–' : pyFixed(e.crv, 1);
    L.push('| ' + e.typ + ' | ' + zDE(e.einstieg) + ' | ' + zDE(e.stopp) + ' | ' + pyPct((e.einstieg - e.stopp) / e.einstieg, 1) + ' | ' +
      zDE(e.ziel_technisch) + ' | ' + crv + ' |');
  }
  const au = t.ausstieg;
  L.push('', '## Ausstieg',
    '- **Trend-Ausstieg:** Wochenschluss unter ' + zDE(au.trend_ausstieg, w) + ' (200-Tage-Linie − 2 %) → verkaufen',
    '- **Teilgewinn:** über ' + zDE(au.teilgewinn_ab, w) + ' (1,3 × 200-Tage-Linie) ⅓ der Position verkaufen',
    '- **Nachzieh-Stopp für Gewinner:** höchster Schlusskurs seit Kauf − 3 × ATR (aktuell ' + zDE(au.nachzieh_stopp, w) + ')',
    '- **Fundamentaler Ausstieg:** Fundamental-Score < 45 oder eine These-Widerlegung tritt ein');
  if (tru(au.trend_ausstieg) && kurs < au.trend_ausstieg)
    L.push('- ⚠️ **Für Bestandshalter: Trend-Ausstieg ist bereits ausgelöst.** Regel: bei Fundamental ≥ 60 Position halbieren, ' +
      'sonst ganz verkaufen; Rest erst wieder aufstocken, wenn der Trendwende-Trigger auslöst.');
  if (a.kursziele) {
    const k = a.kursziele;
    L.push('', '## Kursziele (DCF, 10 Jahre)',
      'Bär ' + zDE(k['Bär'], w) + ' · **Basis ' + zDE(k.Basis, w) + '** · Bulle ' + zDE(k.Bulle, w) + ' ' +
      '→ Potenzial Basis ' + plus(pyPct(k.Basis / kurs - 1, 0)),
      'Annahmen: Startwachstum ' + pyPct(k.g_start, 0) + ' p. a. (Bär 50 %, Basis 80 %, Bulle 100 % davon), sinkt bis Jahr 10 auf 3 %; ' +
      'Marge Bär = Sektor-Zielmarge, Bulle = heutige Marge. Patentabläufe/Zyklen sind NICHT eingerechnet – qualitativ prüfen.');
  }
  L.push('', '## Positionsgröße', 'Max. 1 % des Depots riskieren: Stückzahl = 0,01 × Depotwert ÷ (Einstieg − Stopp). ' +
    'Höchstgewicht je Aktie 10 % × Investitionsgrad (' + pyPct(t.exposure, 0) + ') = ' + pyPct(0.10 * t.exposure, 0) + ' des Depots.');
  if (a.markt_grad != null)
    L.push('Markt-Ampel (Leitindex): Investitionsgrad ' + pyPct(a.markt_grad, 0) + ' → so viel der geplanten Einzelaktien-Quote investiert halten; ' +
      'wöchentlich, mindestens monatlich prüfen (nie nur jährlich).');
  if (a.quali.length) L.push('', '## Qualitative Warnsignale', ...a.quali.map(x => '- ' + x));
  if (t.datenhinweise.length) L.push('', 'Datenhinweise: ' + t.datenhinweise.join('; '));
  L.push('', '*Regelbasiertes Analysewerkzeug, keine Anlageberatung.*');
  return L.join('\n');
}

function kiPrompt(a) {
  const m = a.meta, f = a.fundamental, t = a.technik, w = m.waehrung == null ? '' : m.waehrung;
  const werte = {};
  for (const k of Object.keys(f.werte)) if (f.werte[k] === f.werte[k]) werte[k] = +pyFixed(f.werte[k], 4);
  const eTxt = t.einstiege.map(e => '  - ' + e.typ + ': Einstieg ' + pyFixed(e.einstieg, 2) + ', Stopp ' + pyFixed(e.stopp, 2) + ', Ziel ' + pyFixed(e.ziel_technisch, 2) +
    (tru(e.crv) ? ', CRV ' + pyFixed(e.crv, 1) : '')).join('\n');
  const kz = a.kursziele, au = t.ausstieg;
  const fx2 = x => (x == null ? 'n. a.' : pyFixed(x, 2));
  return `Du bist ein erfahrener, kritischer Aktienanalyst mit Schwerpunkt Wachstumsmärkte. Ich gebe dir das Ergebnis
meines regelbasierten Analysemodells zu ${pyStr(m.name)} (${pyStr(m.ticker)}). Diskutiere es mit mir auf Deutsch.

DEINE AUFGABEN
1. Prüfe die Zahlen auf Plausibilität und nenne fehlende oder veraltete Informationen (Datenstand beachten!).
2. Erkläre, welche 2–3 Faktoren das Urteil am stärksten treiben, und ob du zustimmst.
3. Spiele ein Bären- und ein Bullen-Szenario für die nächsten 12–36 Monate durch.
4. Bewerte Einstieg, Stopp und Ausstieg – sind die Marken sinnvoll? Was würdest du ändern?
5. Stelle mir Rückfragen zu meinem Anlagehorizont, Depotgröße und Risikotoleranz, bevor du Positionsgrößen empfiehlst.
Bleib ehrlich und widersprich, wenn etwas nicht passt. Keine Anlageberatung, sondern Analyse-Diskussion.

MODELL (Kurzbeschreibung)
- Fundamental: 6 Säulen (Qualität 20 %, Sicherheit 15 %, Bewertung 15 %, Momentum 10 %, Kapitaldisziplin 20 %, Wachstum 20 %),
  Kennzahlen der letzten 5 Geschäftsjahre, Scores 0–100, Red Flags deckeln die Empfehlung, Reverse-DCF.
- Technik: Trend 35 %, Momentum 35 %, Nähe 52W-Hoch 15 %, Timing/Überdehnung 15 %, Chartmuster max. ±5 Punkte.
  Getestet auf NASDAQ-100/Nikkei 1986–2026 und NASDAQ Composite 1972–2025: halbiert Drawdowns, schlägt Buy & Hold bei der Rendite nicht.
- Validierung Fundamental-Score (59 Firmen, 2001–2025): kein Renditevorteil, aber bestes Drittel mit etwa halber Schwankung
  und halber Absturzquote. Behandle F als Risikofilter, nicht als Renditeprognose.
- v3.0: Katalysator K (EPS-Revision, Gewinnüberraschung + Kursreaktion, Insider, KI-Textsignal), Chancen-Score C = 0,4 F + 0,6 K,
  harte Ausschlüsse (Verwässerung, Verlustserie, Lotterie-Profil, Cash < 2 J.). Monatliche Prüfung.
  Simulation: Mehrwert nur bei monatlicher Prüfung, realistisch 0 bis +1,5 % p. a.; nicht statistisch bewiesen.
- Entscheidung: Matrix aus Chancen-Score C (WAS) und Technik-Score (WANN/WIE VIEL).

ERGEBNIS
- Urteil: ${a.urteil} – ${a.handlung}
- Chancen-Score C ${pyFixed(a.C, 0)}/100; Katalysator K ${a.K != null ? pyFixed(a.K, 0) : 'n. a.'} (${pyJson(a.k_teile, true)}); Ausschlüsse: ${a.ausschluesse.join('; ') || 'keine'}
- Fundamental-Score ${pyFixed(a.F, 0)}/100 (${f.empfehlung}); Säulen: ${Object.keys(f.saeulen).filter(k => f.saeulen[k] != null).map(k => k + ' ' + pyFixed(f.saeulen[k], 0)).join(', ')}
- Reverse-DCF: Kurs preist ${f.reverse_dcf_wachstum != null ? pyFixed(100 * f.reverse_dcf_wachstum, 1) + ' %' : 'n. a.'} Umsatzwachstum p. a. ein
- Red Flags: ${f.flags.join('; ') || 'keine'}
- Technik-Score ${pyFixed(a.T, 0)}/100 (${Object.keys(t.teile).filter(k => t.teile[k] != null).map(k => k + ' ' + pyFixed(t.teile[k], 0)).join(', ')}), Investitionsgrad ${pyPct(t.exposure, 0)}
- Muster: ${t.muster.join('; ') || 'keine Auffälligkeiten'}
- Kurs ${pyStr(t.werte.kurs)} ${w} (Stand ${pyStr(t.werte.kurs_datum)}), SMA50 ${pyStr(t.werte.sma50)}, SMA200 ${pyStr(t.werte.sma200)}, RSI ${pyStr(t.werte.rsi14)}
- Einstiegsvarianten:
${eTxt}
- Ausstieg: Wochenschluss unter ${fx2(au.trend_ausstieg)}; Teilgewinn ab ${fx2(au.teilgewinn_ab)}
- Kursziele DCF (Wachstums-Fade, ohne Patent-/Zyklus-Effekte): ${kz ? 'Bär ' + pyFixed(kz['Bär'], 2) + ' / Basis ' + pyFixed(kz.Basis, 2) + ' / Bulle ' + pyFixed(kz.Bulle, 2) : 'n. a.'}
- Qualitative Warnsignale: ${a.quali.join('; ') || 'keine'}
- Notizen/These: ${pyJson(a.notizen, false)}

ROHKENNZAHLEN (Dezimalzahlen, 0.25 = 25 %)
${pyJson(werte, true)}
`;
}

/* ================= schnellbewerter.py (Stufe 1) ================= */
const EXTRA_ANKER = { piotroski: [3, 5, 8], altman_z: [1.8, 3.0, 6.0], eps_wachstum: [-0.05, 0.10, 0.25] };
const FELDER = ['cur', 'mcap', 'ev', 'fpe', 'peg', 'ev_ebit', 'roic', 'gm', 'om', 'fcfm', 'rev', 'fcf', 'ebitda',
  'netcash', 'debt_ebitda', 'intcov', 'beta', 'chg52', 'price', 'sma200', 'shares_chg', 'revg', 'epsg', 'altman', 'piotroski'];
function pyFloat(s) {   // float(s) für normale Dezimalzahlen; „nan“/„inf“ werden bewusst abgelehnt
  const t = s.trim();
  if (!/^[+-]?(\d+(_\d+)*(\.(\d+(_\d+)*)?)?|\.\d+(_\d+)*)([eE][+-]?\d+)?$/.test(t)) return null;
  return parseFloat(t.replace(/_/g, ''));
}
function num(s0) {
  let s = s0.trim().replace(/\$/g, '').replace(/,/g, '');
  s = s.replace(/\(.*?\)/g, '').trim();
  s = s.replace(/ billion/g, 'B').replace(/ million/g, 'M');
  if (s === 'n/a' || s === '' || s === '-') return null;
  let mult = 1.0;
  if (s.endsWith('%')) { s = s.slice(0, -1); mult = 0.01; }
  else if ('TBMK'.includes(s[s.length - 1])) { mult = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 }[s[s.length - 1]]; s = s.slice(0, -1); }
  const v = pyFloat(s);
  return v == null ? null : v * mult;
}
// Zeilen „TICKER|sektor|25 Felder“ lesen; fehlerhafte Zeilen kommen mit Grund zurück
function screeningLade(text) {
  const out = [];
  String(text).split(/\r?\n/).forEach((z, i) => {
    const zeile = z.trim();
    if (!zeile) return;
    const teile0 = zeile.split('|');
    if (teile0.length !== 3) { out.push({ fehler: 'Zeile ' + (i + 1) + ': Format TICKER|sektor|Felder erwartet', zeile: i + 1 }); return; }
    const [t, sek, rest] = teile0;
    const teile = rest.split(';');
    if (teile.length !== 25) { out.push({ fehler: 'Zeile ' + (i + 1) + ': 25 Felder erwartet, ' + teile.length + ' gefunden', zeile: i + 1, ticker: t }); return; }
    const d = {};
    FELDER.forEach((k, j) => { d[k] = k === 'cur' ? teile[j].trim() : num(teile[j]); });
    d.ticker = t; d.sektor = sek; d.zeile = i + 1;
    out.push(d);
  });
  return out;
}
function bewerte1(d) {
  const sek = d.sektor;
  if (sek === 'finanz') return null;
  if (!hasOwn(PROFILE, sek)) throw new Error('Unbekanntes Sektorprofil „' + sek + '“');
  const prof = PROFILE[sek];
  const a = Object.assign({}, ANKER, prof.anker, EXTRA_ANKER);
  const w = {};
  w.roic = d.roic; w.bruttomarge = d.gm;
  if (d.fcfm != null) w.fcf_marge = d.fcfm;
  else if (d.fcf != null && tru(d.rev)) w.fcf_marge = d.fcf / d.rev;
  w.piotroski = d.piotroski;
  const nc = d.netcash, eb = d.ebitda;
  if (nc != null && eb != null) w.netdebt_ebitda = eb > 0 ? -nc / eb : (nc > 0 ? -1.0 : 10.0);
  if (d.intcov != null) w.zinsdeckung = d.intcov;
  else if (nc != null && nc > 0 && eb != null && eb > 0) w.zinsdeckung = 100.0;
  w.altman_z = d.altman; w.beta = d.beta;
  if (d.fcf != null && tru(d.ev)) w.fcf_rendite = d.fcf / d.ev;
  if (d.ev_ebit != null && d.ev_ebit > 0) w.ev_ebit = d.ev_ebit;
  else if (d.om != null && d.om <= 0) w.ev_ebit = 999.0;
  if (d.peg != null && d.peg > 0) w.peg = d.peg;
  let rdcf = null;
  if (tru(d.ev) && tru(d.rev) && d.fcf != null && d.rev > 0) {
    rdcf = reverseDcf(d.ev, d.rev, pyMax(d.fcf / d.rev, -1.0), prof.ziel_fcf_marge, prof.wacc);
    if (rdcf != null && d.revg != null) w.rdcf_luecke = rdcf - 0.6 * d.revg;
  }
  w.rendite_12_1 = d.chg52;
  if (tru(d.price) && tru(d.sma200)) w.sma200_abstand = d.price / d.sma200 - 1;
  w.verwaesserung = d.shares_chg;
  w.erw_wachstum = d.revg; w.eps_wachstum = d.epsg;
  if (d.revg != null && w.fcf_marge != null) w.rule_of_40 = 100 * (d.revg + w.fcf_marge);
  for (const k of Object.keys(w)) if (w[k] == null) delete w[k];
  const sc = {}; for (const k of Object.keys(w)) sc[k] = score(w[k], a[k]);
  const S = { 'Qualität': ['roic', 'bruttomarge', 'fcf_marge', 'piotroski'],
    'Sicherheit': ['netdebt_ebitda', 'zinsdeckung', 'altman_z', 'beta'],
    'Bewertung': ['fcf_rendite', 'ev_ebit', 'rdcf_luecke', 'peg'],
    'Momentum': ['rendite_12_1', 'sma200_abstand'],
    'Kapitaldisziplin': ['verwaesserung'],
    'Wachstum': ['erw_wachstum', 'eps_wachstum', 'rule_of_40'] };
  const sae = {}, abd = [];
  for (const s of Object.keys(S)) {
    const v = S[s].filter(k => hasOwn(sc, k)).map(k => sc[k]);
    abd.push(v.length / S[s].length); sae[s] = v.length ? npMean(v) : null;
  }
  const g = Object.keys(SAEULEN_GEWICHTE).filter(s => sae[s] != null);
  if (!g.length) throw new Error('Zu wenige Kennzahlen');
  const gesamt = pySum(g.map(s => sae[s] * SAEULEN_GEWICHTE[s])) / pySum(g.map(s => SAEULEN_GEWICHTE[s]));
  const flags = []; let deckel = 0;
  const flag = (t, m) => { flags.push(t); deckel = Math.max(deckel, STUFEN.indexOf(m)); };
  const wg = k => (hasOwn(w, k) ? w[k] : 0);
  if (wg('netdebt_ebitda') > 4) flag('Schulden >4x EBITDA', 'Halten');
  if (wg('verwaesserung') > 0.05) flag('Verwässerung >5 %', 'Halten');
  if (rdcf != null && rdcf > 0.30) flag('Kurs preist ' + pyPct(rdcf, 0) + ' Wachstum p.a. ein', 'Halten');
  if (d.fcf != null && d.fcf < 0) {
    const unprofitabel = eb == null || eb <= 0;
    if (unprofitabel && (nc == null || nc < 2 * -d.fcf)) flag('Cash < 2 Jahre Mittelabfluss', 'Reduzieren');
    else flags.push('negativer FCF' + (unprofitabel ? '' : ' (Investitionsphase, operativ profitabel)'));
  }
  if (gesamt >= GRENZEN[0][0] && sae['Bewertung'] != null && sae['Bewertung'] < 40) flag('teuer: kein Starker Kauf', 'Kauf');
  const frueh = sek === 'fruehphase' || (d.om != null && d.om < 0 && (d.rev || 0) < 2e9);
  if (frueh) flags.push('Frühphase/unprofitabel');
  let stufe = GRENZEN.findIndex(x => gesamt >= x[0]);
  stufe = Math.max(stufe, deckel);
  return { ticker: d.ticker, sektor: sek, score: gesamt, empfehlung: STUFEN[stufe] + (frueh && stufe <= 1 ? ' (spek.)' : ''),
    saeulen: sae, abdeckung: npMean(abd), rdcf, flags };
}

const AK = {
  VERSION, ANKER, PROFILE, SAEULEN_GEWICHTE, SAEULEN, GRENZEN, STUFEN, NAMEN, PROZENT, GEWICHTE, MATRIX,
  K_ANKER, K_STUFEN, K_NAMEN, EXTRA_ANKER, FELDER,
  score, cagr, reverseDcf, bewerte, analysiere, muster, fairValue, szenarien, katalysator, ausschluesse, urteil, analyse,
  bericht, kiPrompt, num, screeningLade, bewerte1, profilVon,
  // Hilfen
  npSum, npMean, npStd, npMedian, polyfitSlope, brentq, pyFixed, pyPct, pyRepr, pyJson, pyRoundInt, zDE, parseJsonMitNaN,
  sma: _sma, rsi: _rsi, atr: _atr, swings: _swings, cluster: _cluster, clip,
};
if (typeof module !== 'undefined' && module.exports) module.exports = AK;
else root.AK = Object.freeze(AK);
})(typeof globalThis !== 'undefined' ? globalThis : this);
