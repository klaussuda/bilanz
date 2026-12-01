/* Pflichttest des Rechenkerns (aktien-kern.js) gegen die Python-Referenz v3.0.1.
   Nicht Teil der App: steht nicht im Service Worker und nicht im Menü.
   Toleranzen (Vorgabe): Scores ±0,05 · Preise und Marken ±0,01 % · Texte exakt.
   Die Sollwerte sind auf 4 Nachkommastellen gerundet, deshalb gilt bei Zahlen zusätzlich
   mindestens ±0,00006 (Rundung der Sollwerte). */
(function (root) {
'use strict';

const QUELLEN = {
  eingaben: 'aktien-referenz/aktien-referenz/fixtures/eingaben.json',
  erwartet: 'aktien-referenz/aktien-referenz/fixtures/erwartet_v3.0.1.json',
  screen: 'aktien-referenz/aktien-referenz/fixtures/screening_eingabe.txt',
  screenErw: 'aktien-referenz/aktien-referenz/fixtures/screening_erwartet.json',
};

function pruefeAlles(AK, txt) {
  const E = [];   // {gruppe, name, ok, ist, soll, pflicht}
  const add = (gruppe, name, ok, ist, soll, pflicht = true) => E.push({ gruppe, name, ok: !!ok, ist, soll, pflicht });
  const fmt = v => (typeof v === 'number' ? (Number.isNaN(v) ? 'NaN' : String(v)) : JSON.stringify(v));
  const isNaNv = v => typeof v === 'number' && Number.isNaN(v);
  const nahe = (ist, soll, tol) => {
    if (soll === null || soll === undefined) return ist === null || ist === undefined;
    if (isNaNv(soll)) return isNaNv(ist);
    return typeof ist === 'number' && Math.abs(ist - soll) <= tol;
  };
  const RUND = 6e-5;
  const tolScore = () => 0.05;
  const tolPreis = s => Math.max(1e-4 * Math.abs(s || 0), RUND);
  const tolWert = s => Math.max(1e-4 * Math.abs(s || 0), RUND);
  const zahl = (g, n, ist, soll, tol) => add(g, n, nahe(ist, soll, tol(soll)), fmt(ist), fmt(soll));
  const text = (g, n, ist, soll, pflicht = true) => add(g, n, JSON.stringify(ist) === JSON.stringify(soll), fmt(ist), fmt(soll), pflicht);
  const schluessel = (g, n, ist, soll) => text(g, n + ' (Schlüssel)', Object.keys(ist || {}), Object.keys(soll || {}));

  let eingaben, erwartet;
  try { eingaben = AK.parseJsonMitNaN(txt.eingaben); erwartet = AK.parseJsonMitNaN(txt.erwartet); }
  catch (e) { add('Dateien', 'Testdaten lesen', false, String(e.message || e), 'lesbar'); return E; }

  for (const id of Object.keys(erwartet)) {
    const soll = erwartet[id], g = id + ' – ' + (eingaben[id] && eingaben[id].name);
    let a;
    try { a = AK.analyse(eingaben[id]); }
    catch (e) { add(g, 'Analyse läuft', false, String(e.message || e), 'ohne Fehler'); continue; }
    const f = a.fundamental, t = a.technik;
    for (const k of ['F', 'K', 'C', 'T']) zahl(g, k, a[k], soll[k], tolScore);
    text(g, 'Urteil', a.urteil, soll.urteil);
    text(g, 'Handlung', a.handlung, soll.handlung);
    text(g, 'Ausschlüsse', a.ausschluesse, soll.ausschluesse);
    schluessel(g, 'K-Teile', a.k_teile, soll.k_teile);
    for (const k of Object.keys(soll.k_teile)) zahl(g, 'K-Teil ' + k, a.k_teile[k], soll.k_teile[k], tolScore);
    schluessel(g, 'Säulen', f.saeulen, soll.saeulen);
    for (const k of Object.keys(soll.saeulen)) zahl(g, 'Säule ' + k, f.saeulen[k], soll.saeulen[k], tolScore);
    schluessel(g, 'Kennzahlen', f.werte, soll.werte);
    for (const k of Object.keys(soll.werte)) zahl(g, 'Kennzahl ' + k, f.werte[k], soll.werte[k], tolWert);
    text(g, 'Empfehlung F', f.empfehlung, soll.empfehlung_F);
    text(g, 'Red Flags', f.flags, soll.flags);
    zahl(g, 'Reverse-DCF', f.reverse_dcf_wachstum, soll.reverse_dcf, tolWert);
    schluessel(g, 'Technik-Teile', t.teile, soll.technik_teile);
    for (const k of Object.keys(soll.technik_teile)) zahl(g, 'Technik ' + k, t.teile[k], soll.technik_teile[k], tolScore);
    text(g, 'Muster-Punkte', t.muster_punkte, soll.muster_punkte);
    text(g, 'Muster', t.muster, soll.muster);
    zahl(g, 'Investitionsgrad', t.exposure, soll.investitionsgrad, tolWert);
    text(g, 'Überdehnt', t.ueberdehnt, soll.ueberdehnt);
    for (const [nm, ist, sl] of [['Unterstützung', t.stuetzen, soll.stuetzen], ['Widerstand', t.widerstaende, soll.widerstaende]]) {
      text(g, nm + ' (Anzahl)', ist.length, sl.length);
      sl.forEach((z, i) => {
        zahl(g, nm + ' ' + (i + 1) + ' Preis', ist[i] && ist[i][0], z[0], tolPreis);
        text(g, nm + ' ' + (i + 1) + ' Name', ist[i] && ist[i][1], z[1]);
      });
    }
    text(g, 'Einstiege (Anzahl)', t.einstiege.length, soll.einstiege.length);
    soll.einstiege.forEach((e, i) => {
      const x = t.einstiege[i] || {};
      text(g, 'Einstieg ' + (i + 1) + ' Typ', x.typ, e.typ);
      for (const k of ['einstieg', 'stopp', 'ziel_technisch']) zahl(g, 'Einstieg ' + (i + 1) + ' ' + k, x[k], e[k], tolPreis);
      zahl(g, 'Einstieg ' + (i + 1) + ' CRV', x.crv, e.crv, tolWert);
    });
    for (const k of Object.keys(soll.ausstieg)) zahl(g, 'Ausstieg ' + k, t.ausstieg[k], soll.ausstieg[k], tolPreis);
    schluessel(g, 'Technik-Werte', t.werte, soll.technik_werte);
    for (const k of Object.keys(soll.technik_werte)) {
      const s = soll.technik_werte[k];
      if (typeof s === 'string' || s === null) text(g, 'Wert ' + k, t.werte[k], s);
      else zahl(g, 'Wert ' + k, t.werte[k], s, ['rsi14', 'rendite_12m', 'rendite_6m', 'rendite_benchmark_12m'].includes(k) ? tolWert : tolPreis);
    }
    if (soll.kursziele === null) text(g, 'Kursziele', a.kursziele, null);
    else {
      text(g, 'Kursziele vorhanden', a.kursziele !== null, true);
      if (a.kursziele) {
        for (const k of ['Bär', 'Basis', 'Bulle']) zahl(g, 'Kursziel ' + k, a.kursziele[k], soll.kursziele[k], tolPreis);
        zahl(g, 'Startwachstum', a.kursziele.g_start, soll.kursziele.g_start, tolWert);
      }
    }
    zahl(g, 'Markt-Ampel', a.markt_grad, soll.markt_grad, tolWert);
    text(g, 'Datenhinweise', t.datenhinweise, soll.datenhinweise);
    // Zusatz (keine Pflicht): Bericht und KI-Prompt Zeichen für Zeichen wie in Python
    const vgl = (n, ist, s) => {
      if (ist === s) { add(g, n, true, 'identisch', 'identisch', false); return; }
      const a1 = ist.split('\n'), b1 = s.split('\n');
      let i = 0; while (i < Math.max(a1.length, b1.length) && a1[i] === b1[i]) i++;
      add(g, n, false, 'Zeile ' + (i + 1) + ': ' + JSON.stringify(a1[i]), JSON.stringify(b1[i]), false);
    };
    try { vgl('Bericht (Text)', AK.bericht(a), soll.bericht_markdown); } catch (e) { add(g, 'Bericht (Text)', false, String(e.message), 'ohne Fehler', false); }
    try { vgl('KI-Prompt (Text)', AK.kiPrompt(a), soll.ki_prompt); } catch (e) { add(g, 'KI-Prompt (Text)', false, String(e.message), 'ohne Fehler', false); }
  }

  // Screening (Stufe 1)
  let sErw;
  try { sErw = AK.parseJsonMitNaN(txt.screenErw); } catch (e) { add('Screening', 'Sollwerte lesen', false, String(e.message), 'lesbar'); return E; }
  const zeilen = AK.screeningLade(txt.screen);
  text('Screening', 'Anzahl Zeilen', zeilen.length, sErw.length);
  sErw.forEach((soll, i) => {
    const d = zeilen[i], g = 'Screening – ' + (d && d.ticker);
    if (!d || d.fehler) { add(g, 'Zeile lesen', false, d && d.fehler, 'lesbar'); return; }
    let e;
    try { e = AK.bewerte1(d); } catch (x) { add(g, 'Bewertung läuft', false, String(x.message), 'ohne Fehler'); return; }
    if (soll === null) { text(g, 'nicht bewertet (Finanzwert)', e, null); return; }
    text(g, 'Ticker', e.ticker, soll.ticker);
    text(g, 'Sektor', e.sektor, soll.sektor);
    zahl(g, 'Score', e.score, soll.score, tolScore);
    text(g, 'Empfehlung', e.empfehlung, soll.empfehlung);
    schluessel(g, 'Säulen', e.saeulen, soll.saeulen);
    for (const k of Object.keys(soll.saeulen)) zahl(g, 'Säule ' + k, e.saeulen[k], soll.saeulen[k], tolScore);
    zahl(g, 'Abdeckung', e.abdeckung, soll.abdeckung, tolWert);
    zahl(g, 'Reverse-DCF', e.rdcf, soll.rdcf, tolWert);
    text(g, 'Flags', e.flags, soll.flags);
  });
  return E;
}

/* ---------- Anzeige im Browser ---------- */
function zeige(E, ziel) {
  const pf = E.filter(x => x.pflicht), zs = E.filter(x => !x.pflicht);
  const okP = pf.filter(x => x.ok).length, okZ = zs.filter(x => x.ok).length;
  const allesGruen = okP === pf.length && pf.length > 0;
  ziel.textContent = '';
  const kopf = document.createElement('div');
  kopf.className = 'kopf ' + (allesGruen ? 'gruen' : 'rot');
  kopf.textContent = (allesGruen ? '✓ Alle Pflichttests grün' : '✗ Pflichttests nicht grün') +
    ` – ${okP} von ${pf.length} Prüfungen bestanden · Zusatz (Texte von Bericht und KI-Prompt): ${okZ} von ${zs.length}`;
  ziel.appendChild(kopf);
  const gruppen = [...new Set(E.map(x => x.gruppe))];
  for (const g of gruppen) {
    const it = E.filter(x => x.gruppe === g), fail = it.filter(x => !x.ok);
    const det = document.createElement('details');
    if (fail.length) det.open = true;
    const sum = document.createElement('summary');
    sum.textContent = (fail.some(x => x.pflicht) ? '✗ ' : fail.length ? '△ ' : '✓ ') + g + ` (${it.length - fail.length}/${it.length})`;
    sum.className = fail.some(x => x.pflicht) ? 'rot' : fail.length ? 'gelb' : 'gruen';
    det.appendChild(sum);
    const tab = document.createElement('table');
    const tr0 = document.createElement('tr');
    for (const h of ['', 'Prüfung', 'Ist (JavaScript)', 'Soll (Python)']) { const th = document.createElement('th'); th.textContent = h; tr0.appendChild(th); }
    tab.appendChild(tr0);
    for (const x of it) {
      const tr = document.createElement('tr');
      tr.className = x.ok ? '' : (x.pflicht ? 'f' : 'z');
      for (const v of [x.ok ? '✓' : '✗', x.name + (x.pflicht ? '' : ' (Zusatz)'), x.ist, x.soll]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
      tab.appendChild(tr);
    }
    det.appendChild(tab);
    ziel.appendChild(det);
  }
}

async function start() {
  const ziel = document.getElementById('erg'), st = document.getElementById('status');
  const lies = async p => { const r = await fetch(p, { cache: 'no-store' }); if (!r.ok) throw new Error(p + ': ' + r.status); return r.text(); };
  try {
    const txt = { eingaben: await lies(QUELLEN.eingaben), erwartet: await lies(QUELLEN.erwartet), screen: await lies(QUELLEN.screen), screenErw: await lies(QUELLEN.screenErw) };
    st.textContent = 'Testdaten geladen aus aktien-referenz/ · Rechenkern ' + root.AK.VERSION;
    zeige(pruefeAlles(root.AK, txt), ziel);
  } catch (e) {
    st.textContent = 'Testdaten nicht gefunden (' + (e.message || e) + '). Die Testdaten liegen nur lokal im Ordner aktien-referenz und sind nicht veröffentlicht. ' +
      'Alternativ unten die vier Dateien von Hand auswählen.';
    document.getElementById('wahl').hidden = false;
  }
  document.getElementById('dateien').addEventListener('change', async ev => {
    const fs = [...ev.target.files], txt = {};
    for (const f of fs) {
      const n = f.name, t = await f.text();
      if (n === 'eingaben.json') txt.eingaben = t; else if (n.startsWith('erwartet')) txt.erwartet = t;
      else if (n === 'screening_eingabe.txt') txt.screen = t; else if (n === 'screening_erwartet.json') txt.screenErw = t;
    }
    if (Object.keys(txt).length < 4) { st.textContent = 'Bitte alle vier Dateien gleichzeitig auswählen.'; return; }
    st.textContent = 'Testdaten von Hand geladen · Rechenkern ' + root.AK.VERSION;
    zeige(pruefeAlles(root.AK, txt), ziel);
  });
}

if (typeof module !== 'undefined' && module.exports) module.exports = { pruefeAlles, QUELLEN };
else document.addEventListener('DOMContentLoaded', start);
})(typeof globalThis !== 'undefined' ? globalThis : this);
