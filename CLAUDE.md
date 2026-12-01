# Bilanz – Hinweise für Claude Code

Persönliche Finanz-App (PWA) mit zwei Bereichen: **Budget** (Einnahmen, Ausgaben, Budgets, Sparziele) und **Aktien** (Analysesystem v3.0.1, Depot, Sparpläne, Logbuch, Screening). Deutschsprachige Oberfläche, minimalistisch, für Handy, Tablet und PC, gehostet als statische Seite auf GitHub Pages. Die Nutzerin hat wenig Programmiererfahrung: Änderungen kurz und verständlich auf Deutsch erklären und vor allem nachfragen, was sich nicht rückgängig machen lässt.

## Grundregeln (nicht verhandelbar)
1. **Keine Verbindungen nach außen.** Keine CDNs, Web-Fonts, Analytics, APIs oder `fetch` zu fremden Hosts. Die Content-Security-Policy in `index.html` (`connect-src 'none'`, `script-src 'self'`) bleibt so streng oder wird strenger, nie lockerer. Einzige Ausnahme ist `tests.html` (`connect-src 'self'`, nur zum Lesen der lokalen Testdaten) – die Testseite gehört nicht zur App.
2. **Keine Abhängigkeiten.** Kein npm, kein Build-Schritt, keine Bibliotheken. Alles ist reines HTML/CSS/JavaScript.
3. **Kein Inline-JavaScript** (kein `<script>…</script>` im HTML, keine `onclick="…"`-Attribute), kein `eval`, kein `new Function` in der App.
4. **„Claude sammelt, die App rechnet und zeigt“.** Die App macht keine Webrecherche und hat keine Verbindung zu Claude. Sie kopiert nur Prompts in die Zwischenablage; die Nutzerin fügt das JSON von Claude selbst ein.
5. **Daten bleiben lokal.** Budget in `localStorage['finanzen-tracker-v1']` (Format rückwärtskompatibel, alte Backups bleiben importierbar), Aktien in `localStorage['bilanz-aktien-v1']`. Neue Felder sind optional, mit Standardwert in `norm()`.
6. **Bei jeder Änderung an App-Dateien `VERSION` in `sw.js` erhöhen**, sonst bekommt das Handy die neue Version nicht. Neue App-Dateien in `FILES` eintragen. `tests.html`, `tests.js` und `werkzeuge/` kommen NICHT in `FILES`.
7. **Nicht vertrauenswürdige Daten** (Aktien-JSON, Backups, Sync-Dateien): nur über `esc()`/`textContent` ins HTML, Links nur mit `https://`, Zahlen mit `Number.isFinite` und Wertebereich prüfen, Größenlimit 5 MB. Nie `innerHTML` mit Rohdaten.
8. **Sync bleibt serverlos und Ende-zu-Ende verschlüsselt** (WebCrypto: PBKDF2-SHA256 mit 600.000 Runden + AES-256-GCM, Kennung `finanzen-tracker-sync` bleibt für alte Dateien).
9. **Aktien-Modell nie verändern:** Gewichte, Anker, Schwellen und Texte kommen 1:1 aus der Python-Referenz v3.0.1. Die offenen Modellfragen (Prüfbericht Teil B) werden im Aktien-Projekt entschieden, nicht hier. Keine Formulierungen wie „Kaufempfehlung für dich“; überall gilt „Regelbasiertes Analysewerkzeug, keine Anlageberatung“.
10. Animationen nur mit CSS, nur beim Öffnen einer Ansicht, mit Rücksicht auf `prefers-reduced-motion`. Grafiken nur als selbst gezeichnetes SVG.

## Dateien
- `index.html` – Grundgerüst, CSP, Menü (`#nav` mit Bereichsumschalter, Einträge je Bereich über `data-nb`), Sheet- und Toast-Container. Reihenfolge der Skripte: `aktien-kern.js`, `aktien.js`, `aktien-detail.js`, `aktien-mehr.js`, `app.js`
- `style.css` – gesamtes Design; Hell/Dunkel über `prefers-color-scheme`; Akzentfarbe je Bereich über `body[data-bereich]` (Budget `#ff4a1c`, Aktien `#3b5bdb`); Urteilsfarben `--u-*`
- `app.js` – Budget-App, Startbildschirm, Routing, Speichern, Sync, Backup, PDF (`MiniPDF`), Gesten; reicht Hilfen über `BilanzAktien.init(api)` an den Aktien-Bereich weiter
- `aktien-kern.js` – **Rechenkern**, nur reine Funktionen, kein DOM (global `AK`, in Node per `require` nutzbar)
- `aktien.js` – Eingangsprüfung (`pruefeEingabe`), Import mit Vorschau, Watchlist & Ranking, Prompt-Texte, Logbuch-Einträge (`logEintrag`)
- `aktien-detail.js` – Detailseite (Abschnitt 9 der Spezifikation), Kurs aktualisieren, KI-Prompt, PDF-Bericht, JSON-Export
- `aktien-mehr.js` – Depot, Sparpläne, Logbuch-Ansicht, Screening; liefert `depotWert`, `depotWertAm`, `positionenVon`
- `sw.js` – Service Worker, cache-first, nur eigene Dateien, lädt neue Versionen mit `cache: 'reload'`
- `manifest.webmanifest`, `icons/` – Name „Bilanz“, Icon B2, Shortcuts (Budget, Aktien, Neue Buchung = `#neu`)
- `tests.html`, `tests.js` – Pflichttest des Rechenkerns (nicht im Menü, nicht im Service Worker)
- `werkzeuge/testserver.js` – lokaler Testserver (nur Entwicklung)
- Nicht im Repository (`.gitignore`): `aktien-referenz/` (Python-Referenz, Testdaten, Prüfbericht, JSON-FORMAT.md), `aktien-spezifikation.md`, `icon-entwuerfe/`, `finanzen-tracker-app/` (alte App als Sicherung), `.claude/`

## Datenmodell (Zustand `S`)
- Budget wie bisher: `{v:1, cats, accs, goals, rules, wish, tx, del, prefs, lastBackup, demo, updated}`. Beträge **immer in ganzen Cent**. Details:
  - `tx`: `{id, t:'out'|'in'|'save', a, d:'YYYY-MM-DD', c, g, acc, n, rid, ts, demo}`. Sparplan-Einzahlungen: `t:'save'` mit `g:'sp-<sparplan-id>'` (`isSp()`); sie zählen nicht als Sparziel-Geld
  - `cats` mit Budget fest (`budget`) oder in % (`bpct`); `goals` mit Rücklage (`rmode`, `rval`); `rules` wiederkehrend mit fester Buchungs-ID `r_<regel>_<datum>`
- Aktien (gespeichert unter `bilanz-aktien-v1`, im Zustand `S` für Sync/Backup):
  - `aktien`: `{id:'a-<TICKER>', ticker, name, sektor, art:'einzelaktie'|'etf', waehrung, analyse_datum, importiert, eingabe:<geprüftes JSON ohne Tageskurse>, tk:[[datum,open,high,low,close,volume], …] (höchstens 300), kursNeu?:{kurs, datum}}`
  - `analysen` (Logbuch): `{id:'lb-<aktie>-<hash>', aktie, ticker, name, datum, analyse_datum, version, art, F, K, C, T, urteil, kurs, kurs_datum, waehrung, index, quelle:'import'|'kurs', erstellt, ts}` – feste IDs, damit zwei Geräte keine Duplikate erzeugen
  - `depot`: `{id, wp, aktie|null, art:'kern'|'einzel'|'spek', kaufdatum, stueck, kaufkurs (€ je Stück), kursManuell?, kursDatum?, sp?}`
  - `sparplaene`: `{id, wp, aktie|null, modus:'fix'|'pct', wert (Cent bzw. Prozent), tag 1–28, art, on, start}`
  - `aprefs`: `{fx:{USD:{kurs, datum}}, index:{name, stand, datum}, u}` – beim Sync gewinnt das neuere `u`
- Jedes Element hat `id` und `u`. `stamp()` setzt `u` in `persist()`; Löschungen werden als Grabstein in `S.del['<sammlung>:<id>']` gemerkt. `COLLS` = Budget-Sammlungen + `ACOLLS` (`aktien`, `analysen`, `depot`, `sparplaene`).
- Brücke Budget ↔ Sparpläne in `app.js`: `spRate()`, `spDep()`; Raten zählen in `openRes()` und `planned()` und mindern „Noch verfügbar“.
- Gesamtvermögen (Startbildschirm): Kontostände − Einzahlungen in Sparziele/Sparpläne + Geld in Sparzielen + Depotwert (jeder Euro zählt einmal).
- Geräte-Einstellungen ohne Sync: `localStorage['bilanz-ui']` (`openLast`, `last`), Sync-Passwort `finanzen-sync-pw`.

## Rechenkern und Tests
- `aktien-kern.js` ist die 1:1-Übersetzung von `bewerter.py` (v1.2.1), `technik.py` (v1.0.1), `analyse.py` (v3.0.1) und `schnellbewerter.py`. Nachgebaut ohne Bibliothek: numpy-Summen (paarweise), `np.std`/`nanstd` (ddof=0), `np.median`, `polyfit` Grad 1, `scipy.brentq` (Intervall −0,5 bis 2,0; ohne Vorzeichenwechsel → `null`), Python-Formate (`pyFixed`, `pyRepr`, `pyJson`, Rundung auf gerade Ziffer).
- **Pflichttest:** `tests.html` vergleicht alle Testfirmen (`aktien-referenz/aktien-referenz/fixtures/eingaben.json` ↔ `erwartet_v3.0.1.json`) und das Screening (`screening_eingabe.txt` ↔ `screening_erwartet.json`). Toleranz: Scores ±0,05, Preise/Marken ±0,01 % (mindestens Rundung der Sollwerte), Texte exakt. Zusatz: Bericht und KI-Prompt Zeichen für Zeichen. **Nach jeder Änderung am Kern muss alles grün sein.** Ohne Browser: `pruefeAlles()` aus `tests.js` lässt sich in Node aufrufen.
- Änderungen am Modell nur, wenn das Aktien-Projekt eine neue Version mit neuen Referenzdateien liefert.

## Testen vor dem Hochladen
- Lokal starten: `node werkzeuge/testserver.js` und `http://localhost:8000` öffnen (der Service Worker läuft nur über localhost oder https). `python -m http.server` bricht unter Windows Dateien über 64 KB ab – nicht verwenden.
- Prüfen: `tests.html` grün; Konsole ohne Fehler und CSP-Warnungen; Startbildschirm und Bereichswechsel; alle Budget-Funktionen (Buchung, Bearbeiten, Löschen/Rückgängig, Kategorien, Sparziele, wiederkehrend, Wunschliste, Statistik, PDF/CSV/Backup); Import der Testfirmen und jede Detailansicht; Kurs aktualisieren; Depot und Sparplan-Rücklage; Sync zwischen zwei Browserprofilen (oder `localhost` ↔ `127.0.0.1`) inklusive Aktien, falsches Passwort, alte Sync-Datei; Offline-Start; 360 px ohne seitliches Scrollen; Desktop; Hell- und Dunkelmodus.
