/* Aktien-Bereich, Teil 2: Depot, Sparpläne (Brücke zum Budget), Logbuch, Screening.
   Modellwerte (Urteil, Marken, Screening-Scores) kommen nur aus aktien-kern.js (AK).
   Hier: Depot-Buchhaltung (Wert, Gewinn/Verlust, Gewicht, Aufteilung), Nachzieh-Stopp ab Kaufdatum,
   Logbuch-Vergleich mit dem MSCI World. Beträge im Depot in Euro; Aktienkurse in Kurswährung × Wechselkurs. */
(function () {
'use strict';
const BA = window.BilanzAktien, I = BA._intern, AK = window.AK;
const api = () => I.api();
const E = s => api().esc(s);
const { zahl, pz, sc, preis, badge } = I;
const ART = { kern: 'ETF-Kern', einzel: 'Einzelaktie', spek: 'Spekulation' };
const ARTF = { kern: '#0b7f81', einzel: '#3b5bdb', spek: '#f08c00' };
const euro = v => (v == null || !Number.isFinite(v) ? '–' : zahl(v) + ' €');
const zahlIn = v => { const s = String(v || '').trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const x = Number(s); return s && Number.isFinite(x) ? x : NaN; };
const S = () => api().S;
const aktieVon = id => (id ? S().aktien.find(x => x.id === id) : null);

/* ================= Wechselkurse ================= */
function fxOf(w) {
  if (!w || w === 'EUR') return 1;
  const f = (S().aprefs.fx || {})[w];
  return f && f.kurs > 0 ? f.kurs : null;
}
function setFx(w, v) {
  const A = api();
  A.S.aprefs.fx = Object.assign({}, A.S.aprefs.fx, { [w]: { kurs: v, datum: A.today() } });
  A.S.aprefs.u = Date.now();
}

/* ================= Depot: Bewertung ================= */
function kursJetzt(p) {   // aktueller Kurs je Stück in Euro + Herkunft
  const a = aktieVon(p.aktie);
  if (a) {
    const r = I.ergebnis(a);
    if (r.erg) {
      const ki = I.kursInfo(a, r), w = r.d.waehrung || 'EUR', fx = fxOf(w);
      if (fx) return { eur: ki.kurs * fx, datum: ki.datum, quelle: 'Analyse', w, kursW: ki.kurs, r, a, fx };
      return { eur: p.kaufkurs, datum: p.kaufdatum, quelle: 'Kaufkurs (Wechselkurs ' + w + ' fehlt)', fehltFx: w, r, a };
    }
  }
  if (p.kursManuell > 0) return { eur: p.kursManuell, datum: p.kursDatum || null, quelle: 'von dir eingetragen' };
  return { eur: p.kaufkurs, datum: p.kaufdatum, quelle: 'Kaufkurs (kein aktueller Kurs)' };
}
function bewertePos(p) {
  const k = kursJetzt(p), st = +p.stueck || 0, wert = st * (k.eur || 0), einsatz = st * (+p.kaufkurs || 0);
  const out = { p, k, wert, einsatz, gv: wert - einsatz, gvP: einsatz > 0 ? wert / einsatz - 1 : null };
  // Status nur mit Analyse: Trend-Ausstieg, Teilgewinn, Nachzieh-Stopp ab Kaufdatum (höchster Schlusskurs seit Kauf − 3 ATR)
  if (k.r && k.r.erg) {
    const t = k.r.erg.technik, kurs = t.werte.kurs, tk = k.r.tk, atr = t.werte.atr14;
    const seit = tk.filter(z => z[0] >= p.kaufdatum).map(z => z[4]);
    if (k.datum && k.datum >= p.kaufdatum) seit.push(kurs);   // aktueller Kurs (aus der Analyse oder von dir eingetragen) zählt mit
    const hoch = seit.length ? Math.max(...seit) : null;
    out.status = {
      kurs, w: k.w,
      trend: t.ausstieg.trend_ausstieg != null && kurs < t.ausstieg.trend_ausstieg, trendMarke: t.ausstieg.trend_ausstieg,
      teil: t.ausstieg.teilgewinn_ab != null && kurs > t.ausstieg.teilgewinn_ab, teilMarke: t.ausstieg.teilgewinn_ab,
      stopp: hoch != null && atr ? hoch - 3 * atr : null, hoch, kurzeReihe: tk.length && p.kaufdatum < tk[0][0],
    };
    out.status.stoppAus = out.status.stopp != null && kurs < out.status.stopp;
  }
  return out;
}
function depotListe() {
  const L = S().depot.map(bewertePos), summe = L.reduce((s, x) => s + x.wert, 0);
  L.forEach(x => { x.gewicht = summe > 0 ? x.wert / summe : 0; });
  const teile = { kern: 0, einzel: 0, spek: 0 };
  for (const x of L) teile[x.p.art in teile ? x.p.art : 'einzel'] += x.wert;
  return { L, summe, einsatz: L.reduce((s, x) => s + x.einsatz, 0), teile };
}
function marktGradAktuell() {   // Markt-Ampel aus der jüngsten Analyse mit markt_T
  let best = null;
  for (const a of S().aktien) { const r = I.ergebnis(a); if (r.erg && r.d.markt_T != null && (!best || a.analyse_datum > best.datum)) best = { grad: AK.clip((r.d.markt_T - 20) / 60, 0, 1), T: r.d.markt_T, datum: a.analyse_datum, von: a.ticker }; }
  return best;
}
function wertAm(p, e) {   // Wert einer Position vor dem Datum e (exklusiv), in Euro – für den 12-Monats-Verlauf
  if (!(p.kaufdatum < e)) return 0;
  const st = +p.stueck || 0, a = aktieVon(p.aktie);
  if (a) {
    const r = I.ergebnis(a);
    if (r.erg) {
      const fx = fxOf(r.d.waehrung || 'EUR');
      if (fx) {
        if (a.kursNeu && a.kursNeu.datum < e) return st * a.kursNeu.kurs * fx;
        let c = null;
        for (const z of r.tk) { if (z[0] < e) c = z[4]; else break; }
        if (c != null && (!r.tk.length || e > r.tk[0][0])) return st * c * fx;
      }
    }
  }
  if (p.kursManuell > 0 && p.kursDatum && p.kursDatum < e) return st * p.kursManuell;
  return st * (+p.kaufkurs || 0);
}

/* ---------- Ring: Ist-Aufteilung außen, Ziel innen ---------- */
function ring(teile, summe) {
  const R = 70, r2 = 48, C = 2 * Math.PI;
  const bogen = (rad, w, a0, a1, col) => {
    if (a1 - a0 <= 0.0001) return '';
    const p = (a) => (90 + rad * Math.cos(a - Math.PI / 2)).toFixed(2) + ' ' + (90 + rad * Math.sin(a - Math.PI / 2)).toFixed(2);
    if (a1 - a0 >= C - 1e-6) return `<circle cx="90" cy="90" r="${rad}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
    return `<path d="M ${p(a0)} A ${rad} ${rad} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  };
  let s = '', a = 0;
  if (summe > 0) for (const k of ['kern', 'einzel', 'spek']) { const d = teile[k] / summe * C; s += bogen(R, 20, a, a + d, ARTF[k]); a += d; }
  else s += `<circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--line)" stroke-width="20"/>`;
  s += bogen(r2, 10, 0, 0.75 * C, ARTF.kern) + bogen(r2, 10, 0.75 * C, C, ARTF.einzel);
  return `<svg viewBox="0 0 180 180" class="dring donut" role="img" aria-label="Aufteilung des Depots, außen Ist, innen Ziel 75 zu 25">${s}<text x="90" y="86" text-anchor="middle" style="font-size:12px">außen Ist</text><text x="90" y="102" text-anchor="middle" style="font-size:12px">innen Ziel</text></svg>`;
}

function vDepot() {
  const A = api(), D = depotListe(), mg = marktGradAktuell();
  const fehlFx = [...new Set(D.L.filter(x => x.k.fehltFx).map(x => x.k.fehltFx))];
  const wae = [...new Set(S().depot.map(p => { const a = aktieVon(p.aktie); const r = a && I.ergebnis(a); return r && r.d ? r.d.waehrung : null; }).filter(w => w && w !== 'EUR'))];
  const pr = x => (D.summe > 0 ? x / D.summe : 0);
  const kern = pr(D.teile.kern), sat = pr(D.teile.einzel + D.teile.spek), spek = pr(D.teile.spek);
  const warn = [];
  if (D.summe > 0 && Math.abs(kern - 0.75) > 0.05) warn.push('ETF-Kern ' + pz(kern) + ' statt 75 % – ' + (kern < 0.75 ? 'Kern aufstocken oder bei Einzelaktien zurückhalten.' : 'Einzelaktien-Anteil ist kleiner als geplant.'));
  if (spek > 0.10) warn.push('Spekulation ' + pz(spek, 1) + ' – mehr als die erlaubten 10 % des Depots.');
  const ziel = mg ? 0.25 * mg.grad : null;
  if (mg && D.summe > 0 && sat > ziel + 0.02) warn.push('Laut Markt-Ampel sollten nur ' + pz(ziel, 1) + ' des Depots in Einzelaktien stecken (25 % × ' + pz(mg.grad) + '), gerade sind es ' + pz(sat, 1) + '.');
  const zeile = x => {
    const p = x.p, s = x.status, a = aktieVon(p.aktie);
    return `<button class="arow dp" data-akt="posedit" data-id="${E(p.id)}">
<span class="ar1"><span class="zt" style="color:${ARTF[p.art] || ARTF.einzel}">${E(ART[p.art] || 'Einzelaktie')}</span>${a ? badge(I.ergebnis(a).erg ? I.ergebnis(a).erg.urteil : '–') : ''}
${s ? (s.trend ? '<span class="zt kalt">Trend-Ausstieg ausgelöst</span>' : '') + (s.teil ? '<span class="zt zp">Teilgewinn erreicht</span>' : '') + (s.stoppAus ? '<span class="zt kalt">Nachzieh-Stopp unterschritten</span>' : '') : ''}</span>
<span class="an"><b>${E(p.wp)}</b><small>${zahl(+p.stueck, (+p.stueck) % 1 ? 4 : 0)} Stück · gekauft ${E(A.fDE(p.kaufdatum))} zu ${E(euro(+p.kaufkurs))}${p.sp ? ' · Sparplan' : ''}</small></span>
<span class="ak"><b>${E(euro(x.wert))}</b><small class="${x.gv >= 0 ? 'gd' : 'kalt'}">${x.gv >= 0 ? '+' : '−'}${E(euro(Math.abs(x.gv)))}${x.gvP != null ? ' (' + (x.gv >= 0 ? '+' : '−') + pz(Math.abs(x.gvP), 1) + ')' : ''}</small></span>
<span class="amb dps"><span>Gewicht <b>${pz(x.gewicht, 1)}</b></span><span>Kurs <b>${E(euro(x.k.eur))}</b>${x.k.datum ? ' · ' + E(A.fDE(x.k.datum)) : ''}</span>${s && s.stopp != null ? `<span>Nachzieh-Stopp <b>${E(preis(s.stopp, s.w))}</b>${s.kurzeReihe ? ' (ab ' + E(A.fDE(x.k.r.tk[0][0])) + ')' : ''}</span>` : ''}${s ? `<span>Trend-Ausstieg <b>${E(preis(s.trendMarke, s.w))}</b></span>` : ''}</span>
<small class="read dpq">Kurs: ${E(x.k.quelle)}</small></button>`;
  };
  return `<div class="narrow" style="max-width:980px"><section class="hero"><div class="lab">Depotwert</div><div class="big${D.summe >= 100000 ? ' lg' : ''}" data-n="${Math.round(D.summe * 100)}">${E(euro(D.summe))}</div>
${D.L.length ? `<div class="read">Eingesetzt ${E(euro(D.einsatz))} · <span class="${D.summe - D.einsatz >= 0 ? 'gd' : 'kalt'}">${D.summe - D.einsatz >= 0 ? '+' : '−'}${E(euro(Math.abs(D.summe - D.einsatz)))}${D.einsatz > 0 ? ' (' + pz(Math.abs(D.summe / D.einsatz - 1), 1) + ')' : ''}</span></div>` : ''}</section>
${fehlFx.length ? `<div class="warnb">Für ${E(fehlFx.join(', '))} fehlt der Wechselkurs – diese Positionen stehen mit dem Kaufkurs drin. Trag ihn unten ein.</div>` : ''}
<div class="dgrid"><div class="card dsplit">${ring(D.teile, D.summe)}<div class="rows" style="gap:8px">${['kern', 'einzel', 'spek'].map(k => `<div><span class="nm"><span class="dot" style="--c:${ARTF[k]}"></span>${ART[k]}</span><b>${pz(pr(D.teile[k]), 1)}</b> <span class="read">${E(euro(D.teile[k]))} · Ziel ${k === 'kern' ? '75 %' : k === 'einzel' ? '25 % (mit Spekulation)' : 'höchstens 10 %'}</span></div>`).join('')}</div></div>
<div class="card"><div class="chead"><b>Markt-Ampel</b><span class="read">${mg ? 'Leitindex T ' + sc(mg.T) + ' · aus ' + E(mg.von) + ' vom ' + E(A.fDE(mg.datum)) : 'keine Analyse mit markt_T'}</span></div>
${mg ? `<span class="bar" style="--c:${ARTF.einzel}"><i style="width:${(mg.grad * 100).toFixed(1)}%"></i></span><p class="read" style="margin:6px 0 0">Investitionsgrad ${pz(mg.grad)} der Einzelaktien-Quote: von 25 % Satelliten jetzt ${pz(ziel, 1)} des Depots investiert halten, Rest als Tagesgeld. Der ETF-Kern läuft unabhängig weiter.</p>` : '<p class="read">Füge eine Analyse mit markt_T ein, dann zeigt die App hier die Markt-Ampel.</p>'}</div></div>
${warn.length ? `<ul class="hinw" style="margin-top:12px">${warn.map(x => `<li class="wn">${E(x)}</li>`).join('')}</ul>` : ''}
<h2>Positionen <button class="btn sm acc" data-akt="posneu">Position hinzufügen</button></h2>
<div class="alist">${D.L.map(zeile).join('') || '<div class="empty">Noch keine Positionen. Trag deine Käufe ein – Kaufkurs in Euro, so wie in deiner Broker-App.</div>'}</div>
${wae.length || fehlFx.length ? `<h2>Wechselkurse</h2><div class="grid2">${[...new Set(wae.concat(fehlFx))].map(w => `<label class="f">1 ${E(w)} = … €<input class="in" inputmode="decimal" data-fx="${E(w)}" value="${fxOf(w) ? String(fxOf(w)).replace('.', ',') : ''}" placeholder="z. B. 0,92"></label>`).join('')}</div><p class="read">Gilt für alle Positionen in dieser Währung. Stand: ${[...new Set(wae.concat(fehlFx))].map(w => { const f = (S().aprefs.fx || {})[w]; return E(w) + ' ' + (f ? E(A.fDE(f.datum)) : '–'); }).join(' · ')}</p>` : ''}
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function afterDepot() {
  document.querySelectorAll('[data-fx]').forEach(inp => {
    inp.onchange = () => { const v = zahlIn(inp.value); if (!(v > 0 && v < 1e4)) { api().bad(inp); return; } setFx(inp.dataset.fx, v); api().commit(); api().toast('Wechselkurs gespeichert'); };
  });
}

/* ---------- Position anlegen/bearbeiten ---------- */
function posSheet(id, vor) {
  const A = api(), p = id ? S().depot.find(x => x.id === id) : null, f = Object.assign({ art: 'einzel', aktie: '', wp: '', kaufdatum: A.today(), stueck: '', kaufkurs: '' }, vor || {}, p || {});
  const akt = S().aktien.slice().sort((a, b) => a.name.localeCompare(b.name));
  const vorschlagArt = aid => { const a = aktieVon(aid), r = a && I.ergebnis(a); return !r || !r.erg ? 'einzel' : r.erg.etf ? 'kern' : (r.erg.urteil === 'AUSGESCHLOSSEN' || r.d.sektor === 'fruehphase') ? 'spek' : 'einzel'; };
  A.openSheet(p ? 'Position bearbeiten' : 'Position hinzufügen', `<div class="stack">
<label class="f">Wertpapier<select id="ppA" class="in"><option value="">Anderes Wertpapier (z. B. ETF ohne Analyse)</option>${akt.map(a => `<option value="${E(a.id)}"${a.id === f.aktie ? ' selected' : ''}>${E(a.ticker)} – ${E(a.name)}</option>`).join('')}</select></label>
<label class="f" id="ppNw">Name<input id="ppN" class="in" maxlength="80" value="${E(f.aktie ? '' : f.wp)}" placeholder="z. B. MSCI World ETF"></label>
<div class="seg" id="ppArt">${Object.keys(ART).map(k => `<button type="button" data-v="${k}" aria-pressed="${f.art === k}">${ART[k]}</button>`).join('')}</div>
<div class="grid2"><label class="f">Kaufdatum<input id="ppD" class="in" type="date" value="${E(f.kaufdatum)}" max="${A.today()}"></label><label class="f">Stückzahl<input id="ppS" class="in" inputmode="decimal" value="${f.stueck === '' ? '' : String(f.stueck).replace('.', ',')}" placeholder="z. B. 10 oder 1,2345"></label></div>
<label class="f">Kaufkurs je Stück (€)<input id="ppK" class="in" inputmode="decimal" value="${f.kaufkurs === '' ? '' : String(f.kaufkurs).replace('.', ',')}" placeholder="aus deiner Broker-App"></label>
<label class="f" id="ppMw">Aktueller Kurs je Stück (€, optional)<input id="ppM" class="in" inputmode="decimal" value="${f.kursManuell ? String(f.kursManuell).replace('.', ',') : ''}" placeholder="sonst gilt der Kaufkurs"></label>
<div class="btns"><button class="btn acc grow" id="ppOk">Speichern</button>${p ? '<button class="btn danger" id="ppX">Löschen</button>' : ''}</div></div>`, root => {
    const q = s => root.querySelector(s);
    const zeig = () => { const v = q('#ppA').value; q('#ppNw').hidden = !!v; q('#ppMw').hidden = !!v; };
    zeig();
    q('#ppA').onchange = () => { zeig(); const a = q('#ppA').value; if (a && !p) { const art = vorschlagArt(a); q('#ppArt').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === art)); } };
    q('#ppArt').querySelectorAll('button').forEach(b => { b.onclick = () => q('#ppArt').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    q('#ppOk').onclick = () => {
      const aid = q('#ppA').value, a = aktieVon(aid), name = a ? a.name : (q('#ppN').value || '').trim().slice(0, 80);
      if (!name) return A.bad(q('#ppN'));
      const d = q('#ppD').value; if (!I.istDatum(d) || d > A.today()) return A.bad(q('#ppD'));
      const st = zahlIn(q('#ppS').value); if (!(st > 0 && st < 1e9)) return A.bad(q('#ppS'));
      const kk = zahlIn(q('#ppK').value); if (!(kk > 0 && kk < 1e9)) return A.bad(q('#ppK'));
      const mm = a ? NaN : zahlIn(q('#ppM').value);
      if (!a && q('#ppM').value.trim() && !(mm > 0 && mm < 1e9)) return A.bad(q('#ppM'));
      const art = (q('#ppArt').querySelector('[aria-pressed="true"]') || {}).dataset.v || 'einzel';
      const v = { wp: name, aktie: a ? a.id : null, art, kaufdatum: d, stueck: st, kaufkurs: kk };
      if (!a && mm > 0) { v.kursManuell = mm; v.kursDatum = A.today(); } else { v.kursManuell = null; v.kursDatum = null; }
      if (p) Object.assign(p, v); else S().depot.push(Object.assign({ id: 'p-' + A.uid() }, v));
      A.closeSheet(); A.commit(); A.toast('Position gespeichert');
    };
    if (p) q('#ppX').onclick = () => A.confirmBox('Position löschen?', '„' + p.wp + '“ (' + zahl(+p.stueck, (+p.stueck) % 1 ? 4 : 0) + ' Stück) wird aus dem Depot entfernt. Buchungen im Budget bleiben.', 'Löschen', () => { S().depot = S().depot.filter(x => x !== p); A.commit(); A.toast('Position gelöscht'); });
  });
}

/* ================= Sparpläne ================= */
function vSparplaene() {
  const A = api(), r0 = A.range('m', 0), L = S().sparplaene;
  const zeile = p => {
    const rate = A.spRate(p, r0), dep = Math.max(0, A.spDep(p, r0)), q = rate ? dep / rate : 0, a = aktieVon(p.aktie);
    return `<div class="card spc"><div class="chead"><b>${E(p.wp)}</b><span class="read">${p.on === false ? 'pausiert' : 'am ' + (+p.tag || 1) + '. jeden Monats'}</span></div>
<p class="read" style="margin:2px 0 8px">${p.modus === 'pct' ? String(p.wert).replace('.', ',') + ' % vom Einkommen = ' + E(A.eur(rate)) : E(A.eur(+p.wert || 0))} pro Monat · ${E(ART[p.art] || 'ETF-Kern')}${a ? ' · verknüpft mit ' + E(a.ticker) : ''}</p>
<span class="bar" style="--c:var(--aktien)"><i style="width:${Math.min(100, q * 100).toFixed(1)}%"></i></span>
<p class="read" style="margin:6px 0 8px">${rate ? (q >= 1 ? 'Für diesen Monat eingezahlt (' + E(A.eur(dep)) + ').' : 'Diesen Monat: ' + E(A.eur(dep)) + ' von ' + E(A.eur(rate)) + ' eingezahlt – der Rest ist im Budget reserviert.') : 'Keine Rate in diesem Monat.'}</p>
<div class="btns">${rate && q < 1 ? `<button class="btn sm acc" data-akt="spdep" data-id="${E(p.id)}">Einzahlen</button>` : ''}<button class="btn sm ghost" data-akt="spedit" data-id="${E(p.id)}">Bearbeiten</button></div></div>`;
  };
  return `<div class="narrow"><section class="hero"><div class="lab">Sparpläne</div><p class="lead">Jede Rate ist eine Rücklage im Budget.</p></section>
<p class="read">Die Rate wird jeden Monat von „Noch verfügbar“ abgezogen, wie bei Sparzielen. Beim Einzahlen kannst du den Kauf gleich im Depot verbuchen.</p>
<div class="btns" style="margin:10px 0 4px"><button class="btn acc" data-akt="spneu">Neuer Sparplan</button></div>
<div class="ggrid" style="margin-top:12px">${L.map(zeile).join('') || '<div class="empty">Noch kein Sparplan, z. B. für deinen ETF-Kern.</div>'}</div>
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function spSheet(id) {
  const A = api(), p = id ? S().sparplaene.find(x => x.id === id) : null;
  const f = Object.assign({ wp: '', aktie: null, modus: 'fix', wert: 0, tag: 1, art: 'kern', on: true }, p || {});
  const akt = S().aktien.slice().sort((a, b) => a.name.localeCompare(b.name));
  A.openSheet(p ? 'Sparplan bearbeiten' : 'Neuer Sparplan', `<div class="stack">
<label class="f">Wertpapier<select id="spA" class="in"><option value="">Anderes Wertpapier</option>${akt.map(a => `<option value="${E(a.id)}"${a.id === f.aktie ? ' selected' : ''}>${E(a.ticker)} – ${E(a.name)}</option>`).join('')}</select></label>
<label class="f" id="spNw">Name<input id="spN" class="in" maxlength="80" value="${E(f.aktie ? '' : f.wp)}" placeholder="z. B. MSCI World ETF"></label>
<div class="seg" id="spM"><button type="button" data-v="fix" aria-pressed="${f.modus !== 'pct'}">Betrag (€)</button><button type="button" data-v="pct" aria-pressed="${f.modus === 'pct'}">% vom Einkommen</button></div>
<div class="grid2"><label class="f">Rate<input id="spW" class="in" inputmode="decimal" value="${f.wert ? (f.modus === 'pct' ? String(f.wert).replace('.', ',') : (f.wert / 100).toFixed(2).replace('.', ',')) : ''}" placeholder="z. B. 100"></label><label class="f">Ausführungstag<input id="spT" class="in" type="number" min="1" max="28" value="${+f.tag || 1}"></label></div>
<div class="seg" id="spArt">${Object.keys(ART).map(k => `<button type="button" data-v="${k}" aria-pressed="${f.art === k}">${ART[k]}</button>`).join('')}</div>
<label class="ck"><input id="spOn" type="checkbox"${f.on !== false ? ' checked' : ''}> Aktiv</label>
<p class="read" id="spH" style="margin:0"></p>
<div class="btns"><button class="btn acc grow" id="spOk">Speichern</button>${p ? '<button class="btn danger" id="spX">Löschen</button>' : ''}</div></div>`, root => {
    const q = s => root.querySelector(s);
    let modus = f.modus === 'pct' ? 'pct' : 'fix';
    const zeig = () => { q('#spNw').hidden = !!q('#spA').value; const w = zahlIn(q('#spW').value), base = A.incBase(A.range('m', 0)); q('#spH').textContent = modus === 'pct' ? (w > 0 ? '= ' + A.eur(Math.round(base * w / 100)) + ' pro Monat bei deinem Einkommen von ' + A.eur(base) + '.' : 'Anteil deines Einkommens, wie bei %-Budgets.') : 'Fester Betrag pro Monat.'; };
    zeig();
    q('#spA').onchange = zeig; q('#spW').oninput = zeig;
    q('#spM').querySelectorAll('button').forEach(b => { b.onclick = () => { modus = b.dataset.v; q('#spM').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); zeig(); }; });
    q('#spArt').querySelectorAll('button').forEach(b => { b.onclick = () => q('#spArt').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    q('#spOk').onclick = () => {
      const a = aktieVon(q('#spA').value), name = a ? a.name : (q('#spN').value || '').trim().slice(0, 80);
      if (!name) return A.bad(q('#spN'));
      const w = zahlIn(q('#spW').value);
      if (!(w > 0) || (modus === 'pct' && w > 100) || (modus === 'fix' && w > 1e7)) return A.bad(q('#spW'));
      const tag = Math.round(+q('#spT').value); if (!(tag >= 1 && tag <= 28)) return A.bad(q('#spT'));
      const v = { wp: name, aktie: a ? a.id : null, modus, wert: modus === 'pct' ? Math.round(w * 10) / 10 : Math.round(w * 100), tag,
        art: (q('#spArt').querySelector('[aria-pressed="true"]') || {}).dataset.v || 'kern', on: q('#spOn').checked };
      if (p) Object.assign(p, v); else S().sparplaene.push(Object.assign({ id: A.uid(), start: A.today().slice(0, 8) + '01' }, v));
      A.closeSheet(); A.commit(); A.toast('Sparplan gespeichert – die Rate ist jetzt im Budget reserviert');
    };
    if (p) q('#spX').onclick = () => A.confirmBox('Sparplan löschen?', 'Die Rücklage im Budget fällt weg. Bisherige Einzahlungen und Depot-Positionen bleiben.', 'Löschen', () => { S().sparplaene = S().sparplaene.filter(x => x !== p); A.commit(); A.toast('Sparplan gelöscht'); });
  });
}
function letzterKurs(p) {   // Vorschlag für den Kaufkurs in Euro
  const a = aktieVon(p.aktie);
  if (a) { const r = I.ergebnis(a); if (r.erg) { const fx = fxOf(r.d.waehrung || 'EUR'); if (fx) return { eur: I.kursInfo(a, r).kurs * fx, von: 'letzter Kurs aus der Analyse' }; } }
  const pos = S().depot.filter(x => x.wp === p.wp || (p.aktie && x.aktie === p.aktie)).sort((x, y) => (x.kursDatum || x.kaufdatum).localeCompare(y.kursDatum || y.kaufdatum)).pop();
  if (pos) return { eur: pos.kursManuell > 0 ? pos.kursManuell : pos.kaufkurs, von: 'letzter Kurs aus dem Depot' };
  return null;
}
function spDepSheet(id) {
  const A = api(), p = S().sparplaene.find(x => x.id === id);
  if (!p) return;
  const r0 = A.range('m', 0), offen = Math.max(0, A.spRate(p, r0) - Math.max(0, A.spDep(p, r0))), lk = letzterKurs(p);
  A.openSheet('Sparplan einzahlen', `<div class="stack"><div><b style="font-size:18px">${E(p.wp)}</b><div class="read">Rate ${E(A.eur(A.spRate(p, r0)))} · noch offen ${E(A.eur(offen))}</div></div>
<div class="grid2"><label class="f">Betrag (€)<input id="sdA" class="in" inputmode="decimal" value="${offen ? (offen / 100).toFixed(2).replace('.', ',') : ''}"></label><label class="f">Datum<input id="sdD" class="in" type="date" value="${A.today()}" max="${A.today()}"></label></div>
<label class="f">Vom Konto<select id="sdK" class="in">${S().accs.map(a => `<option value="${E(a.id)}">${E(a.name)}</option>`).join('')}</select></label>
<label class="ck"><input id="sdB" type="checkbox" checked> Kauf im Depot verbuchen</label>
<div class="grid2" id="sdBw"><label class="f">Kurs je Stück (€)<input id="sdP" class="in" inputmode="decimal" value="${lk ? lk.eur.toFixed(2).replace('.', ',') : ''}" placeholder="aus deiner Broker-App"></label><label class="f">Stückzahl<input id="sdS" class="in" inputmode="decimal"></label></div>
<p class="read" id="sdH" style="margin:0">${lk ? 'Kurs vorgeschlagen: ' + E(lk.von) + '. Bitte mit deiner Broker-App vergleichen.' : 'Trag den Kurs aus deiner Broker-App ein.'}</p>
<button class="btn acc" id="sdOk">Einzahlen</button></div>`, root => {
    const q = s => root.querySelector(s);
    let selbst = false;
    const st = () => { if (selbst) return; const b = zahlIn(q('#sdA').value), k = zahlIn(q('#sdP').value); q('#sdS').value = b > 0 && k > 0 ? (b / k).toFixed(4).replace('.', ',') : ''; };
    st();
    q('#sdA').oninput = st; q('#sdP').oninput = st; q('#sdS').oninput = () => { selbst = true; };
    q('#sdB').onchange = () => { q('#sdBw').hidden = !q('#sdB').checked; };
    q('#sdOk').onclick = () => {
      const b = zahlIn(q('#sdA').value); if (!(b > 0 && b < 1e7)) return A.bad(q('#sdA'));
      const d = q('#sdD').value; if (!I.istDatum(d) || d > A.today()) return A.bad(q('#sdD'));
      let pos = null;
      if (q('#sdB').checked) {
        const k = zahlIn(q('#sdP').value), n = zahlIn(q('#sdS').value);
        if (!(k > 0 && k < 1e9)) return A.bad(q('#sdP'));
        if (!(n > 0 && n < 1e9)) return A.bad(q('#sdS'));
        pos = { id: 'p-' + A.uid(), wp: p.wp, aktie: p.aktie || null, art: p.art || 'kern', kaufdatum: d, stueck: Math.round(n * 1e6) / 1e6, kaufkurs: k, sp: p.id };
      }
      S().tx.push({ id: A.uid(), t: 'save', a: Math.round(b * 100), d, c: null, g: 'sp-' + p.id, acc: q('#sdK').value, n: 'Sparplan ' + p.wp, ts: Date.now() });
      if (pos) S().depot.push(pos);
      A.closeSheet(); A.commit(); A.toast('Eingezahlt' + (pos ? ' und im Depot verbucht' : ''));
    };
  });
}

/* ================= Logbuch ================= */
function indexBeob() {   // alle bekannten Indexstände (aus Analysen und von Hand), nach Datum
  const L = [];
  for (const x of S().analysen) if (x.index && x.index.stand > 0 && x.index.datum) L.push({ datum: x.index.datum, stand: x.index.stand, von: x.ticker });
  const m = (S().aprefs.index || {});
  if (m.stand > 0 && m.datum) L.push({ datum: m.datum, stand: m.stand, von: 'von dir' });
  return L.sort((a, b) => a.datum.localeCompare(b.datum));
}
const plusMonate = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10); };
function vergleich(x, monate) {
  const A = api(), ziel = plusMonate(x.datum, monate), heute = A.today();
  if (ziel > heute) return { offen: true, ab: ziel };
  const a = aktieVon(x.aktie), r = a && I.ergebnis(a);
  let kurs = null;
  if (r && r.erg && (r.d.waehrung || null) === (x.waehrung || null)) {
    const z = r.tk.find(t => t[0] >= ziel);
    kurs = z ? z[4] : I.kursInfo(a, r).kurs;
  }
  const ix = indexBeob(), i0 = x.index && x.index.stand > 0 ? x.index.stand : null, i1 = ix.find(b => b.datum >= ziel) || null;
  const rA = kurs != null && x.kurs > 0 ? kurs / x.kurs - 1 : null, rI = i0 && i1 ? i1.stand / i0 - 1 : null;
  return { offen: false, rA, rI, diff: rA != null && rI != null ? rA - rI : null, fehlt: !i0 ? 'Indexstand zur Analyse fehlt' : !i1 ? 'aktueller Indexstand fehlt' : kurs == null ? 'kein aktueller Kurs' : '' };
}
function verlauf(L) {   // Liniendiagramm F, K, C, T über die Analysen
  if (L.length < 2) return '';
  const W = 320, H = 130, l = 26, rr = 8, t = 10, b = 108, X = i => l + (W - l - rr) * i / (L.length - 1), Y = v => b - (b - t) * v / 100;
  let s = '';
  for (const v of [0, 50, 100]) s += `<line x1="${l}" x2="${W - rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 4}" y="${Y(v) + 4}" text-anchor="end" class="ax">${v}</text>`;
  for (const [k, c] of [['F', '#0b7f81'], ['K', '#b97f00'], ['C', '#3b5bdb'], ['T', '#6c4ab6']]) {
    const pts = L.map((x, i) => (x[k] == null ? null : X(i).toFixed(1) + ',' + Y(x[k]).toFixed(1))).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2" pathLength="1" class="draw"/>`;
    L.forEach((x, i) => { if (x[k] != null) s += `<circle cx="${X(i)}" cy="${Y(x[k])}" r="2.6" fill="${c}"/>`; });
  }
  s += `<text x="${l}" y="${H - 4}" class="ax">${E(api().fDE(L[0].datum))}</text><text x="${W - rr}" y="${H - 4}" text-anchor="end" class="ax">${E(api().fDE(L[L.length - 1].datum))}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="lbv" role="img" aria-label="Verlauf von F, K, C und T">${s}</svg><div class="leg"><span><i style="--c:#0b7f81"></i>F</span><span><i style="--c:#b97f00"></i>K</span><span><i style="--c:#3b5bdb"></i>C</span><span><i style="--c:#6c4ab6"></i>T</span></div>`;
}
function vLogbuch() {
  const A = api(), all = S().analysen.slice().sort((a, b) => (a.datum + (a.ts || 0)).localeCompare(b.datum + (b.ts || 0)));
  const gruppen = new Map();
  for (const x of all) { if (!gruppen.has(x.aktie)) gruppen.set(x.aktie, []); gruppen.get(x.aktie).push(x); }
  const ix = indexBeob(), letzt = ix[ix.length - 1], m = S().aprefs.index || {};
  const vg = (x, n) => { const v = vergleich(x, n); if (v.offen) return `<span class="read">${n} M.: ab ${E(A.fDE(v.ab))}</span>`; if (v.fehlt && v.diff == null) return `<span class="read">${n} M.: ${E(v.fehlt)}</span>`; return `<span>${n} M.: Aktie ${v.rA == null ? '–' : (v.rA >= 0 ? '+' : '−') + pz(Math.abs(v.rA), 1)} · MSCI World ${v.rI == null ? '–' : (v.rI >= 0 ? '+' : '−') + pz(Math.abs(v.rI), 1)}${v.diff != null ? ` · <b class="${v.diff >= 0 ? 'gd' : 'kalt'}">${v.diff >= 0 ? '+' : '−'}${pz(Math.abs(v.diff), 1)}-Pkt.</b>` : ''}</span>`; };
  const block = ([aid, L]) => {
    const a = aktieVon(aid), x0 = L[L.length - 1];
    return `<div class="card lbk"><div class="chead"><b>${E(x0.name)} <span class="read">${E(x0.ticker)}</span></b>${a ? `<button class="btn sm ghost" data-akt="open" data-id="${E(aid)}">Ansehen</button>` : '<span class="read">nicht mehr in der Watchlist</span>'}</div>
${verlauf(L)}
<div class="lbt">${L.slice().reverse().map(x => `<button class="lbr" data-akt="lbedit" data-id="${E(x.id)}"><span><b>${E(A.fDE(x.datum))}</b> <span class="read">${x.quelle === 'kurs' ? 'Kurs aktualisiert' : 'Analyse'} · ${E(x.version || '')}</span></span>
<span>${badge(x.urteil)}</span><span class="read">F ${sc(x.F)} · K ${sc(x.K)} · C ${sc(x.C)} · T ${sc(x.T)} · Kurs ${E(preis(x.kurs, x.waehrung))}${x.index && x.index.stand ? ' · Index ' + E(zahl(x.index.stand)) : ''}</span>
<span class="read lbc">${vg(x, 12)} ${vg(x, 36)}</span></button>`).join('')}</div></div>`;
  };
  return `<div class="narrow" style="max-width:980px"><section class="hero"><div class="lab">Logbuch (Abschnitt 12)</div><p class="lead">${all.length} ${all.length === 1 ? 'Eintrag' : 'Einträge'}</p></section>
<p class="read">Jede Analyse und jede Kursaktualisierung wird automatisch gespeichert: Datum, Version, F, K, C, T, Urteil und Kurs. Nach 12 und 36 Monaten vergleicht die App mit dem MSCI World.</p>
<div class="card"><div class="chead"><b>MSCI World heute</b><span class="read">${letzt ? 'zuletzt bekannt: ' + E(zahl(letzt.stand)) + ' am ' + E(A.fDE(letzt.datum)) + ' (' + E(letzt.von) + ')' : 'noch kein Stand bekannt'}</span></div>
<div class="ncf"><input id="ixS" class="in" inputmode="decimal" placeholder="Indexstand, z. B. 4210,5" value="${m.stand ? String(m.stand).replace('.', ',') : ''}"><input id="ixD" class="in" type="date" value="${E(m.datum || A.today())}" max="${A.today()}" style="max-width:11em"><button class="btn" data-akt="ixsave">Speichern</button></div>
<p class="read" style="margin:6px 0 0">Kommt automatisch aus dem JSON-Feld „index“. Hier kannst du ihn von Hand eintragen, z. B. für den Vergleich nach 12 Monaten.</p></div>
${[...gruppen].reverse().map(block).join('') || '<div class="empty" style="margin-top:14px">Noch keine Einträge. Sie entstehen automatisch beim Einfügen einer Analyse.</div>'}
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function lbSheet(id) {
  const A = api(), x = S().analysen.find(z => z.id === id);
  if (!x) return;
  A.openSheet('Logbuch-Eintrag', `<div class="stack"><div><b style="font-size:18px">${E(x.name)}</b><div class="read">${E(A.fDE(x.datum))} · ${E(x.urteil)} · Kurs ${E(preis(x.kurs, x.waehrung))}</div></div>
<label class="f">MSCI-World-Stand am Tag der Analyse<input id="lbI" class="in" inputmode="decimal" value="${x.index && x.index.stand ? String(x.index.stand).replace('.', ',') : ''}" placeholder="für den Vergleich nach 12 und 36 Monaten"></label>
<div class="btns"><button class="btn acc grow" id="lbOk">Speichern</button><button class="btn danger" id="lbX">Eintrag löschen</button></div></div>`, root => {
    root.querySelector('#lbOk').onclick = () => {
      const raw = root.querySelector('#lbI').value.trim(), v = zahlIn(raw);
      if (raw && !(v > 0 && v < 1e9)) return A.bad(root.querySelector('#lbI'));
      x.index = raw ? { name: (x.index && x.index.name) || 'MSCI World', stand: v, datum: x.datum } : null;
      A.closeSheet(); A.commit(); A.toast('Gespeichert');
    };
    root.querySelector('#lbX').onclick = () => A.confirmBox('Eintrag löschen?', 'Der Logbuch-Eintrag vom ' + A.fDE(x.datum) + ' wird entfernt. Das lässt sich nur über ein Backup zurückholen.', 'Löschen', () => { S().analysen = S().analysen.filter(z => z !== x); A.commit(); A.toast('Eintrag gelöscht'); });
  });
}

/* ================= Screening (Abschnitt 11, Stufe 1) ================= */
let scrText = '', scrErg = null;
const heat = v => (v == null ? '<td class="ht na">–</td>' : `<td class="ht" style="--h:${Math.round(v * 1.2)}">${Math.round(v)}</td>`);
function vScreening() {
  const R = scrErg;
  const tabelle = R && R.ok.length ? `<div class="scrw"><table class="scr"><thead><tr><th>#</th><th>Ticker</th><th>Score</th><th title="Qualität">Q</th><th title="Sicherheit">S</th><th title="Bewertung">B</th><th title="Momentum">M</th><th title="Kapitaldisziplin">K</th><th title="Wachstum">W</th><th>rDCF</th><th>Empfehlung F</th><th></th></tr></thead><tbody>
${R.ok.map((e, i) => `<tr><td>${i + 1}</td><td><b>${E(e.ticker)}</b><br><small class="read">${E(I.SEKTOREN[e.sektor] || e.sektor)}</small></td><td><b>${zahl(e.score, 1)}</b></td>${['Qualität', 'Sicherheit', 'Bewertung', 'Momentum', 'Kapitaldisziplin', 'Wachstum'].map(s => heat(e.saeulen[s])).join('')}
<td>${e.rdcf == null ? '–' : pz(e.rdcf)}</td><td>${E(e.empfehlung)}${e.flags.length ? `<br><small class="read">${E(e.flags.join(' · '))}</small>` : ''}</td><td><button class="btn sm ghost" data-akt="scrvoll" data-t="${E(e.ticker)}">Vollanalyse anfordern</button></td></tr>`).join('')}</tbody></table></div>` : '';
  return `<div class="narrow" style="max-width:1100px"><section class="hero"><div class="lab">Screening · Stufe 1</div><p class="lead">Viele Aktien schnell vorsortieren</p></section>
<p class="read">Eine Zeile pro Aktie im Format des Schnellbewerters: <code>TICKER|sektor|25 Felder</code> (Semikolon-getrennt, Werte wie auf stockanalysis.com angezeigt). Gleiche Säulen, Anker und Red Flags, nur mit TTM-Werten. Danach die besten ~20 voll analysieren (Stufe 2).</p>
<textarea id="scT" class="in ta" rows="6" spellcheck="false" placeholder="TSW|software|USD;42.2B;38B;45;2.1;73;35.5%;81%;21%;22.4%;2.45B;550M;620M;4.2B;n/a;n/a;1.1;32%;91.6;80.1;1.2%;18% (3Y);22% (3Y);9.1;7" aria-label="Screening-Zeilen"></textarea>
<div class="btns" style="margin-top:10px"><button class="btn acc grow" data-akt="scrgo">Bewerten</button></div>
${R ? `<h2>Ranking <small>${R.ok.length} bewertet${R.finanz.length ? ' · ' + R.finanz.length + ' Finanzwerte nicht bewertet' : ''}${R.fehler.length ? ' · ' + R.fehler.length + ' fehlerhafte Zeilen' : ''}</small></h2>${tabelle}
${R.finanz.length ? `<p class="read">Nicht bewertet (Bank/Versicherung): ${E(R.finanz.join(', '))}</p>` : ''}
${R.fehler.length ? `<ul class="hinw">${R.fehler.map(x => `<li class="bd">${E(x)}</li>`).join('')}</ul>` : ''}
<p class="read">Farbfelder: Säulen-Score 0–100 (rot = schwach, grün = stark). Die Zahl steht immer dabei.</p>` : ''}
<p class="disc">Regelbasiertes Analysewerkzeug, keine Anlageberatung.</p></div>`;
}
function afterScreening() { const t = document.getElementById('scT'); if (t) { t.value = scrText; t.oninput = () => { scrText = t.value; }; } }
function screenen() {
  const t = document.getElementById('scT'); scrText = t ? t.value : scrText;
  if (scrText.length > 1e6) { api().toast('Höchstens 1 MB Text'); return; }
  const zeilen = AK.screeningLade(scrText.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''));
  const R = { ok: [], finanz: [], fehler: [] };
  for (const d of zeilen.slice(0, 500)) {
    if (d.fehler) { R.fehler.push(d.fehler); continue; }
    if (!/^[A-Za-z0-9.\-:_^ ]{1,20}$/.test(d.ticker)) { R.fehler.push('Zeile ' + d.zeile + ': Ticker ungültig'); continue; }
    try { const e = AK.bewerte1(d); if (e) R.ok.push(e); else R.finanz.push(d.ticker); }
    catch (x) { R.fehler.push('Zeile ' + d.zeile + ' (' + d.ticker + '): ' + x.message); }
  }
  R.ok.sort((a, b) => b.score - a.score);
  scrErg = R;
  if (!zeilen.length) api().toast('Bitte zuerst Zeilen einfügen');
  api().render();
}

/* ================= Einbindung ================= */
Object.assign(BA._akt, {
  posneu: () => posSheet(null),
  posedit: b => posSheet(b.dataset.id),
  spneu: () => spSheet(null),
  spedit: b => spSheet(b.dataset.id),
  spdep: b => spDepSheet(b.dataset.id),
  lbedit: b => lbSheet(b.dataset.id),
  ixsave: () => {
    const A = api(), s = document.getElementById('ixS'), d = document.getElementById('ixD'), v = zahlIn(s.value);
    if (!(v > 0 && v < 1e9)) return A.bad(s);
    if (!I.istDatum(d.value) || d.value > A.today()) return A.bad(d);
    A.S.aprefs.index = { name: 'MSCI World', stand: v, datum: d.value }; A.S.aprefs.u = Date.now(); A.commit(); A.toast('Indexstand gespeichert');
  },
  scrgo: () => screenen(),
  scrvoll: b => I.kopiere(I.PROMPT(b.dataset.t), 'Prompt'),
});
Object.assign(BA.TABS, {
  depot: { title: 'Depot', hash: 'depot', view: vDepot, after: afterDepot },
  sparplaene: { title: 'Sparpläne', hash: 'sparplaene', view: vSparplaene },
  logbuch: { title: 'Logbuch', hash: 'logbuch', view: vLogbuch },
  screening: { title: 'Screening', hash: 'screening', view: vScreening, after: afterScreening },
});
BA.depotWert = () => Math.round(depotListe().summe * 100);
BA.depotWertAm = e => Math.round(S().depot.reduce((s, p) => s + wertAm(p, e), 0) * 100);
BA.depotSpekWert = () => depotListe().teile.spek;
BA.positionenVon = aid => S().depot.filter(p => p.aktie === aid).map(bewertePos);
})();
