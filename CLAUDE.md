# Finanzen Tracker – Hinweise für Claude Code

Persönliche Finanz-App (PWA) für Annika. Deutschsprachige Oberfläche, minimalistisch, für Handy, Tablet und PC, gehostet als statische Seite auf GitHub Pages. Die Nutzerin hat wenig Programmiererfahrung: Änderungen kurz und verständlich auf Deutsch erklären.

## Grundregeln (nicht verhandelbar)
1. **Keine Verbindungen nach außen.** Keine CDNs, Web-Fonts, Analytics, APIs oder `fetch` zu fremden Hosts. Die Content-Security-Policy in `index.html` (`connect-src 'none'`, `script-src 'self'`) bleibt so streng oder wird strenger, nie lockerer.
2. **Keine Abhängigkeiten.** Kein npm, kein Build-Schritt, keine Bibliotheken. Alles ist reines HTML/CSS/JavaScript. Ziel: nichts, was Sicherheitsupdates braucht.
3. **Kein Inline-JavaScript** (kein `<script>…</script>` im HTML, keine `onclick="…"`-Attribute) – sonst greift die CSP.
4. **Daten bleiben lokal** in `localStorage` unter dem Schlüssel `finanzen-tracker-v1`. Das Datenformat bleibt rückwärtskompatibel, damit alte Backups weiter importierbar sind. Neue Felder sind optional, mit sinnvollem Standardwert in `norm()`.
5. **Bei jeder Änderung an App-Dateien `VERSION` in `sw.js` erhöhen** (aktuell `finanzen-v3`), sonst bekommt das Handy die neue Version nicht. Neue Dateien auch in `FILES` in `sw.js` eintragen.
6. Nutzertexte (Notizen, Namen aus Backups oder Sync-Dateien) nie ungeprüft als HTML einsetzen: immer `esc()` verwenden.
7. **Sync bleibt serverlos und Ende-zu-Ende verschlüsselt** (WebCrypto: PBKDF2-SHA256 mit 600.000 Runden + AES-256-GCM). Keine Cloud-APIs, keine Klartext-Übertragung.
8. Animationen nur mit CSS, nur beim Öffnen einer Ansicht und mit Rücksicht auf `prefers-reduced-motion`.

## Dateien
- `index.html` – Grundgerüst, CSP, Manifest-Link, Menü (`#nav`: auf dem Handy ausklappbar, ab 900 px feste Seitenleiste), Plus-Knopf, Sheet- und Toast-Container
- `style.css` – gesamtes Design; Hell/Dunkel über `prefers-color-scheme`
- `app.js` – gesamte Logik (in einem Block `{ … }`)
- `sw.js` – Service Worker, cache-first, nur eigene Dateien
- `manifest.webmanifest`, `icons/` – Installation als App

## Aufbau von app.js
- Hilfsfunktionen: Datum (`ds`, `pd`, `addD`, `isoWeek`, `range(kind,off)` für Woche/Monat/Jahr), Geld (`eur`, `parseAmt`)
- Zustand `S`: `{v:1, cats, accs, goals, rules, wish, tx, del, lastBackup, demo, updated}`
  - Jedes Element hat `id` und `u` (Zeitstempel der letzten Änderung). `u` setzt `stamp()` in `persist()` automatisch, indem es mit dem letzten Stand (`snap`) vergleicht. Gelöschte Elemente landen als Grabstein in `S.del['tx:<id>']`. Nach Import, Zusammenführen oder „Alles löschen“ wird `rebuildSnap()` aufgerufen, damit keine falschen Grabsteine entstehen.
  - `tx`: `{id, t:'out'|'in'|'save', a:Cent (bei Sparziel-Entnahme negativ), d:'YYYY-MM-DD', c:Kategorie-ID, g:Ziel-ID, acc:Konto-ID, n:Notiz, rid:Regel-ID, ts, demo}`
  - `cats`: `{id, name, color, type:'out'|'in', budget:Cent, bpct:Prozent}` – Budget fest (`budget`) oder in % vom Einkommen (`bpct>0` hat Vorrang); berechnet mit `bOf(c, monat)`
  - `goals`: `{id, name, target, deadline, color, rmode:'none'|'fix'|'pct', rval}` – monatliche Rücklage (`resOf`), offene Rücklagen (`openRes`) werden von „Noch verfügbar“ abgezogen
  - `prefs`: `{base:'avg3'|'month'|'fixed', planned:Cent, u}` – Einkommens-Grundlage für %-Werte (`incBase`); beim Sync gewinnt das neuere `u` – `sonst` und `sonstin` sind nicht löschbar
  - `rules` (wiederkehrend): `{id, tpl, freq:'w'|'m'|'y', day, next, on}` – `runRules()` bucht fällige Termine nach. Erzeugte Buchungen haben die feste ID `r_<regel>_<datum>`, damit zwei Geräte beim Sync keine Duplikate erzeugen.
  - Beträge **immer als ganze Cent**
- `pristine`: Beispieldaten aus `demoState()` werden erst gespeichert, wenn die Nutzerin etwas ändert
- Speichern: `commit()` → `persist()` (localStorage) → `render()`
- Ansichten: `vHome`, `vList`, `vGoals`, `vStats`, `vSync`, `vMore` (Routing über `#uebersicht`, `#verlauf`, `#ziele`, `#statistik`, `#sync`, `#einstellungen`); breite Bildschirme nutzen `.cols`/`.col` (zweispaltig ab 1100 px); Diagramme nach dem Rendern in `after.*` (`drawCum`, `drawBars`, `drawArea`, `drawDonut`, reines SVG mit ResizeObserver)
- Formulare als Bottom-Sheets: `openTx`, `openGoal`, `openCat`, `openAcc`, `openRule`, `openReport`, `confirmBox`
- Klicks über `data-act` und das Objekt `A`; Taste N öffnet „Neue Buchung“
- Animationen: `animNext=true` vor dem Rendern → `animate()` setzt `.anim` auf `<main>` (Einblenden, Balken/Flächen wachsen, Linien zeichnen sich, Ringe füllen sich, Zahlen zählen hoch über `data-n`)
- Sync: `syncOut()` (verschlüsselt `S` → `Finanzen-Sync.ftsync`), `readSyncFile()` → `decryptFile()` → `applyRemote()` → `mergeIn()` (pro Element gewinnt das größere `u`, Grabsteine löschen, wenn sie neuer sind). Passwort optional in `localStorage['finanzen-sync-pw']`.
- Export: `saveFile()` (Download, auf dem iPhone das Teilen-Menü), `csv()`, `exportPDF()` mit dem eigenen `MiniPDF()` (A4, Helvetica, WinAnsi – Zeichen außerhalb von Windows-1252 werden zu „?“)

## Testen vor dem Hochladen
- Lokal starten: im Ordner `python3 -m http.server 8000` und `http://localhost:8000` öffnen (der Service Worker läuft nur über http://localhost oder https)
- Prüfen: Browser-Konsole ohne Fehler und ohne CSP-Warnungen; Sync zwischen zwei Browserprofilen (hinzufügen, ändern, löschen in beide Richtungen, falsches Passwort); Buchung anlegen, neu laden, Daten noch da; PDF, CSV und Backup erzeugen; Backup in frischem Browserprofil importieren; Offline-Start; Breite 360 px ohne seitliches Scrollen; Hell- und Dunkelmodus
