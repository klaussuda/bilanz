/* Detailseite einer Aktie (Aufbau nach Abschnitt 9 der Spezifikation; auf dem Handy zuerst Urteil und Marken).
   Alle Modellwerte kommen aus aktien-kern.js (AK). Hier wird nur gezeichnet. Ausnahmen, klar markiert als
   „nur Anzeige“: Linien über die Zeit im Kurschart, 5-Jahres-Kleindiagramme, Was-wäre-wenn-Rechner, Positionsrechner.
   Texte aus Importen nur über esc(); Links nur https. */
(function () {
'use strict';
const BA = window.BilanzAktien, I = BA._intern, AK = window.AK;
const api = () => I.api();
const E = s => api().esc(s);
const { zahl, pz, sc, preis, badge } = I;
const st = { tage: 126, wenn: {} };
const FARBE = { F: '#0b7f81', K: '#b97f00', C: '#3b5bdb', T: '#6c4ab6' };

const svgT = (x, y, t, a) => `<text x="${x}" y="${y}"${a ? ' ' + a : ''}>${E(t)}</text>`;
const kap = (titel, sub, inhalt, id) => `<section class="dsec"${id ? ` id="${id}"` : ''}><h2>${E(titel)}${sub ? ` <small>${sub}</small>` : ''}</h2>${inhalt}</section>`;
const wertTxt = (k, v) => {
  if (v == null) return '–';
  if (typeof v === 'number' && Number.isNaN(v)) return 'negativ / n. a.';
  return AK.PROZENT.has(k) ? pz(v, 1) : zahl(v, Math.abs(v) >= 100 ? 0 : 2);
};
const ankerTxt = (k, v) => (AK.PROZENT.has(k) ? pz(v, Math.abs(v) < 0.1 && v !== 0 ? 1 : 0) : zahl(v, Math.abs(v) < 10 && v % 1 ? 1 : 0));

function aktieUndErgebnis() {
  const A = api(), a = A.S.aktien.find(x => x.id === A.param);
  return a ? { a, r: I.ergebnis(a) } : null;
}

/* ---------- 1 Kopf + Marken in Kurzform ---------- */
function kopf(a, r) {
  const e = r.erg, ki = I.kursInfo(a, r), d = r.d, w = d.waehrung || '';
  const eins = e.technik.einstiege, au = e.technik.ausstieg;
  const marken = eins.length ? eins.map(x => `<div class="mk1"><span>${E(x.typ.split(':')[0].split(' (')[0])}</span><b>${E(preis(x.einstieg, w))}</b><small>Stopp ${E(zahl(x.stopp))} · Ziel ${E(zahl(x.ziel_technisch))} · CRV <span class="${x.crv != null && x.crv < 1.5 ? 'kalt' : ''}">${x.crv == null ? '–' : zahl(x.crv, 1)}</span></small></div>`).join('')
    : '<div class="mk1"><span>Einstieg</span><b>kein Signal</b><small>Keine Einstiegsvariante trifft gerade zu.</small></div>';
  return `<section class="dkopf"><div class="lab">${E(a.ticker)}${d.isin ? ' · ' + E(d.isin) : ''} · ${E(e.etf ? 'ETF' : I.SEKTOREN[d.sektor] || d.sektor)}${d.boerse ? ' · ' + E(d.boerse) : ''}</div>
<p class="lead">${E(a.name)}</p>
<div class="kursz"><b>${E(preis(ki.kurs, w))}</b><span class="read">Stand ${ki.datum ? E(api().fDE(ki.datum)) : '–'}${a.kursNeu ? ' · von dir aktualisiert' : ''}</span></div>
${ki.alt ? `<div class="warnb"><b>Kurs ist ${ki.handelstage} Handelstage alt.</b> Die Marken können veraltet sein – trag den aktuellen Kurs aus deiner Broker-App ein. <button class="btn sm" data-akt="kurs">Kurs aktualisieren</button></div>` : ''}
<div class="uz">${badge(e.urteil, true)}</div><p class="hand">${E(e.handlung)}</p>
<div class="mks">${marken}<div class="mk1"><span>Trend-Ausstieg</span><b>${E(preis(au.trend_ausstieg, w))}</b><small>Wochenschluss darunter → verkaufen</small></div></div></section>`;
}

/* ---------- 2 Entscheidungsmatrix C × T ---------- */
function matrix(a, r) {
  const e = r.erg, W = 300, H = 300, l = 36, t = 10, rr = 290, b = 262;
  const X = c => l + (rr - l) * Math.max(0, Math.min(100, c)) / 100, Y = v => b - (b - t) * Math.max(0, Math.min(100, v)) / 100;
  const Z = [[60, 100, 60, 100, 'KAUFEN', 'u-kauf'], [60, 100, 40, 60, 'GESTAFFELT', 'u-gest'], [60, 100, 0, 40, 'WATCHLIST', 'u-watch'],
    [45, 60, 60, 100, 'KLEINE POS.', 'u-halt'], [45, 60, 0, 60, 'BEOBACHTEN', 'u-halt'], [0, 45, 40, 100, 'NICHT KAUFEN', 'u-nicht'], [0, 45, 0, 40, 'VERKAUFEN', 'u-verk']];
  const C = e.C, T = e.T;
  let s = `<defs><marker id="pf" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>`;
  for (const [c0, c1, t0, t1, lab, cls] of Z) {
    const inn = C >= c0 && (C < c1 || c1 === 100) && T >= t0 && (T < t1 || t1 === 100);
    s += `<rect x="${X(c0)}" y="${Y(t1)}" width="${X(c1) - X(c0)}" height="${Y(t0) - Y(t1)}" class="mz ${cls}" opacity="${inn ? 0.55 : 0.2}"${inn ? ' stroke="var(--ink)" stroke-width="2"' : ''}/>`;
    const w = X(c1) - X(c0);
    s += `<text x="${(X(c0) + X(c1)) / 2}" y="${(Y(t0) + Y(t1)) / 2 + 4}" text-anchor="middle" class="mzt" style="font-size:${w < 60 ? 9 : 11}px">${E(w < 60 ? lab.replace('KLEINE POS.', 'KLEIN').replace('BEOBACHTEN', 'BEOB.') : lab)}</text>`;
  }
  for (const v of [0, 45, 60, 100]) s += svgT(X(v), H - 20, String(v), 'text-anchor="middle" class="ax"');
  for (const v of [0, 40, 60, 100]) s += svgT(l - 6, Y(v) + 4, String(v), 'text-anchor="end" class="ax"');
  s += svgT((l + rr) / 2, H - 4, 'C – Chancen-Score →', 'text-anchor="middle" class="ax"');
  s += `<text x="12" y="${(t + b) / 2}" text-anchor="middle" class="ax" transform="rotate(-90 12 ${(t + b) / 2})">T – Technik →</text>`;
  const prev = vorige(a, e);
  if (prev) s += `<line x1="${X(prev.C)}" y1="${Y(prev.T)}" x2="${X(C)}" y2="${Y(T)}" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#pf)" class="fade"/><circle cx="${X(prev.C)}" cy="${Y(prev.T)}" r="5" fill="var(--sur)" stroke="var(--ink)" stroke-width="2"/>`;
  s += `<circle cx="${X(C)}" cy="${Y(T)}" r="8" fill="var(--ink)" stroke="var(--bg)" stroke-width="3" class="fade"/>`;
  const hin = [];
  if (e.ausschluesse.length) hin.push(['bd', 'Harte Ausschlüsse: ' + e.ausschluesse.join('; ') + ' → AUSGESCHLOSSEN, egal wo der Punkt liegt.']);
  if (e.F < 45) hin.push(['wn', 'F ' + sc(e.F) + ' < 45: Fundament schwach – bei Kaufurteilen nur halbe Positionsgröße.']);
  for (const q of e.quali) hin.push(['wn', 'Qualitatives Warnsignal: ' + q + (['KAUFEN', 'KAUFEN GESTAFFELT'].includes(matrixUrteil(C, T)) ? ' → Kaufurteil auf WATCHLIST gesenkt.' : '')]);
  if (e.K == null) hin.push(['', 'Keine Katalysator-Daten: C = F.']);
  return `<div class="mxw"><svg viewBox="0 0 ${W} ${H}" class="mx" role="img" aria-label="Entscheidungsmatrix: C ${sc(C)}, T ${sc(T)}, Feld ${E(e.urteil)}">${s}</svg>
<div><p class="read" style="margin-top:0">Punkt: diese Analyse (C ${sc(C)}, T ${sc(T)})${prev ? `. Pfeil von der Analyse vom ${E(api().fDE(prev.datum))} (C ${sc(prev.C)}, T ${sc(prev.T)})` : ''}.</p>
${hin.length ? `<ul class="hinw">${hin.map(([c, x]) => `<li class="${c}">${E(x)}</li>`).join('')}</ul>` : '<p class="read">Keine Ausschlüsse oder Warnsignale.</p>'}</div></div>`;
}
const matrixUrteil = (C, T) => AK.urteil(C, T, [])[0];
function vorige(a, e) {
  const L = api().S.analysen.filter(x => x.aktie === a.id && x.C != null && x.T != null).sort((x, y) => (x.datum + (x.ts || 0)).localeCompare(y.datum + (y.ts || 0)));
  const rest = L.filter(x => Math.abs(x.C - e.C) > 0.005 || Math.abs(x.T - e.T) > 0.005);
  return rest.length ? rest[rest.length - 1] : null;
}

/* ---------- 3 Scores ---------- */
function scores(r) {
  const e = r.erg, t = e.technik;
  const ring = (k, v, txt) => `<div class="sr"><div class="gring">${api().ring(v == null ? 0 : v / 100, FARBE[k], 96)}<span>${v == null ? '–' : Math.round(v)}</span></div><b>${k}</b><small>${E(txt)}</small></div>`;
  const mg = e.markt_grad, ampel = mg == null ? null : mg >= 2 / 3 ? 'g' : mg >= 1 / 3 ? 'y' : 'r';
  const rings = e.etf ? ring('T', e.T, 'Technik') : ring('F', e.F, 'Fundamental · ' + e.fundamental.empfehlung) + ring('K', e.K, e.K == null ? 'keine Daten' : 'Katalysator') + ring('C', e.C, '0,4 F + 0,6 K') + ring('T', e.T, 'Technik');
  return `<div class="srs">${rings}</div>
<div class="dgrid" style="margin-top:14px"><div class="card"><div class="chead"><b>Investitionsgrad (Trendmodell)</b><b>${pz(t.exposure)}</b></div><span class="bar" style="--c:${FARBE.T}"><i style="width:${(t.exposure * 100).toFixed(1)}%"></i></span>
<p class="read" style="margin:6px 0 0">clip((T − 20) ÷ 60). Höchstgewicht je Aktie: 10 % × ${pz(t.exposure)} = ${pz(0.1 * t.exposure, 1)} des Depots.</p></div>
<div class="card"><div class="chead"><b>Markt-Ampel</b><span class="read">${r.d.markt_T == null ? 'markt_T fehlt' : 'Leitindex T ' + sc(r.d.markt_T)}</span></div>
<div class="amp"><span class="al r${ampel === 'r' ? ' on' : ''}">Rot</span><span class="al y${ampel === 'y' ? ' on' : ''}">Gelb</span><span class="al g${ampel === 'g' ? ' on' : ''}">Grün</span></div>
<p class="read" style="margin:6px 0 0">${mg == null ? 'Ohne markt_T keine Markt-Ampel.' : `Investitionsgrad Markt ${pz(mg)}: so viel der geplanten Einzelaktien-Quote investiert halten, Rest wartet als Tagesgeld. Monatlich prüfen. Der ETF-Kern bleibt unberührt.`}</p></div></div>`;
}

/* ---------- 4 Fundamental ---------- */
function skala(k, v, scr, anker, trend) {
  const pos = scr == null ? null : Math.max(0, Math.min(100, scr));
  const pf = trend == null || Math.abs(trend) < 0.05 ? '' : trend > 0 ? '<span class="tr up" title="besser als vor 3 Jahren">▲</span>' : '<span class="tr dn" title="schlechter als vor 3 Jahren">▼</span>';
  return `<div class="kz"><div class="kzh"><span>${E(AK.NAMEN[k] || k)}</span><b>${E(wertTxt(k, v))} ${pf}<small>${scr == null ? '' : Math.round(scr) + ' P.'}</small></b></div>
<div class="sk">${pos == null ? '' : `<i style="left:${pos.toFixed(1)}%"></i>`}</div>
<div class="skl"><span>schlecht ${E(ankerTxt(k, anker[0]))}</span><span>mittel ${E(ankerTxt(k, anker[1]))}</span><span>gut ${E(ankerTxt(k, anker[2]))}</span></div></div>`;
}
function fundamental(r) {
  const f = r.erg.fundamental;
  const rows = Object.keys(AK.SAEULEN).map(s => {
    const v = f.saeulen[s], ks = AK.SAEULEN[s];
    const inner = ks.map(k => (Object.prototype.hasOwnProperty.call(f.scores, k) ? skala(k, f.werte[k], f.scores[k], f.anker[k], f.trends[k]) : `<div class="kz none"><div class="kzh"><span>${E(AK.NAMEN[k])}</span><b>nicht berechenbar</b></div><small class="read">${k === "roic" ? "z. B. weil das Nettocash größer ist als das Eigenkapital" : "Daten fehlen oder ergeben keinen sinnvollen Wert"}</small></div>`)).join('');
    return `<details class="sae"><summary><span class="nm">${E(s)} <span class="pct">${pz(AK.SAEULEN_GEWICHTE[s])}</span></span><span class="vl">${v == null ? '–' : Math.round(v)}</span><span class="bar" style="--c:${FARBE.F}"><i style="width:${v == null ? 0 : v.toFixed(1)}%"></i></span></summary><div class="kzs">${inner}</div></details>`;
  }).join('');
  return `<p class="read" style="margin-top:-4px">Antippen zeigt jede Kennzahl mit ihrer Ankerskala. ▲/▼ = Trend gegenüber vor 3 Jahren. Datenabdeckung ${pz(f.datenabdeckung)}.</p>
<div class="saes">${rows}</div>
${f.flags.length ? `<h3 class="h3">Red Flags und Hinweise</h3><ul class="hinw">${f.flags.map(x => `<li class="${x.startsWith('Hinweis') || x.startsWith('Datenhinweis') || x.startsWith('Frühphase') ? 'wn' : 'bd'}">${E(x)}</li>`).join('')}</ul>` : '<p class="read">Keine Red Flags.</p>'}
<h3 class="h3">Letzte 5 Geschäftsjahre <small class="read">nur Anzeige</small></h3>${fuenfJahre(r)}`;
}
function fuenfJahre(r) {   // nur Anzeige: Reihen direkt aus den importierten Jahreszahlen
  const fi = r.d.finanzen, U = fi.umsatz || [], n = U.length;
  if (!n) return '<p class="read">Keine Jahreszahlen.</p>';
  const jahre = fi.geschaeftsjahre && fi.geschaeftsjahre.length === n ? fi.geschaeftsjahre.map(String) : U.map((_, i) => 'J' + (i - n + 1 || ''));
  const q = (a, b) => a.map((x, i) => (b[i] ? x / b[i] : NaN));
  const fcf = fi.operativer_cf && fi.capex ? fi.operativer_cf.map((o, i) => o - Math.abs(fi.capex[i])) : null;
  const steuer = r.d.steuersatz == null ? 0.21 : r.d.steuersatz;
  const roic = fi.ebit && fi.eigenkapital && fi.nettoverschuldung ? fi.ebit.map((x, i) => { const ic = fi.eigenkapital[i] + fi.nettoverschuldung[i]; return ic > 0 ? x * (1 - steuer) / ic : NaN; }) : null;
  const reihen = [['Umsatz (Mio.)', U, false], ['EBIT-Marge', fi.ebit ? q(fi.ebit, U) : null, true], ['FCF-Marge', fcf ? q(fcf, U) : null, true], ['ROIC', roic, true]];
  return `<div class="fj">${reihen.map(([t, v, p]) => {
    if (!v || v.every(x => !Number.isFinite(x))) return `<div class="card"><b>${E(t)}</b><p class="read">keine Daten</p></div>`;
    const ok = v.filter(Number.isFinite), mx = Math.max(0, ...ok), mn = Math.min(0, ...ok), rg = mx - mn || 1, W = 150, H = 64, bw = W / n;
    const y = x => 4 + (mx - x) / rg * (H - 8);
    const bars = v.map((x, i) => Number.isFinite(x) ? `<rect x="${(i * bw + bw * 0.18).toFixed(1)}" y="${Math.min(y(x), y(0)).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${Math.max(1, Math.abs(y(x) - y(0))).toFixed(1)}" rx="2" fill="${x < 0 ? 'var(--u-verk)' : FARBE.F}" class="gy"/>` : '').join('');
    const letzt = v[n - 1];
    return `<div class="card"><div class="chead"><b>${E(t)}</b><b>${Number.isFinite(letzt) ? E(p ? pz(letzt, 1) : zahl(letzt, 0)) : '–'}</b></div>
<svg viewBox="0 0 ${W} ${H + 14}" class="fjs" role="img" aria-label="${E(t)} über ${n} Jahre">${bars}<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/>${jahre.map((j, i) => (i === 0 || i === n - 1) ? svgT(i * bw + bw / 2, H + 12, j, 'text-anchor="middle" class="ax"') : '').join('')}</svg></div>`;
  }).join('')}</div>`;
}

/* ---------- 5 Reverse-DCF ---------- */
function reverseDcf(r) {
  const f = r.erg.fundamental, rd = f.reverse_dcf_wachstum;
  const ge = r.d.markt.umsatzwachstum_erwartet, gu = f.werte.umsatz_cagr;
  const pl = [ge, gu].filter(x => x != null);
  if (rd == null) return `<p class="read">Nicht berechenbar: ${f.werte.fcf_rendite == null ? 'es fehlen EV, Umsatz oder Free Cashflow.' : 'kein Wachstum zwischen −50 % und +200 % rechtfertigt den heutigen Unternehmenswert.'}</p>`;
  const plaus = pl.length ? AK.npMean(pl) : null, mass = plaus == null ? null : 0.6 * plaus;
  const vals = [rd, plaus, mass].filter(x => x != null), lo = Math.min(0, ...vals) - 0.05, hi = Math.max(...vals) + 0.05;
  const W = 320, X = v => 16 + (W - 32) * (v - lo) / (hi - lo);
  let s = `<line x1="16" x2="${W - 16}" y1="40" y2="40" stroke="var(--line)" stroke-width="2"/><line x1="${X(0)}" x2="${X(0)}" y1="30" y2="50" stroke="var(--mut)"/>${svgT(X(0), 64, '0 %', 'text-anchor="middle" class="ax"')}`;
  if (mass != null) s += `<line x1="${X(mass)}" x2="${X(rd)}" y1="40" y2="40" stroke="${rd > mass ? 'var(--u-verk)' : 'var(--u-kauf)'}" stroke-width="6" stroke-linecap="round" class="fade"/>`;
  if (plaus != null) s += `<circle cx="${X(plaus)}" cy="40" r="6" fill="var(--bg)" stroke="var(--mut)" stroke-width="2"/>${svgT(X(plaus), 22, 'plausibel ' + pz(plaus, 1), 'text-anchor="middle" class="ax"')}`;
  if (mass != null) s += `<circle cx="${X(mass)}" cy="40" r="7" fill="var(--mut)"/>${svgT(X(mass), 84, '60 % davon ' + pz(mass, 1), 'text-anchor="middle" class="ax"')}`;
  s += `<circle cx="${X(rd)}" cy="40" r="8" fill="var(--ink)"/>${svgT(X(rd), 104, 'eingepreist ' + pz(rd, 1), 'text-anchor="middle" style="font-weight:700"')}`;
  return `<svg viewBox="0 0 ${W} 112" class="dumb" role="img" aria-label="Eingepreistes Wachstum ${pz(rd, 1)}, plausibles ${plaus == null ? 'unbekannt' : pz(plaus, 1)}">${s}</svg>
<p class="read">Der Kurs preist rund <b>${pz(rd, 1)} Umsatzwachstum pro Jahr</b> über 10 Jahre ein. Plausibel ist das Mittel aus Konsens${ge == null ? ' (fehlt)' : ' ' + pz(ge, 1)} und 3-Jahres-Wachstum${gu == null ? ' (fehlt)' : ' ' + pz(gu, 1)}; davon zählen 60 %, weil Wachstum nachlässt.${f.werte.rdcf_luecke != null ? ` Lücke ${pz(f.werte.rdcf_luecke, 1)}-Punkte (${f.werte.rdcf_luecke > 0 ? 'teurer als plausibel' : 'günstiger als plausibel'}).` : ''}</p>`;
}

/* ---------- 6 Katalysator ---------- */
function katalysator(r) {
  const e = r.erg, k = r.d.katalysator || {}, no = r.d.notizen || {};
  const teile = Object.keys(e.k_teile);
  const bg = teile.length ? `<div class="rows" style="gap:10px">${teile.map(t => `<div class="rb" style="padding:0;margin:0;width:100%"><span class="nm">${E(AK.K_NAMEN[t] || 'Quartal (Überraschung + Reaktion)')}</span><span class="vl">${Math.round(e.k_teile[t])}</span><span class="bar" style="--c:${FARBE.K}"><i style="width:${e.k_teile[t].toFixed(1)}%"></i></span></div>`).join('')}</div>` : '<p class="read">Keine Katalysator-Daten – deshalb gilt C = F.</p>';
  const tb = no.Textsignal || no['Textsignal-Begründung'] || no.Textsignal_Begruendung;
  const nz = k.naechste_zahlen, heute = api().today();
  return `${bg}${tb ? `<h3 class="h3">Begründung des KI-Textsignals</h3><p>${E(Array.isArray(tb) ? tb.join(' ') : tb)}</p>` : ''}
<p class="read">${nz ? `Nächste Quartalszahlen: <b>${E(api().fDE(nz))}</b> (${nz < heute ? 'vorbei – K neu bewerten' : 'in ' + I.dTage(heute, nz) + ' Tagen'})` : 'Nächster Zahlentermin unbekannt.'}${no.Katalysator ? ' · ' + E(typeof no.Katalysator === 'string' ? no.Katalysator : no.Katalysator.join(' ')) : ''}</p>`;
}

/* ---------- 7 Technik: Kurschart (interaktiv) ---------- */
function reihen(tk) {   // nur Anzeige: 50-/200-Tage-Linie und RSI(14) für jeden Tag
  const c = tk.map(x => x[4]), n = c.length, s50 = new Array(n).fill(null), s200 = new Array(n).fill(null), rsi = new Array(n).fill(null);
  for (let i = 0; i < n; i++) { if (i >= 49) s50[i] = AK.npMean(c.slice(i - 49, i + 1)); if (i >= 199) s200[i] = AK.npMean(c.slice(i - 199, i + 1)); }
  if (n > 14) {
    let au = 0, ad = 0;
    for (let i = 1; i <= 14; i++) { const d = c[i] - c[i - 1]; au += Math.max(d, 0); ad += Math.max(-d, 0); }
    au /= 14; ad /= 14; rsi[14] = ad === 0 ? 100 : 100 - 100 / (1 + au / ad);
    for (let i = 15; i < n; i++) { const d = c[i] - c[i - 1]; au = (au * 13 + Math.max(d, 0)) / 14; ad = (ad * 13 + Math.max(-d, 0)) / 14; rsi[i] = ad === 0 ? 100 : 100 - 100 / (1 + au / ad); }
  }
  return { c, s50, s200, rsi };
}
function technikHtml(r) {
  const t = r.erg.technik, tw = t.werte;
  const zr = [[63, '3 Monate'], [126, '6 Monate'], [252, '1 Jahr']];
  return `${r.tk.length ? `<div class="seg" role="group" aria-label="Zeitraum" style="max-width:360px">${zr.map(([n, l]) => `<button data-akt="zr" data-tage="${n}" aria-pressed="${st.tage === n}">${l}</button>`).join('')}</div>
<div class="card" style="margin-top:10px;padding:10px 6px 8px"><div class="read chr" id="chRead">&nbsp;</div><div class="fig" id="kchart" style="min-height:420px"><svg role="img" aria-label="Kurschart mit 50- und 200-Tage-Linie, Marken, RSI und Volumen"></svg></div>
<div class="leg" style="padding:0 8px"><span><i class="ln" style="--c:var(--ink)"></i>Schlusskurs</span><span><i class="ln" style="--c:#0b7f81"></i>50 Tage</span><span><i class="ln" style="--c:#e8590c"></i>200 Tage</span><span><i style="--c:var(--u-kauf);opacity:.4"></i>Unterstützung</span><span><i style="--c:var(--u-verk);opacity:.4"></i>Widerstand</span><span><i class="da" style="--c:var(--aktien)"></i>Einstieg</span><span><i class="da" style="--c:var(--u-verk)"></i>Stopp</span><span><i class="da" style="--c:var(--u-kauf)"></i>Ziel</span></div></div>`
    : '<p class="read">Keine Tageskurse – kein Kurschart. Fordere die Analyse mit Tageskursen neu an.</p>'}
<div class="dgrid" style="margin-top:14px"><div><h3 class="h3">Technik-Teile</h3><div class="rows" style="gap:10px">${Object.keys(t.teile).map(k => `<div class="rb" style="padding:0;margin:0;width:100%"><span class="nm">${E(k)} <span class="pct">${pz(AK.GEWICHTE[k])}</span></span><span class="vl">${sc(t.teile[k])}</span><span class="bar" style="--c:${FARBE.T}"><i style="width:${t.teile[k] == null ? 0 : t.teile[k].toFixed(1)}%"></i></span></div>`).join('')}
<div class="rb" style="padding:0;margin:0;width:100%"><span class="nm">Muster-Anpassung</span><span class="vl">${t.muster_punkte >= 0 ? '+' : '−'}${Math.abs(t.muster_punkte)}</span></div></div></div>
<div><h3 class="h3">Werte</h3><p class="read" style="margin:0">50-Tage-Linie ${zahl(tw.sma50)} · 200-Tage-Linie ${zahl(tw.sma200)} · RSI(14) ${zahl(tw.rsi14, 1)} · ATR(14) ${zahl(tw.atr14)} · 52W-Hoch ${zahl(tw.hoch52)} · 52W-Tief ${zahl(tw.tief52)} · 12 M. ${tw.rendite_12m == null ? '–' : pz(tw.rendite_12m)} · 6 M. ${tw.rendite_6m == null ? '–' : pz(tw.rendite_6m)}${t.ueberdehnt ? ' · <b>überdehnt</b>' : ''}</p>
<h3 class="h3">Muster-Hinweise <small class="read">empirisch schwach belegt, höchstens ±5 Punkte</small></h3>${t.muster.length ? `<ul class="hinw">${t.muster.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : '<p class="read">Keine Auffälligkeiten.</p>'}
${t.datenhinweise.length ? `<details class="dh"><summary class="read">Datenhinweise (${t.datenhinweise.length})</summary><ul class="hinw">${t.datenhinweise.map(x => `<li class="${x.startsWith('WARNUNG') || x.startsWith('EPS') ? 'wn' : ''}">${E(x)}</li>`).join('')}</ul></details>` : ''}</div></div>`;
}
function zeichneChart(el, r) {
  const svg = el.querySelector('svg'), rd = document.getElementById('chRead');
  const tk = r.tk, R = reihen(tk), t = r.erg.technik, w = r.d.waehrung || '';
  const atr = t.werte.atr14 || 0;
  const linien = [];
  t.einstiege.forEach((x, i) => { linien.push([x.einstieg, 'var(--aktien)', 'E' + (i + 1)]); if (i === 0) { linien.push([x.stopp, 'var(--u-verk)', 'Stopp']); linien.push([x.ziel_technisch, 'var(--u-kauf)', 'Ziel']); } });
  if (t.ausstieg.trend_ausstieg) linien.push([t.ausstieg.trend_ausstieg, '#e8590c', 'Trend-Ausstieg']);
  if (t.ausstieg.teilgewinn_ab) linien.push([t.ausstieg.teilgewinn_ab, '#6c4ab6', 'Teilgewinn']);
  if (Math.abs(t.werte.kurs - tk[tk.length - 1][4]) > 1e-9) linien.push([t.werte.kurs, 'var(--ink)', 'Kurs jetzt']);
  const staerke = n => { const m = /\((\d+)×\)/.exec(n); return m ? +m[1] : 1; };
  const zonen = t.stuetzen.map(([v, n]) => [v, staerke(n), 'var(--u-kauf)', n]).concat(t.widerstaende.map(([v, n]) => [v, staerke(n), 'var(--u-verk)', n]));
  let sel = null;
  const setRead = i => {
    if (i == null) { rd.textContent = 'Letzter Tageskurs ' + preis(tk[tk.length - 1][4], w) + ' (' + api().fDE(tk[tk.length - 1][0]) + ')' + (Math.abs(t.werte.kurs - tk[tk.length - 1][4]) > 1e-9 ? ' · aktueller Kurs ' + preis(t.werte.kurs, w) : '') + ' – über den Chart fahren oder tippen'; return; }
    rd.textContent = api().fDE(tk[i][0]) + ' · Schluss ' + zahl(tk[i][4]) + ' · 50 T ' + zahl(R.s50[i]) + ' · 200 T ' + zahl(R.s200[i]) + ' · RSI ' + zahl(R.rsi[i], 0) + ' · Vol. ' + zahl(tk[i][5], 0);
  };
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const n = Math.min(st.tage, tk.length), i0 = tk.length - n;
    const m = { l: 6, r: 58 }, pw = W - m.l - m.r, pT = 8, pH = Math.round(H * 0.6), rT = pT + pH + 18, rH = Math.round(H * 0.17), vT = rT + rH + 14, vH = H - vT - 18;
    const x = i => m.l + (i - i0 + 0.5) * pw / n;
    let lo = Infinity, hi = -Infinity;
    for (let i = i0; i < tk.length; i++) { lo = Math.min(lo, tk[i][3]); hi = Math.max(hi, tk[i][2]); }
    const sp = hi - lo;
    for (const [v] of linien.concat(zonen)) if (v >= lo - sp * 0.35 && v <= hi + sp * 0.35) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    lo -= (hi - lo) * 0.04; hi += (hi - lo) * 0.04;
    const y = v => pT + pH - (v - lo) / (hi - lo) * pH;
    let s = '';
    for (const [v, k, col] of zonen) {
      if (v < lo || v > hi) continue;
      const h = Math.max(3, Math.abs(y(v + atr * 0.25) - y(v - atr * 0.25)));
      s += `<rect x="${m.l}" y="${(y(v) - h / 2).toFixed(1)}" width="${pw}" height="${h.toFixed(1)}" fill="${col}" opacity="${Math.min(0.42, 0.08 + 0.07 * k).toFixed(2)}"/>`;
    }
    const tickSt = AK.clip(Math.pow(10, Math.floor(Math.log10((hi - lo) / 3))), 1e-6, 1e9);
    for (let v = Math.ceil(lo / tickSt) * tickSt; v <= hi; v += tickSt * (((hi - lo) / tickSt) > 8 ? 2 : 1)) s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/><text x="${W - 4}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${zahl(v, tickSt < 1 ? 2 : 0)}</text>`;
    const poly = (arr, col, wd, cls) => { const p = []; for (let i = i0; i < tk.length; i++) if (arr[i] != null) p.push(x(i).toFixed(1) + ',' + y(arr[i]).toFixed(1)); return p.length > 1 ? `<polyline points="${p.join(' ')}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linejoin="round" ${cls ? 'pathLength="1" class="draw"' : ''}/>` : ''; };
    s += poly(R.s200, '#e8590c', 1.6) + poly(R.s50, '#0b7f81', 1.6) + poly(R.c, 'var(--ink)', 2, true);
    for (const [v, col, lab] of linien) {
      if (v < lo || v > hi) continue;
      s += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 4" class="fade"/><text x="${m.l + pw - 4}" y="${(y(v) - 4).toFixed(1)}" text-anchor="end" style="fill:${col};font-weight:600;font-size:11px">${E(lab)} ${zahl(v)}</text>`;
    }
    // RSI
    const ry = v => rT + rH - v / 100 * rH;
    s += `<text x="${m.l}" y="${rT - 5}" style="font-size:11px">RSI(14)</text><rect x="${m.l}" y="${ry(70)}" width="${pw}" height="${ry(30) - ry(70)}" fill="var(--line)" opacity=".5"/>`;
    for (const v of [30, 70]) s += `<text x="${W - 4}" y="${ry(v) + 4}" text-anchor="end" style="font-size:11px">${v}</text>`;
    const rp = []; for (let i = i0; i < tk.length; i++) if (R.rsi[i] != null) rp.push(x(i).toFixed(1) + ',' + ry(R.rsi[i]).toFixed(1));
    if (rp.length > 1) s += `<polyline points="${rp.join(' ')}" fill="none" stroke="${FARBE.T}" stroke-width="1.4"/>`;
    // Volumen
    let vm = 1; for (let i = i0; i < tk.length; i++) vm = Math.max(vm, tk[i][5]);
    s += `<text x="${m.l}" y="${vT - 4}" style="font-size:11px">Volumen</text>`;
    const bw = Math.max(1, pw / n * 0.7);
    for (let i = i0; i < tk.length; i++) { const h = tk[i][5] / vm * vH; if (h > 0) s += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${(vT + vH - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${tk[i][4] >= (tk[i - 1] || tk[i])[4] ? 'var(--u-kauf)' : 'var(--u-verk)'}" opacity=".55"/>`; }
    // Monate
    let lastM = '';
    for (let i = i0; i < tk.length; i++) { const mm = tk[i][0].slice(0, 7); if (mm !== lastM) { if (lastM && (n <= 130 || +mm.slice(5) % 2)) s += `<text x="${x(i).toFixed(1)}" y="${H - 3}" text-anchor="middle" style="font-size:11px">${api().MON[+mm.slice(5) - 1]}</text>`; lastM = mm; } }
    if (sel != null && sel >= i0) {
      const cx = x(sel);
      s += `<line x1="${cx}" x2="${cx}" y1="${pT}" y2="${vT + vH}" stroke="var(--ink)" stroke-width="1"/><line x1="${m.l}" x2="${m.l + pw}" y1="${y(tk[sel][4])}" y2="${y(tk[sel][4])}" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="2 3"/><circle cx="${cx}" cy="${y(tk[sel][4])}" r="4.5" fill="var(--ink)" stroke="var(--sur)" stroke-width="2"/>`;
    }
    svg.innerHTML = s;
    const pick = ev => { const b = svg.getBoundingClientRect(); let i = i0 + Math.floor((ev.clientX - b.left - m.l) / pw * n); i = Math.max(i0, Math.min(tk.length - 1, i)); if (i !== sel) { sel = i; draw(); setRead(i); } };
    svg.onpointerdown = pick;
    svg.onpointermove = ev => { if (ev.pointerType === 'mouse' || ev.buttons) pick(ev); };
    svg.onpointerleave = ev => { if (ev.pointerType === 'mouse') { sel = null; draw(); setRead(null); } };
  };
  setRead(null);
  api().watch(el, draw);
}

/* ---------- 8 Einstieg/Stopp/Ziel als Leitern ---------- */
function leitern(r) {
  const t = r.erg.technik, w = r.d.waehrung || '';
  if (!t.einstiege.length) return '<p class="read">Gerade trifft keine Einstiegsvariante zu.</p>';
  return `<div class="leit">${t.einstiege.map(e => {
    const lo = Math.min(e.stopp, e.einstieg), hi = Math.max(e.ziel_technisch, e.einstieg), pd = (hi - lo) * 0.12 || 1, Y = v => 14 + (hi + pd - v) / (hi - lo + 2 * pd) * 172;
    const risk = (e.einstieg - e.stopp) / e.einstieg, schlecht = e.crv != null && e.crv < 1.5;
    return `<div class="card lt${schlecht ? ' lw' : ''}"><b class="ltt">${E(e.typ)}</b>
<svg viewBox="0 0 170 200" role="img" aria-label="Stopp ${zahl(e.stopp)}, Einstieg ${zahl(e.einstieg)}, Ziel ${zahl(e.ziel_technisch)}">
<rect x="56" y="${Y(e.einstieg)}" width="16" height="${Math.max(1, Y(e.stopp) - Y(e.einstieg))}" fill="var(--u-verk)" opacity=".35" class="gy"/>
<rect x="56" y="${Y(e.ziel_technisch)}" width="16" height="${Math.max(1, Y(e.einstieg) - Y(e.ziel_technisch))}" fill="var(--u-kauf)" opacity=".35" class="gy"/>
<line x1="64" x2="64" y1="${Y(hi + pd)}" y2="${Y(lo - pd)}" stroke="var(--line)" stroke-width="2"/>
${[[e.ziel_technisch, 'Ziel', 'var(--u-kauf)'], [e.einstieg, 'Einstieg', 'var(--ink)'], [e.stopp, 'Stopp', 'var(--u-verk)']].map(([v, l, c]) => `<line x1="46" x2="82" y1="${Y(v)}" y2="${Y(v)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/><text x="88" y="${Y(v) + 4}" style="fill:${c};font-weight:700">${zahl(v)}</text><text x="40" y="${Y(v) + 4}" text-anchor="end">${l}</text>`).join('')}
</svg><p class="read" style="margin:0">Risiko <b>${pz(risk, 1)}</b> · CRV <b class="${schlecht ? 'kalt' : ''}">${e.crv == null ? '–' : zahl(e.crv, 1)}</b>${w ? ' · ' + E(w) : ''}</p>
${schlecht ? '<p class="crvw">CRV unter 1,5 – lohnt selten.</p>' : ''}</div>`;
  }).join('')}</div><p class="read">Stopp: nächste Unterstützung unter dem Einstieg − 0,5 ATR, begrenzt auf 2–5 ATR. Ziel: nächster Widerstand mehr als 2 % über dem Einstieg, sonst Einstieg + 3 × Risiko.</p>`;
}

/* ---------- 9 Ausstieg ---------- */
function ausstieg(a, r) {
  const e = r.erg, au = e.technik.ausstieg, w = r.d.waehrung || '', kurs = e.technik.werte.kurs;
  const ausg = au.trend_ausstieg != null && kurs < au.trend_ausstieg, tg = au.teilgewinn_ab != null && kurs > au.teilgewinn_ab;
  const kz = e.kursziele, bull = kz && kurs > kz.Bulle;
  const fund = [];
  if (!e.etf && e.F < 45) fund.push('F ' + sc(e.F) + ' < 45');
  if (bull) fund.push('Kurs über dem Bullen-Kursziel');
  const wid = (r.d.notizen || {}).Widerlegung;
  return `<div class="rows" style="gap:12px">
<div class="ausz"><b>Trend-Ausstieg</b><span>Wochenschluss unter <b>${E(preis(au.trend_ausstieg, w))}</b> (200-Tage-Linie − 2 %) → verkaufen</span><span class="${ausg ? 'kalt' : 'gd'}">${ausg ? 'Ausgelöst' : 'Nicht ausgelöst'}</span></div>
<div class="ausz"><b>Teilgewinn</b><span>Über <b>${E(preis(au.teilgewinn_ab, w))}</b> (1,3 × 200-Tage-Linie) ⅓ verkaufen</span><span class="${tg ? 'kalt' : ''}">${tg ? 'Erreicht' : 'Nicht erreicht'}</span></div>
${(() => { const P = (BA.positionenVon ? BA.positionenVon(a.id) : []).filter(x => x.status && x.status.stopp != null);
  if (!P.length) return `<div class="ausz"><b>Nachzieh-Stopp</b><span>Höchster Schlusskurs seit Kauf − 3 ATR. Vom aktuellen Kurs aus: <b>${E(preis(au.nachzieh_stopp, w))}</b>. Trag die Position im Depot ein, dann rechnet die App ab deinem Kaufdatum.</span><span></span></div>`;
  return P.map(x => `<div class="ausz"><b>Nachzieh-Stopp</b><span>Deine Position vom ${E(api().fDE(x.p.kaufdatum))}: höchster Schlusskurs seit Kauf ${E(preis(x.status.hoch, w))} − 3 ATR = <b>${E(preis(x.status.stopp, w))}</b>${x.status.kurzeReihe ? ' (Tageskurse erst ab ' + E(api().fDE(r.tk[0][0])) + ')' : ''}</span><span class="${x.status.stoppAus ? 'kalt' : 'gd'}">${x.status.stoppAus ? 'Unterschritten' : 'Nicht ausgelöst'}</span></div>`).join(''); })()}
${e.etf ? '' : `<div class="ausz"><b>Fundamental</b><span>F < 45, These widerlegt oder Kurs dauerhaft über dem Bullen-Kursziel${wid ? ' · Widerlegungs-Auslöser siehe unten' : ''}</span><span class="${fund.length ? 'kalt' : 'gd'}">${fund.length ? E(fund.join(', ')) : 'Kein Grund erkennbar'}</span></div>`}
</div>
<div class="${ausg ? 'warnb' : 'card'}" style="margin-top:12px"><b>Hinweis für Bestandshalter:</b> ${ausg ? `Der Trend-Ausstieg ist <b>ausgelöst</b>. Regel: ${e.etf ? 'verkaufen' : e.F >= 60 ? 'F ≥ 60 → Position halbieren' : 'F < 60 → ganz verkaufen'}; erst wieder aufstocken, wenn der Trendwende-Trigger auslöst.` : 'Der Trend-Ausstieg ist nicht ausgelöst – Bestand halten, Stopp nachziehen.'}</div>`;
}

/* ---------- 10 Kursziele + Was-wäre-wenn ---------- */
function kursziele(a, r) {
  const e = r.erg, kz = e.kursziele, w = r.d.waehrung || '', kurs = e.technik.werte.kurs, mk = r.d.markt;
  if (!kz) {
    const fm = mk.ttm_fcf != null && mk.ttm_umsatz ? mk.ttm_fcf / mk.ttm_umsatz : null;
    return `<p class="read">${fm != null && fm < -0.5 ? 'Keine Kursziele: Bei stark negativem Free Cashflow (FCF-Marge ' + pz(fm) + ') ist ein DCF nicht aussagekräftig.' : 'Keine Kursziele: Es fehlen Unternehmenswert, Börsenwert, TTM-Umsatz, TTM-FCF oder das Startwachstum.'}</p>`;
  }
  const pts = [['Bär', kz['Bär']], ['Basis', kz.Basis], ['Bulle', kz.Bulle], ['Kurs', kurs]];
  const vals = pts.map(p => p[1]), lo = Math.min(...vals), hi = Math.max(...vals), pd = (hi - lo) * 0.1 || 1, W = 340, X = v => 18 + (W - 36) * (v - lo + pd) / (hi - lo + 2 * pd);
  let s = `<line x1="18" x2="${W - 18}" y1="52" y2="52" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>`;
  pts.forEach(([l, v], i) => {
    const k = l === 'Kurs', up = i % 2 === 0;
    s += `<line x1="${X(v)}" x2="${X(v)}" y1="40" y2="64" stroke="${k ? 'var(--ink)' : 'var(--aktien)'}" stroke-width="${k ? 3 : 2}" class="fade"/><text x="${X(v)}" y="${up ? 30 : 84}" text-anchor="middle" style="${k ? 'font-weight:800;fill:var(--ink)' : ''}">${E(l)} ${zahl(v)}</text>`;
  });
  const prof = AK.profilVon(r.d.sektor), fm = mk.ttm_fcf / mk.ttm_umsatz;
  const W0 = st.wenn[a.id] || (st.wenn[a.id] = { g: Math.round(kz.g_start * 100), zm: Math.round(prof.ziel_fcf_marge * 100), wacc: prof.wacc * 100 });
  return `<svg viewBox="0 0 ${W} 92" class="dumb" role="img" aria-label="Bär ${zahl(kz['Bär'])}, Basis ${zahl(kz.Basis)}, Bulle ${zahl(kz.Bulle)}, Kurs ${zahl(kurs)}">${s}</svg>
<div class="kzz">${[['Bär', kz['Bär']], ['Basis', kz.Basis], ['Bulle', kz.Bulle]].map(([l, v]) => `<div><span>${l}</span><b>${E(preis(v, w))}</b><small class="${v >= kurs ? 'gd' : 'kalt'}">${v >= kurs ? '+' : '−'}${pz(Math.abs(v / kurs - 1))}</small></div>`).join('')}</div>
<p class="read">Startwachstum ${pz(kz.g_start)} (Bär 50 %, Basis 80 %, Bulle 100 % davon), sinkt bis Jahr 10 auf 3 %. Marge: Bär = min(heute ${pz(fm)}, Ziel ${pz(prof.ziel_fcf_marge)}), Basis = Mittel, Bulle = max. WACC ${zahl(prof.wacc * 100, 1)} % (Bär +1 %). Patentabläufe und Zyklen sind NICHT eingerechnet.</p>
<div class="wenn"><b>Was wäre, wenn …? <span class="tag">Gedankenspiel – kein Modellergebnis</span></b>
<label class="sl">Startwachstum <output id="wg">${W0.g} %</output><input type="range" min="-10" max="50" step="1" value="${W0.g}" data-w="g" aria-label="Startwachstum in Prozent"></label>
<label class="sl">Zielmarge (FCF) <output id="wzm">${W0.zm} %</output><input type="range" min="-10" max="50" step="1" value="${W0.zm}" data-w="zm" aria-label="Zielmarge in Prozent"></label>
<label class="sl">WACC <output id="wwacc">${zahl(W0.wacc, 1)} %</output><input type="range" min="5" max="16" step="0.5" value="${W0.wacc}" data-w="wacc" aria-label="WACC in Prozent"></label>
<div class="kzz" id="wErg"></div><button class="btn sm ghost" data-akt="wennreset">Zurück auf die Modellwerte</button></div>`;
}
function wennRechnen(a, r) {   // nur Anzeige: gleiche Formeln wie analyse.szenarien, mit den Reglerwerten
  const box = document.getElementById('wErg');
  if (!box) return;
  const W0 = st.wenn[a.id], mk = r.d.markt, kurs = r.erg.technik.werte.kurs, w = r.d.waehrung || '';
  const g = AK.clip(W0.g / 100, -0.10, 0.50), zm = W0.zm / 100, wacc = W0.wacc / 100, fm = mk.ttm_fcf / mk.ttm_umsatz;
  const A = [mk.ev, mk.marktkap, mk.kurs_fuer_marktkap, mk.ttm_umsatz, fm];
  const v = { 'Bär': AK.fairValue(...A, Math.min(fm, zm), wacc + 0.01, 0.5 * g), Basis: AK.fairValue(...A, (fm + zm) / 2, wacc, 0.8 * g), Bulle: AK.fairValue(...A, Math.max(fm, zm), wacc, g) };
  box.innerHTML = Object.keys(v).map(l => `<div><span>${l}</span><b>${E(preis(v[l], w))}</b><small class="${v[l] >= kurs ? 'gd' : 'kalt'}">${v[l] >= kurs ? '+' : '−'}${pz(Math.abs(v[l] / kurs - 1))}</small></div>`).join('');
}

/* ---------- 11 Positionsgröße ---------- */
function position(a, r) {
  const e = r.erg, t = e.technik, w = r.d.waehrung || 'EUR', A = api();
  const dep = Math.round((BA.depotWert() || 0) / 100);
  const fx = w === 'EUR' ? 1 : ((A.S.aprefs.fx || {})[w] || {}).kurs;
  return `<div class="pos"><div class="grid2"><label class="f">Depotwert (€)<input id="pDep" class="in" inputmode="decimal" value="${dep ? dep : ''}" placeholder="z. B. 20000"></label>
<label class="f">Variante<select id="pVar" class="in">${t.einstiege.map((x, i) => `<option value="${i}">${E(x.typ.split(':')[0].split(' (')[0])} · ${zahl(x.einstieg)}</option>`).join('') || '<option value="">keine</option>'}</select></label>
${w === 'EUR' ? '' : `<label class="f">Wechselkurs: 1 ${E(w)} = … €<input id="pFx" class="in" inputmode="decimal" value="${fx ? String(fx).replace('.', ',') : ''}" placeholder="z. B. 0,92"></label>`}
<label class="f">Ordergebühr (€)<input id="pFee" class="in" inputmode="decimal" value="1" placeholder="z. B. 1"></label></div>
<div id="pErg" class="card" style="margin-top:12px"></div>
<p class="read">Regeln aus Abschnitt 7: höchstens 1 % des Depots riskieren · Höchstgewicht 10 % × Investitionsgrad · halbe Größe bei F < 45 · Frühphase und Spekulation zusammen höchstens 10 % des Depots. Rechenhilfe, keine Anlageberatung – vorher Horizont und Risikobereitschaft klären.</p></div>`;
}
const zahlIn = v => { const s = String(v || '').trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const x = Number(s); return s && Number.isFinite(x) ? x : NaN; };
function posRechnen(a, r) {
  const out = document.getElementById('pErg');
  if (!out) return;
  const e = r.erg, t = e.technik, w = r.d.waehrung || 'EUR';
  const dep = zahlIn(document.getElementById('pDep').value), fee = zahlIn(document.getElementById('pFee').value);
  const fxEl = document.getElementById('pFx'), fx = w === 'EUR' ? 1 : zahlIn(fxEl && fxEl.value);
  const v = t.einstiege[+document.getElementById('pVar').value];
  if (!v) { out.innerHTML = 'Keine Einstiegsvariante – keine Positionsgröße.'; return; }
  if (!(dep > 0)) { out.innerHTML = 'Trag deinen Depotwert ein.'; return; }
  if (!(fx > 0)) { out.innerHTML = 'Trag den Wechselkurs ' + E(w) + ' → € ein.'; return; }
  const ein = v.einstieg * fx, stp = v.stopp * fx, risiko = ein - stp;
  const spek = e.urteil === 'AUSGESCHLOSSEN' || r.d.sektor === 'fruehphase' || (e.fundamental && e.fundamental.fruehphase);
  const nRisk = Math.floor(0.01 * dep / risiko), maxG = 0.10 * t.exposure, nMax = Math.floor(dep * maxG / ein);
  let n = Math.min(nRisk, nMax), gr = [];
  gr.push('1 % Risiko: ' + nRisk + ' Stück'); gr.push('Höchstgewicht ' + pz(maxG, 1) + ': ' + nMax + ' Stück');
  if (spek) { const belegt = BA.depotSpekWert ? BA.depotSpekWert() : 0, nS = Math.max(0, Math.floor((dep * 0.10 - belegt) / ein)); n = Math.min(n, nS); gr.push('Spekulationstopf ≤ 10 %' + (belegt > 0 ? ' (schon ' + A_eur(belegt) + ' belegt)' : '') + ': ' + nS + ' Stück'); }
  if (e.F != null && e.F < 45) { n = Math.floor(n / 2); gr.push('F < 45: halbe Größe'); }
  const order = n * ein, feeP = order > 0 && fee >= 0 ? fee / order : null;
  out.innerHTML = `<div class="chead"><b>${n > 0 ? n + ' Stück' : 'Keine Position'}</b><b>${n > 0 ? A_eur(order) : ''}</b></div>
<p class="read" style="margin:4px 0 0">${E(gr.join(' · '))}${t.exposure === 0 ? ' · Investitionsgrad 0 %: laut Trendmodell jetzt keine Position' : ''}</p>
${n > 0 ? `<p class="read" style="margin:4px 0 0">Risiko bis Stopp: ${A_eur(n * risiko)} (${pz(n * risiko / dep, 2)} des Depots) · Anteil am Depot ${pz(order / dep, 1)}</p>` : ''}
${feeP != null ? `<p class="${feeP >= 0.005 ? 'crvw' : 'read'}" style="margin:6px 0 0">Ordergebühr ${pz(feeP, 2)} der Ordergröße${feeP >= 0.005 ? ' – ab 0,5 % lohnt es sich, seltener und größer zu kaufen oder einen Broker ohne Ordergebühr zu nutzen.' : '.'}</p>` : ''}
${spek ? '<p class="crvw" style="margin:6px 0 0">Nur im Spekulationstopf – alle Spekulationen zusammen höchstens 10 % des Depots.</p>' : ''}`;
}
const A_eur = v => zahl(v) + ' €';

/* ---------- 12 Texte ---------- */
function texte(r) {
  const d = r.d, no = d.notizen || {}, sw = d.swot;
  const L = v => (Array.isArray(v) ? v : v ? [v] : []);
  const wid = L(no.Widerlegung), these = L(no.These);
  const bek = new Set(['These', 'Widerlegung', 'Textsignal', 'Textsignal-Begründung', 'Textsignal_Begruendung', 'Katalysator']);
  const sonst = Object.keys(no).filter(k => !bek.has(k));
  const heute = api().today();
  return `${d.markt_potenzial ? `<h3 class="h3">Markt & Potenzial</h3><p>${E(d.markt_potenzial)}</p>` : ''}
${sw ? `<h3 class="h3">SWOT</h3><div class="swot">${[['Stärken', sw.staerken, 's'], ['Schwächen', sw.schwaechen, 'w'], ['Chancen', sw.chancen, 'o'], ['Risiken', sw.risiken, 't']].map(([t, xs, c]) => `<div class="sw4 ${c}"><b>${t}</b>${xs.length ? `<ul>${xs.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : '<p class="read">–</p>'}</div>`).join('')}</div>` : ''}
${these.length ? `<h3 class="h3">These</h3>${these.map(x => `<p>${E(x)}</p>`).join('')}` : ''}
${wid.length ? `<h3 class="h3">Widerlegungs-Auslöser</h3><ul class="hinw">${wid.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}
${d.qualitative_warnsignale.length ? `<h3 class="h3">Qualitative Warnsignale</h3><ul class="hinw">${d.qualitative_warnsignale.map(x => `<li class="bd">${E(x)}</li>`).join('')}</ul>` : ''}
${d.ereignisse.length ? `<h3 class="h3">Ereignisse</h3><ul class="hinw">${d.ereignisse.map(x => { const bald = x.offen && x.datum && x.datum >= heute && I.dTage(heute, x.datum) <= 14; return `<li class="${bald ? 'wn' : ''}">${x.datum ? E(api().fDE(x.datum)) + ': ' : ''}${E(x.text)}${x.offen ? ' (offen)' : ''}${bald ? ' – gestaffelt rund um das Ereignis' : ''}</li>`; }).join('')}</ul>` : ''}
${sonst.map(k => `<h3 class="h3">${E(k)}</h3>${L(no[k]).map(x => `<p>${E(x)}</p>`).join('')}`).join('')}
<p class="read">Nicht im Modell: Patentabläufe, Zyklus-Gipfel und Regulierung – immer selbst prüfen.</p>`;
}

/* ---------- 13 Datenstand & Quellen ---------- */
function quellen(a, r) {
  const d = r.d, ki = I.kursInfo(a, r), A = api();
  const q = d.quellen.filter(x => typeof x.url === 'string' && x.url.startsWith('https://'));
  return `<p class="read">Analyse vom ${E(A.fDE(a.analyse_datum))} · Kurs vom ${ki.datum ? E(A.fDE(ki.datum)) : '–'}${a.kursNeu ? ' (von dir eingetragen)' : ''} · eingefügt am ${a.importiert ? E(A.fDE(a.importiert)) : '–'} · Modell ${E(AK.VERSION)} · ${r.tk.length} Tageskurse</p>
${q.length ? `<ul class="qs">${q.map(x => `<li><a href="${E(x.url)}" target="_blank" rel="noopener noreferrer">${E(x.titel)}</a>${x.abgerufen ? ` <span class="read">· abgerufen ${E(A.fDE(x.abgerufen))}</span>` : ''}</li>`).join('')}</ul>` : '<p class="read">Keine Quellen angegeben.</p>'}
<p class="disc" style="margin-top:8px"><b>Regelbasiertes Analysewerkzeug, keine Anlageberatung.</b> Ein Renditevorteil bei Einzelaktien ist nicht belegt; F ist vor allem ein Risikofilter.</p>`;
}

/* ---------- Seite ---------- */
function vDetail() {
  const x = aktieUndErgebnis();
  if (!x) return `<div class="empty">Diese Aktie gibt es nicht (mehr). <button class="btn sm" data-act="tab" data-tab="aktien">Zur Watchlist</button></div>`;
  const { a, r } = x;
  if (!r.erg) return `<div class="narrow"><h2>${E(a.name)}</h2><div class="empty">${E(r.fehler)}</div><div class="btns" style="margin-top:14px"><button class="btn danger" data-akt="del" data-id="${E(a.id)}">Aktie entfernen</button></div></div>`;
  const e = r.erg;
  const knoepfe = `<div class="btns dbtn"><button class="btn acc" data-akt="kurs">Kurs aktualisieren</button><button class="btn ghost" data-akt="neuanf">Analyse neu anfordern</button>${e.etf ? '' : '<button class="btn ghost" data-akt="kiprompt">KI-Prompt kopieren</button><button class="btn ghost" data-akt="pdf">PDF-Bericht</button>'}<button class="btn ghost" data-akt="jsonaus">JSON speichern</button><button class="btn danger" data-akt="del" data-id="${E(a.id)}">Entfernen</button></div>`;
  if (e.etf) return `<div class="detail">${kopf(a, r)}${knoepfe}
${kap('Scores', '', scores(r))}${kap('Technik', 'Kurschart', technikHtml(r))}${kap('Einstieg, Stopp, Ziel', '', leitern(r))}${kap('Ausstieg', '', ausstieg(a, r))}${kap('Datenstand & Quellen', '', quellen(a, r))}</div>`;
  return `<div class="detail">${kopf(a, r)}${knoepfe}
${kap('Entscheidungsmatrix', 'C × T', matrix(a, r))}
${kap('Scores', '', scores(r))}
${kap('Fundamental', 'F ' + sc(e.F) + ' · ' + E(e.fundamental.empfehlung), fundamental(r))}
<div class="dgrid">${kap('Reverse-DCF', 'eingepreist vs. plausibel', reverseDcf(r))}${kap('Katalysator', e.K == null ? 'keine Daten' : 'K ' + sc(e.K), katalysator(r))}</div>
${kap('Technik', 'T ' + sc(e.T), technikHtml(r))}
${kap('Einstieg, Stopp, Ziel', '', leitern(r))}
${kap('Ausstieg', '', ausstieg(a, r))}
${kap('Kursziele', 'DCF-Szenarien', kursziele(a, r))}
${kap('Positionsgröße', 'Rechner', position(a, r))}
${kap('Markt, SWOT, These', '', texte(r))}
${kap('Datenstand & Quellen', '', quellen(a, r))}
${knoepfe}</div>`;
}
function afterDetail() {
  const x = aktieUndErgebnis();
  if (!x || !x.r.erg) return;
  const { a, r } = x;
  const ch = document.getElementById('kchart');
  if (ch) zeichneChart(ch, r);
  document.querySelectorAll('[data-w]').forEach(inp => {
    inp.oninput = () => {
      const k = inp.dataset.w, v = +inp.value;
      st.wenn[a.id][k] = v;
      document.getElementById('w' + k).textContent = (k === 'wacc' ? zahl(v, 1) : v) + ' %';
      wennRechnen(a, r);
    };
  });
  wennRechnen(a, r);
  ['pDep', 'pVar', 'pFx', 'pFee'].forEach(id => { const el = document.getElementById(id); if (el) el.oninput = el.onchange = () => posRechnen(a, r); });
  const fx = document.getElementById('pFx');
  if (fx) fx.addEventListener('change', () => {   // Wechselkurs merken (wird mit synchronisiert)
    const v = zahlIn(fx.value), A = api();
    if (!(v > 0 && v < 1e4)) return;
    A.S.aprefs.fx = Object.assign({}, A.S.aprefs.fx, { [r.d.waehrung]: { kurs: v, datum: A.today() } });
    A.S.aprefs.u = Date.now(); A.persist();
  });
  posRechnen(a, r);
}

/* ---------- Knöpfe ---------- */
function kursSheet() {
  const x = aktieUndErgebnis(); if (!x || !x.r.erg) return;
  const { a, r } = x, A = api(), w = r.d.waehrung || '';
  A.openSheet('Kurs aktualisieren', `<div class="stack"><p class="read" style="margin:0">Trag den aktuellen Kurs aus deiner Broker-App ein (${E(w || 'Kurswährung')}). Die App rechnet Technik, Marken und Urteil neu (Abschnitt 3.2). F und K bleiben, bis du eine neue Analyse einfügst.</p>
<div class="grid2"><label class="f">Kurs (${E(w)})<input id="kuK" class="in" inputmode="decimal" placeholder="${E(zahl(r.erg.technik.werte.kurs))}"></label><label class="f">Datum<input id="kuD" class="in" type="date" value="${A.today()}" max="${A.today()}"></label></div>
<div class="btns"><button class="btn acc grow" id="kuOk">Neu rechnen</button>${a.kursNeu ? '<button class="btn ghost" id="kuX">Eigenen Kurs entfernen</button>' : ''}</div></div>`, root => {
    setTimeout(() => { try { root.querySelector('#kuK').focus(); } catch (e) { /* egal */ } }, 250);
    root.querySelector('#kuOk').onclick = () => {
      const k = zahlIn(root.querySelector('#kuK').value), d = root.querySelector('#kuD').value;
      if (!(k > 0 && k < 1e9)) return A.bad(root.querySelector('#kuK'));
      if (!I.istDatum(d) || d > A.today()) return A.bad(root.querySelector('#kuD'));
      setzeKurs(a, r, { kurs: k, datum: d });
    };
    const xb = root.querySelector('#kuX');
    if (xb) xb.onclick = () => setzeKurs(a, r, null);
  });
}
function setzeKurs(a, r, kursNeu) {
  const A = api(), S = A.S, alt = r.erg.urteil;
  const n = Object.assign({}, a);
  if (kursNeu) n.kursNeu = kursNeu; else delete n.kursNeu;
  const i = S.aktien.indexOf(a);
  const neu = I.ergebnis(n);
  if (!neu.erg) { A.toast('Mit diesem Kurs lässt sich nicht rechnen: ' + neu.fehler); return; }
  S.aktien[i] = n;
  if (kursNeu) I.logEintrag(n, neu.d, neu.erg, 'kurs', I.fnv(kursNeu.kurs + '|' + kursNeu.datum + '|' + a.analyse_datum));
  A.closeSheet(); A.animNext = true; A.commit();
  A.toast(alt === neu.erg.urteil ? 'Neu gerechnet – Urteil bleibt ' + alt : 'Neu gerechnet: ' + alt + ' → ' + neu.erg.urteil);
}
function pdfBericht() {
  const x = aktieUndErgebnis(); if (!x || !x.r.erg) return;
  const { a, r } = x, A = api();
  try {
    const doc = A.MiniPDF();
    const P = s => String(s).replace(/\*\*/g, '').replace(/[≥]/g, '>=').replace(/[≤]/g, '<=').replace(/→/g, '->').replace(/−/g, '-').replace(/⅓/g, '1/3').replace(/⚠️|⚠/g, '!').replace(/[\u{1F300}-\u{1FAFF}️]/gu, '').replace(/[  ]/g, ' ');
    const W = 210, M = 16, CW = W - 2 * M; let y = 18;
    const need = h => { if (y + h > 279) { doc.addPage(); y = 18; } };
    doc.setFillColor(59, 91, 219); doc.rect(0, 0, W, 5);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(20, 18, 16); doc.text(P(a.name + ' (' + a.ticker + ')'), M, y + 6);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110, 104, 98);
    doc.text(P('Aktienanalyse ' + AK.VERSION + ' · Analyse vom ' + A.fDE(a.analyse_datum) + ' · erstellt am ' + A.fDE(A.today())), M, y + 13); y += 22;
    for (const raw of AK.bericht(r.erg).split('\n').slice(1)) {
      const zl = P(raw);
      if (/^\|[-|]+\|$/.test(zl.trim())) continue;
      if (!zl.trim()) { y += 2.5; continue; }
      let txt = zl, bold = false, size = 9.5;
      if (zl.startsWith('## ')) { txt = zl.slice(3); bold = true; size = 12.5; need(12); y += 3; }
      else if (zl.startsWith('|')) txt = zl.split('|').slice(1, -1).map(s => s.trim()).join('   ·   ');
      else if (zl.startsWith('*') && zl.endsWith('*')) txt = zl.slice(1, -1);
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(20, 18, 16);
      for (const t of doc.splitTextToSize(txt, CW)) { need(5); doc.text(t, M, y); y += size * 0.45; }
      if (bold) y += 1;
    }
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110, 104, 98); doc.text(P('Bilanz · ' + a.ticker + ' · Regelbasiertes Analysewerkzeug, keine Anlageberatung'), M, 290); doc.text('Seite ' + i + ' von ' + n, W - M, 290, { align: 'right' }); }
    A.saveFile('Aktie_' + a.ticker.replace(/[^A-Za-z0-9.-]/g, '_') + '_' + A.today() + '.pdf', doc.output('arraybuffer'));
  } catch (e) { console.error(e); A.toast('PDF konnte nicht erstellt werden'); }
}

// JSON-Ausgabe: Import-Format (wieder einlesbar) plus die berechneten Ergebnisse unter "ergebnis"
function jsonExport() {
  const x = aktieUndErgebnis(); if (!x || !x.r.erg) return;
  const { a, r } = x, A = api(), e = r.erg, t = e.technik;
  const technik = Object.assign({}, r.d.technik, { tageskurse: r.tk.map(z => ({ datum: z[0], open: z[1], high: z[2], low: z[3], close: z[4], volume: z[5] })) });
  if (a.kursNeu) Object.assign(technik, { kurs: a.kursNeu.kurs, kurs_datum: a.kursNeu.datum, kurs_alter_tage: 0 });
  const ergebnis = { berechnet_am: A.today(), modell: AK.VERSION, urteil: e.urteil, handlung: e.handlung, T: t.score, investitionsgrad: t.exposure,
    einstiege: t.einstiege, ausstieg: t.ausstieg, stuetzen: t.stuetzen, widerstaende: t.widerstaende, muster: t.muster, datenhinweise: t.datenhinweise,
    hinweis: 'Regelbasiertes Analysewerkzeug, keine Anlageberatung' };
  if (!e.etf) Object.assign(ergebnis, { F: e.F, K: e.K, C: e.C, k_teile: e.k_teile, saeulen: e.fundamental.saeulen, empfehlung_F: e.fundamental.empfehlung,
    red_flags: e.fundamental.flags, reverse_dcf: e.fundamental.reverse_dcf_wachstum, ausschluesse: e.ausschluesse, kursziele: e.kursziele, markt_grad: e.markt_grad });
  const aus = Object.assign({ format: 'aktienanalyse-v3' }, r.d, { technik, ergebnis });
  A.saveFile('Analyse_' + a.ticker.replace(/[^A-Za-z0-9.-]/g, '_') + '_' + A.today() + '.json', JSON.stringify(aus, null, 1));
}
Object.assign(BA._akt, {
  jsonaus: () => jsonExport(),
  kurs: () => kursSheet(),
  neuanf: () => { const x = aktieUndErgebnis(); if (x) I.kopiere(I.PROMPT(x.a.name + ' (' + x.a.ticker + ')'), 'Prompt'); },
  kiprompt: () => { const x = aktieUndErgebnis(); if (x && x.r.erg) I.kopiere(AK.kiPrompt(x.r.erg), 'KI-Prompt'); },
  pdf: () => pdfBericht(),
  zr: b => { st.tage = +b.dataset.tage; api().render(); },
  wennreset: () => { const x = aktieUndErgebnis(); if (!x) return; delete st.wenn[x.a.id]; api().render(); },
});
BA.TABS.aktie = { title: 'Aktie', hash: 'aktie', view: vDetail, after: afterDetail };
})();
