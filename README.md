# Bilanz – deine eigene Finanz-App

Eine App für Handy, Tablet und PC mit zwei Bereichen:

- **Budget:** Einnahmen, Ausgaben, eigene Kategorien, Budgets, Sparziele, Wunschliste, Statistiken und PDF-Berichte.
- **Aktien:** das Aktienanalyse-System v3.0.1 – Watchlist mit Ranking, ausführliche Detailseite mit Grafiken, Depot, Sparpläne, Logbuch und Screening.

Sie läuft **unabhängig von Claude**, ist **kostenlos**, funktioniert **komplett offline** und hält deine Daten auf deinen Geräten.

> **Wichtig:** Der Aktien-Bereich ist ein regelbasiertes Analysewerkzeug, **keine Anlageberatung**. Ein Renditevorteil bei Einzelaktien ist nicht belegt.

---

## Sicherheit: was geschützt ist – und was nicht

**So ist die App gebaut:**

- **Deine Daten bleiben auf deinen Geräten.** Kein Server, kein Konto, keine Cloud. Gespeichert wird im Speicher des Browsers auf dem jeweiligen Gerät.
- **Die App baut keine Verbindung ins Internet auf** – auch nicht zu Claude. Eine Sicherheitsregel in `index.html` (Content-Security-Policy) blockiert zusätzlich jeden Versuch, Daten zu senden oder fremde Skripte zu laden.
- **Kein fremder Code.** Keine Bibliotheken, keine Schriftarten aus dem Internet, keine Werbung, kein Tracking. PDFs, Grafiken, Verschlüsselung und alle Aktien-Berechnungen macht die App selbst.
- **Importierte Aktien-Daten werden geprüft**, bevor sie gespeichert werden: Aufbau, Zahlen, Wertebereiche, höchstens 5 MB, Links nur mit https://. Texte darin werden nur als Text angezeigt.
- **Keine Sicherheitsupdates nötig.** Weil nichts Fremdes drinsteckt, kann nichts veralten. Aktuell halten musst du nur Betriebssystem und Browser.
- **Sync ohne Server.** Für mehrere Geräte erstellt die App eine mit AES-256 verschlüsselte Datei, die du selbst aufs andere Gerät bringst.

**Was bleibt (ehrlich gesagt – 100 % sicher ist keine Software):**

| Risiko | Was du tun solltest |
|---|---|
| Jemand hat dein entsperrtes Gerät | Bildschirmsperre mit PIN oder Fingerabdruck |
| Gerät weg oder Browserdaten gelöscht → Daten weg | Regelmäßig synchronisieren oder ein Backup machen (die App erinnert dich) |
| Sync-Datei und Passwort landen bei jemand anderem | Langes Sync-Passwort wählen und nirgends aufschreiben, wo andere es sehen |
| Backup-Dateien (JSON) sind **nicht** verschlüsselt | Backups nur an sicheren Orten ablegen – zum Übertragen lieber die Sync-Datei nehmen |
| Jemand übernimmt dein GitHub-Konto und ändert die App | Zwei-Faktor-Anmeldung bei GitHub einschalten |

Der Code der App ist auf GitHub öffentlich sichtbar. Das ist kein Problem: **Dort liegen nur die Programmdateien, nie deine Daten.**

---

## Einrichtung (ca. 20 Minuten, am PC)

### Schritt 1: Kostenloses GitHub-Konto
1. Geh auf **github.com** und klick auf **Sign up**.
2. Wähle einen neutralen Benutzernamen. Er steht später in der Adresse deiner App (z. B. `deinname.github.io`).
3. Schalte die **Zwei-Faktor-Anmeldung** ein: Profilbild oben rechts › **Settings** › **Password and authentication** › **Enable two-factor authentication**.

### Schritt 2: Projekt („Repository“) anlegen
1. Oben rechts auf **+** › **New repository**.
2. Name: z. B. `bilanz`
3. **Public** auswählen (für die kostenlose Veröffentlichung nötig – deine Daten liegen dort trotzdem nie).
4. Keine weiteren Häkchen setzen. **Create repository** klicken.

### Schritt 3: Dateien hochladen
Am einfachsten mit **Claude Code** („Bitte veröffentlichen“). Von Hand geht es so:
1. Klick im Repository auf **uploading an existing file**.
2. Zieh diese Dateien und Ordner in das Browserfenster:
   `index.html`, `style.css`, `app.js`, `aktien-kern.js`, `aktien.js`, `aktien-detail.js`, `aktien-mehr.js`, `sw.js`, `manifest.webmanifest`, `README.md`, `CLAUDE.md`, `tests.html`, `tests.js`, den Ordner `icons` und den Ordner `werkzeuge`.
   **Nicht** hochladen: `aktien-referenz`, `aktien-spezifikation.md`, `icon-entwuerfe`, `finanzen-tracker-app`.
3. Unten auf **Commit changes** klicken.

### Schritt 4: Veröffentlichen (GitHub Pages)
1. Im Repository auf **Settings** › links **Pages**.
2. Bei **Source**: **Deploy from a branch**. Bei **Branch**: `main` und `/ (root)` › **Save**.
3. 1–2 Minuten warten. Oben erscheint deine Adresse, z. B. `https://deinname.github.io/bilanz/`

> **Neue Adresse = neuer Speicher.** Jede Internet-Adresse hat ihren eigenen Speicher im Browser. Wenn du von der alten Finanzen-App (z. B. `…/finanzen-tracker/`) zu einer neuen Adresse wechselst, sind deine Daten dort zuerst **nicht** da. Nimm sie so mit: In der alten App **Geräte & Sync › Sync-Datei erstellen** (oder **Einstellungen › Backup speichern**), in der neuen App **Sync-Datei einlesen** (bzw. **Backup wiederherstellen**). Alte Sync-Dateien und Backups liest Bilanz problemlos.

### Schritt 5: Auf deinen Geräten installieren
- **Android (Chrome):** Menü **⋮** › **App installieren** bzw. **Zum Startbildschirm hinzufügen**.
- **iPhone/iPad (Safari):** Teilen-Symbol › **Zum Home-Bildschirm**.
- **Windows/Mac (Chrome oder Edge):** In der Adressleiste auf das Installieren-Symbol › **Installieren**.
- **Firefox:** kann Web-Apps nicht installieren – ein Lesezeichen geht trotzdem.

Öffne die App danach **immer über das neue Icon**. Langes Drücken auf das Icon zeigt Abkürzungen: **Budget**, **Aktien** und **Neue Buchung**.

### Schritt 6: Offline-Test
Flugmodus an, App über das Icon öffnen. Sie sollte ganz normal starten.

---

## Bedienung

- **Startbildschirm:** oben dein **Gesamtvermögen** (Konten + Sparziele + Depot) mit dem Verlauf der letzten 12 Monate, darunter zwei Kacheln für **Budget** und **Aktien**.
- **Menü:** oben links **☰** (am PC immer sichtbar). Ganz oben wechselst du zwischen **Budget** und **Aktien**. Auf dem Handy kannst du das Menü auch vom linken Rand aufziehen.
- **Fenster** (z. B. „Neue Buchung“) schließt du mit dem **×** oder indem du sie nach unten wischst.
- Unter **Einstellungen › Start der App** kannst du einstellen, dass die App gleich den zuletzt genutzten Bereich öffnet.

### Budget
- Der runde **+**-Knopf trägt eine Buchung ein (am PC auch mit der Taste **N**).
- **Budgets** pro Kategorie als fester Betrag oder in **% vom Einkommen**. Grundlage unter **Einstellungen › Budget-Grundlage**.
- **Rücklagen für Sparziele:** beim Ziel „Jeden Monat im Budget reservieren“ wählen. Das Geld wird von „Noch verfügbar“ abgezogen, bis du es einzahlst.

### Aktien: so kommt eine Analyse in die App
Die App recherchiert nicht selbst – **Claude sammelt, die App rechnet und zeigt**:

1. **Analyse anfordern:** Menü › **Analyse einfügen** › Name oder Ticker eingeben › **Prompt kopieren**.
2. Den Prompt im **Claude-Projekt „Aktienanalyse“** einfügen. Claude antwortet nur mit einem JSON.
3. Das JSON in der App **einfügen** (oder als Datei laden) › **Prüfen und Vorschau** › **Speichern**.
4. Die App rechnet daraus F, K, C, T, Urteil, Einstiege, Stopp, Ziele und Kursziele – ohne Internet.

Wie das JSON aussehen muss, steht in der App unter **Analyse einfügen › So muss das JSON aussehen** (mit Kopier-Knopf). Die Vorlage wird beim „Prompt kopieren“ automatisch mitgeschickt. Mehrere Aktien auf einmal gehen als Liste `[ {…}, {…} ]`.

**Auf der Detailseite einer Aktie:**
- **Kurs aktualisieren:** Ist der Kurs älter als 3 Handelstage, warnt die App. Trag den aktuellen Kurs aus deiner Broker-App ein – Technik, Marken und Urteil werden neu gerechnet.
- **Analyse neu anfordern:** kopiert den Prompt für eine neue Analyse (z. B. für die monatliche Prüfung).
- **KI-Prompt kopieren:** kopiert alle Ergebnisse als Text, um die Analyse mit Claude kritisch zu besprechen.
- **PDF-Bericht** und **JSON speichern** (die JSON-Datei lässt sich wieder einlesen).

**Watchlist:** alle Aktien sortiert nach dem Chancen-Score C. Die **Kaufzone** sind die besten 20 %, die **Haltezone** die besten 40 %. Hinweise erscheinen, wenn die monatliche Prüfung fällig ist oder K veraltet ist.

### Depot
Trag deine Käufe ein: Wertpapier, Kaufdatum, Stückzahl und **Kaufkurs in Euro** (wie in deiner Broker-App), dazu die Art – **ETF-Kern**, **Einzelaktie** oder **Spekulation**. Die App zeigt Wert, Gewinn/Verlust, Gewicht, die Aufteilung gegen das Ziel 75 % Kern / 25 % Einzelaktien (Spekulation höchstens 10 %) und pro Aktie Trend-Ausstieg, Teilgewinn und Nachzieh-Stopp. Für Aktien in Dollar o. Ä. trägst du einmal den **Wechselkurs** ein.

### Sparpläne
Unter **Aktien › Sparpläne** legst du z. B. deinen ETF-Sparplan an (fester Betrag oder % vom Einkommen, Ausführungstag). Die Rate erscheint im Budget automatisch als **Rücklage** und wird von „Noch verfügbar“ abgezogen. Beim **Einzahlen** fragt die App, ob der Kauf gleich im Depot verbucht werden soll – Stückzahl aus dem letzten Kurs, änderbar.

### Logbuch und Screening
- **Logbuch:** Jede Analyse und jede Kursaktualisierung wird automatisch gespeichert. Nach 12 und 36 Monaten vergleicht die App mit dem MSCI World (Indexstand aus dem JSON oder von Hand).
- **Screening:** Zeilen im Format des Schnellbewerters einfügen › Ranking mit Farbfeldern › für die besten **Vollanalyse anfordern**.

---

## Mehrere Geräte (Sync)

Die App hat keinen Server. Damit Handy, Tablet und PC denselben Stand haben, tauschst du eine **verschlüsselte Sync-Datei** aus – sie enthält **Budget und Aktien**.

**Einmalig:** Auf jedem Gerät unter **Menü › Geräte & Sync** dasselbe **Sync-Passwort** festlegen (mindestens 8 Zeichen).

**So synchronisierst du, z. B. vom Handy zum PC:**
1. Handy: **Geräte & Sync › Sync-Datei erstellen** › speichern, z. B. in deinem Cloud-Ordner.
2. PC: **Geräte & Sync › Sync-Datei einlesen** › Datei auswählen.
3. Die App **führt beide Stände zusammen**: Neues kommt dazu, Geändertes wird aktualisiert, Gelöschtes entfernt.
4. Damit auch das Handy die Änderungen vom PC bekommt: am PC eine neue Sync-Datei erstellen und auf dem Handy einlesen.

---

## Im Alltag

- **Sicherheitskopie:** **Einstellungen › Backup speichern** sichert Budget und Aktien. Die App erinnert dich nach 30 Tagen.
- **Speicher:** Unter **Einstellungen › Daten** siehst du, wie viel Platz belegt ist (etwa 5 MB, reicht für rund 150 Aktien). Ab 4 MB warnt die App.
- **Monatliche Prüfung:** Für jede Aktie, die älter als 30 Tage ist, eine neue Analyse anfordern (Rhythmus v3.0).

## Häufige Probleme

- **Seite zeigt „404“:** Ein paar Minuten warten. Prüfen, ob `index.html` direkt im Repository liegt.
- **Änderung kommt nicht an:** App ganz schließen und zweimal neu öffnen.
- **„Falsches Passwort“ beim Einlesen:** Die Datei wurde mit einem anderen Sync-Passwort erstellt.
- **„Kopieren war nicht möglich“:** Manche Browser erlauben das Kopieren nicht. Dann öffnet sich ein Fenster mit dem Text zum Markieren und Kopieren.
- **JSON wird abgelehnt:** Die Vorschau zeigt genau, was fehlt oder falsch ist. Meist hilft es, Claude die Fehlermeldung zu zeigen.

## Selbst etwas ändern

Am einfachsten mit **Claude Code**: Ordner öffnen und beschreiben, was du willst. Claude Code liest die `CLAUDE.md` und kennt alle Sicherheitsregeln. Den Rechenkern prüft die Testseite `tests.html` (nur auf deinem PC, weil die Testdaten nicht veröffentlicht werden).
