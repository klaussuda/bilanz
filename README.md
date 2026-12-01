# Finanzen Tracker – deine eigene App

Eine Finanz-App für Handy, Tablet und PC: Einnahmen, Ausgaben, eigene Kategorien, Budgets, Sparziele, Wunschliste, animierte Statistiken und PDF-Berichte.
Sie läuft **unabhängig von Claude**, ist **kostenlos**, funktioniert **offline** und hält deine Daten auf deinen Geräten.

---

## Sicherheit: was geschützt ist – und was nicht

**So ist die App gebaut:**

- **Deine Daten bleiben auf deinen Geräten.** Es gibt keinen Server, kein Konto und keine Cloud. Gespeichert wird im Speicher des Browsers auf dem jeweiligen Gerät.
- **Die App baut keine Verbindung ins Internet auf.** Zusätzlich blockiert eine Sicherheitsregel in `index.html` (Content-Security-Policy), dass die Seite Daten an andere Server schickt oder fremde Skripte lädt.
- **Kein fremder Code.** Keine Bibliotheken, keine Schriftarten oder Skripte aus dem Internet, keine Werbung, kein Tracking. Auch PDFs und die Verschlüsselung macht die App mit Bordmitteln des Browsers.
- **Keine Sicherheitsupdates nötig.** Weil nichts Fremdes drinsteckt, kann nichts veralten. Aktuell halten musst du nur Betriebssystem und Browser – das machst du sowieso.
- **Sync ohne Server.** Für mehrere Geräte erstellt die App eine mit AES-256 verschlüsselte Datei. Die bringst du selbst aufs andere Gerät (siehe unten).

**Was bleibt (ehrlich gesagt – 100 % sicher ist keine Software):**

| Risiko | Was du tun solltest |
|---|---|
| Jemand hat dein entsperrtes Gerät | Bildschirmsperre mit PIN oder Fingerabdruck |
| Gerät weg oder Browserdaten gelöscht → Daten weg | Regelmäßig synchronisieren oder ein Backup machen (die App erinnert dich) |
| Sync-Datei und Passwort landen bei jemand anderem | Langes Sync-Passwort wählen und nirgends aufschreiben, wo andere es sehen |
| Backup-Dateien (JSON) sind **nicht** verschlüsselt | Backups nur an sicheren Orten ablegen, nicht herumschicken – zum Übertragen lieber die Sync-Datei nehmen |
| Jemand übernimmt dein GitHub-Konto und ändert die App | Zwei-Faktor-Anmeldung bei GitHub einschalten (Schritt 1) |

Der Code der App ist auf GitHub öffentlich sichtbar. Das ist kein Problem: **Dort liegen nur die Programmdateien, nie deine Daten.**

---

## Einrichtung (ca. 20 Minuten, am PC)

### Schritt 1: Kostenloses GitHub-Konto
1. Geh auf **github.com** und klick auf **Sign up**.
2. Wähle einen neutralen Benutzernamen. Er steht später in der Adresse deiner App (z. B. `deinname.github.io`).
3. Schalte die **Zwei-Faktor-Anmeldung** ein: Profilbild oben rechts › **Settings** › **Password and authentication** › **Enable two-factor authentication**. Am einfachsten mit einer Authenticator-App auf dem Handy.

### Schritt 2: Projekt („Repository“) anlegen
1. Oben rechts auf **+** › **New repository**.
2. Name: `finanzen-tracker`
3. **Public** auswählen (für die kostenlose Veröffentlichung nötig – deine Daten liegen dort trotzdem nie).
4. Keine weiteren Häkchen setzen. **Create repository** klicken.

### Schritt 3: Dateien hochladen
1. Entpacke die ZIP-Datei auf deinem PC.
2. Klick im neuen Repository auf den Link **uploading an existing file**.
3. Zieh **alle Dateien und den Ordner `icons`** aus dem entpackten Ordner in das Browserfenster:
   `index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `README.md`, `CLAUDE.md` und den Ordner `icons`.
4. Unten auf **Commit changes** klicken.
5. Prüfe, dass in der Dateiliste auch der Ordner `icons` mit 4 Bildern auftaucht.

### Schritt 4: Veröffentlichen (GitHub Pages)
1. Im Repository auf **Settings** (oben) › links **Pages**.
2. Bei **Source**: **Deploy from a branch**. Bei **Branch**: `main` und `/ (root)` wählen › **Save**.
3. 1–2 Minuten warten und die Seite neu laden. Oben erscheint deine Adresse, z. B.
   `https://deinname.github.io/finanzen-tracker/`

### Schritt 5: Auf deinen Geräten installieren
Öffne die Adresse auf dem jeweiligen Gerät:

- **Android (Chrome):** Menü **⋮** › **App installieren** bzw. **Zum Startbildschirm hinzufügen**.
- **iPhone/iPad (Safari):** Teilen-Symbol (Quadrat mit Pfeil) › **Zum Home-Bildschirm**.
- **Windows/Mac (Chrome oder Edge):** In der Adressleiste rechts auf das Installieren-Symbol klicken (Bildschirm mit Pfeil) › **Installieren**.
- **Mac (Safari):** Menü **Ablage** › **Zum Dock hinzufügen**.
- **Firefox:** Firefox kann Web-Apps nicht installieren. Leg ein Lesezeichen an, die App funktioniert trotzdem.

Öffne die App danach **immer über das neue Icon**. Wichtig vor allem beim iPhone: Die installierte App hat einen eigenen Speicher, getrennt vom Safari-Tab.

### Schritt 6: Offline-Test
Flugmodus an, App über das Icon öffnen. Sie sollte ganz normal starten. Flugmodus wieder aus.

### Schritt 7: Loslegen
- Die App startet mit **Beispieldaten**. Tippe auf **Mit eigenen Daten starten**, wenn du sie nicht mehr brauchst.
- Bedienung: Oben links öffnet **☰** das Menü (am PC ist es immer sichtbar). Der runde **+**-Knopf unten rechts trägt eine Buchung ein, am PC geht das auch mit der Taste **N**.
- **Eigene Kategorien:** beim Eintragen direkt auf **+ Neue Kategorie** tippen, oder unter **Menü › Einstellungen** (dort auch Farbe und Monatsbudget).
- **Budgets:** pro Kategorie entweder als fester Betrag oder in **% vom Einkommen** (z. B. Essen 20 %). Wenn du drüber bist, läuft der Balken weiter und der Teil über dem Budget wird rot. Woraus die App „Einkommen“ berechnet, stellst du unter **Einstellungen › Budget-Grundlage** ein. Zur Wahl stehen der Ø der letzten 3 Monate, die Einnahmen dieses Monats oder ein fester Betrag.
- **Rücklagen für Sparziele:** Beim Ziel „Jeden Monat im Budget reservieren“ wählen, als Betrag oder in %. Das Geld wird von „Noch verfügbar“ abgezogen, bis du es einzahlst. In der Übersicht tippst du auf die Rücklage, um einzuzahlen.
- **Daten aus der Claude-Version übernehmen:** In der alten Version **Mehr (Zahnrad) › Backup speichern**. In der neuen App **Menü › Einstellungen › Backup wiederherstellen** und die Datei auswählen.

---

## Mehrere Geräte (Sync)

Die App hat keinen Server. Damit trotzdem Handy, Tablet und PC denselben Stand haben, tauschst du eine **verschlüsselte Sync-Datei** aus. Den Weg bestimmst du selbst.

**Einmalig:** Auf jedem Gerät unter **Menü › Geräte & Sync** dasselbe **Sync-Passwort** festlegen (mindestens 8 Zeichen, am besten ein Satz oder vier zufällige Wörter).

**So synchronisierst du, z. B. vom Handy zum PC:**
1. Handy: **Geräte & Sync › Sync-Datei erstellen** › speichern. Am besten in deinen Cloud-Ordner (Google Drive, iCloud Drive, OneDrive). Du kannst sie dir auch selbst schicken oder per USB übertragen.
2. PC: **Geräte & Sync › Sync-Datei einlesen** › die Datei auswählen.
3. Die App **führt beide Stände zusammen**. Neue Buchungen kommen dazu, geänderte werden aktualisiert und gelöschte entfernt. Nichts wird blind überschrieben.
4. Damit auch das Handy die Einträge vom PC bekommt: am PC eine neue Sync-Datei erstellen und auf dem Handy einlesen. Die App bietet dir das nach dem Einlesen direkt an.

**Warum ist das sicher?** Die Datei ist mit AES-256 verschlüsselt, der Schlüssel wird mit 600.000 Runden PBKDF2 aus deinem Passwort abgeleitet. Ohne Passwort ist die Datei nur Zeichensalat, auch für Google, Apple oder Microsoft. Wenn du „Passwort merken“ wählst, liegt es nur auf diesem Gerät, genau wie deine Daten selbst.

**Passwort vergessen?** Einfach überall ein neues festlegen. Deine Daten auf den Geräten bleiben erhalten, nur alte Sync-Dateien lassen sich dann nicht mehr öffnen.

---

## Im Alltag

- **Sicherheitskopie:** Wenn du regelmäßig synchronisierst, liegen deine Daten auf mehreren Geräten – das ist schon eine gute Sicherung. Zusätzlich kannst du unter **Einstellungen › Backup speichern** eine Kopie machen. Die App erinnert dich nach 30 Tagen.
- **Neues Gerät:** App installieren (Schritt 5), Sync-Passwort festlegen, Sync-Datei einlesen.
- **PDF-Bericht:** unter **Statistik** (für die gewählte Woche, den Monat oder das Jahr) oder unter **Einstellungen › PDF-Bericht**.

## Häufige Probleme

- **Seite zeigt „404“:** Ein paar Minuten warten. Prüfen, ob `index.html` direkt im Repository liegt und nicht in einem Unterordner.
- **Kein App-Icon (falsches Bild):** Der Ordner `icons` fehlt. Nochmal hochladen.
- **Änderung kommt nicht an:** App ganz schließen und zweimal neu öffnen. Wenn du selbst etwas änderst, muss die Versionsnummer in `sw.js` erhöht werden.
- **„Falsches Passwort“ beim Einlesen:** Die Datei wurde auf dem anderen Gerät mit einem anderen Sync-Passwort erstellt. Dort unter **Geräte & Sync** das gleiche Passwort festlegen und die Datei neu erstellen.

## Update einspielen oder später etwas ändern

**Neue Version von Claude bekommen?** Lade alle Dateien wie in Schritt 3 erneut hoch. Gleiche Namen werden einfach ersetzt. Danach auf jedem Gerät die App zweimal schließen und öffnen. **Deine Daten bleiben dabei erhalten.**

**Selbst etwas ändern:** am einfachsten mit **Claude Code**. Öffne diesen Ordner darin und beschreib, was du willst. Claude Code liest die `CLAUDE.md` und kennt dann alle Sicherheitsregeln.
