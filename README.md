# BOWL LAB

Eat well. Feel good. Find your balance.

Deutschsprachige Offline-PWA für eine Person. Die statische Version läuft mit HTML, CSS und JavaScript ohne Build, externe API, Tracking oder laufende Backend-Kosten. Enthalten sind 60 vegetarische oder pflanzliche Bowls, 15 Dressings und 290 Lebensmittel. Fotos der Kategorien sind KI-generierte Serviervorschläge. Eigene Bilder werden im Browser als JPEG neu kodiert.

## Start

1. Für GitHub Pages im Repository unter Settings → Pages als Quelle GitHub Actions wählen. Unter Actions → Publish Bowl Lab bei Bedarf Run workflow auf main starten. Alternativ die statischen Dateien aus dem Kopierschritt des Workflows auf einem separaten HTTPS-Host bereitstellen.
2. Im Browser öffnen. Auf iOS in Safari über Teilen zum Home-Bildschirm hinzufügen, auf Android über das Browsermenü installieren. Für den ersten Cache-Aufbau online bleiben. Für lokale Tests im Projektordner `python -m http.server 8241` starten und http://localhost:8241 aufrufen. Direktes Öffnen als Datei unterstützt keinen Service Worker.
3. Im Profil Vorlieben, Ausschlüsse und optionale Ziele festlegen. Jede Lebensmittelauswahl speichert sofort. Der Vorname wird erst bei Profilbestätigung übernommen. Das Tagesziel ist unabhängig vom Rezeptziel.
4. Eine Bowl öffnen und bei Bedarf bearbeiten. Für einen Austausch die Zutat entfernen und den Ersatz mit Gewicht ergänzen. Beschreibung, Schritte und Ernährungsform danach selbst prüfen. Varianten separat speichern. Im Wochenplan erzeugt „Woche füllen“ drei Vorschläge pro Tag. Diese sind keine Empfehlung für den gesamten Tagesbedarf. Snacks und freie Mahlzeiten separat erfassen. Nur bestätigte Einträge zählen.
5. Pläne lassen sich am Desktop ziehen, am Handy über Ändern verschieben. Offene Einträge ergeben den Einkauf. Die Packungsgröße ist frei. Für automatische Vorschläge das Feld Einkaufsmenge leeren. Bedarf und Packung müssen sich auf denselben Zustand beziehen. PDF über die Druckfunktion des Geräts.
6. Ein Backup unter Profil herunterladen und vertraulich aufbewahren. Beim Wechsel in der neuen Installation importieren. CSV dient der Auswertung. Nur eigene JSON-Dateien laden. Das Backup ist unverschlüsselt. Lokale Daten über Profil löschen, Cache zusätzlich in den Browser-Einstellungen entfernen.

## Datenschutz und Grenzen

Kein Login, keine Synchronisierung, keine serverseitigen persönlichen Daten. Das Gerät und Browserprofil schützen. IndexedDB ist pro Browser und Origin geteilt. Andere Seiten desselben Origins können auf Daten zugreifen, auch andere GitHub-Pages-Projekte desselben Hosts. Für sensible Einträge einen separaten vertrauenswürdigen Origin verwenden. Der Hostinganbieter erhält übliche Webanfragen. Beim Löschen von Websitedaten, im Privatmodus oder bei Speicherknappheit droht Datenverlust. Keine parallele Bearbeitung in mehreren Tabs. Nach dem Wechsel von Browser, Host oder Installation Backup einspielen.

Die Ausschlusslogik prüft IDs, Namensvarianten, ausgewählte Lebensmittelgruppen und alle Dressingbestandteile. Bei aktiven Ausschlüssen sperrt sie zusätzlich ungeklärte Produkte bis zur persönlichen Freigabe. Die Zuordnung ist unvollständig, kann zu viel sperren und erkennt weder alle Allergene noch Spuren. Zusammensetzungen und Varianten selbst verifizieren. Bei Allergien keine Freigabe allein aus der App ableiten. Unbekannte Werte erscheinen als ?. Fehlt ein Wert bei einer Zutat, bleibt auch die Summe unbekannt. Für Selen fehlt eine eigene BLS-Spalte. Keine medizinische Bewertung. Gewichtsmittel über eingetragene Werte der zurückliegenden sieben Kalendertage.

## Daten und Berechnung

Max Rubner-Institut (2025). [Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank](https://doi.org/10.25826/Data20251217-134202-0). Karlsruhe. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Auszug aus der [deutschen XLSX](https://blsdb.de/download), numerische Angaben je 100 g auf vier Nachkommastellen gerundet, Bezeichnungen und Codes erhalten. data.js enthält Spalten, Zeilen und Küchen-Kürzel. Lebensmittelindizes in Backups bleiben nur stabil, wenn die Liste ausschließlich hinten erweitert wird. Vor Änderungen Migration schreiben.

Kulinarische Anregung für den modularen Aufbau mit Gemüse, Hülsenfrüchten und Tahini aus [Love and Lemons](https://www.loveandlemons.com/buddha-bowl-recipe/) vom 12.12.2026. Eigenständige Mengen und Zubereitungsmuster. Vorbereitete Zutaten in angegebenem Zustand wiegen. Zeiten gelten ab vorbereiteten Zutaten. Rezepte rechnerisch geprüft, nicht probegekocht. Keine lückenlose individuelle Rezeptrecherche. Der Generator variiert die Menge der zweiten Zutat und der restlichen Basis getrennt zwischen 70 und 140 Prozent. Das Dressing bleibt fix. Die Summe ist die Menge in Gramm mal jeweiligem Wert je 100 g geteilt durch 100. Ranking nach Zielabstand, Ballaststoffen, Vorlieben, Bewertungen, Vorrat, Wiederholung und Wintersaison. Er liefert bis zu drei Treffer, teils außerhalb des Zielbereichs. Preisfilter anhand der Basis, keine Live-Preise. Der Wochenplan verwendet eine eigene Heuristik und optimiert keine vollständigen Tagesziele.

## Cloud-Vorbereitung

Optionales SQL-Gerüst, vom lokalen Prototyp getrennt und nicht gegen ein produktives Supabase-Projekt getestet.

1. Eigenes Supabase-Projekt anlegen. Unter Authentication öffentliche Registrierung deaktivieren. Ausschließlich das eigene Konto administrativ anlegen. Keine geheimen Schlüssel ins Repository einchecken.
2. In einem leeren Testprojekt supabase/migrations/001.sql ausführen. Die Migration erstellt private Tabellen mit Eigentümerregeln, Referenztabellen und den privaten Bucket bowl-photos. Den Profil-Datensatz mit der UUID des eigenen Auth-Kontos anlegen. Fotopfade beginnen mit dieser UUID als Ordner.
3. Aus dem Projektordner mit einer nur lokal gesetzten DATABASE_URL die Referenztabellen einmalig befüllen.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v catalog="$(sed 's/^[^=]*=//' data.js)" -f supabase/seed.sql
```

4. Vor Cloud-Betrieb Rechte mit zwei getrennten Testkonten prüfen. Anmeldung, Foto-Adapter, lokale Änderungswarteschlange und Konfliktauflösung fehlen. Die Variablen in .env.example sind reserviert. Das Setzen allein aktiviert keine Cloud.

## Tests und Roadmap

Im separaten Terminal bei laufendem lokalen Server `pip install playwright` und `CHROME=/pfad/zu/chromium python test.py` ausführen. Frisches Testprofil. Bei Änderungen der statischen Dateien Cache-Version in sw.js hochzählen.

Testlauf 12.12.2026 mit Headless Chromium und Playwright erfolgreich. Getestet wurden 360/390/430 px, Energiebereich aller Startrezepte, Dressingsummen, Skalierung, Roh- und Kochzustand, unbekannte Werte, Ausschlüsse, Generator, Rezeptänderung, Foto, Persistenz, Offline-Neustart, Wochenplanung, Einkauf, Bestandsabzug, historische Einträge und JSON-Rundlauf. Offen sind physische iOS- und Android-Installationen, Druckprüfung, Langzeittests, Datensynchronisation, Zugriffsschutz und SQL-Integration.

Als Nächstes sind genauere Zutaten- und Allergenbeziehungen, automatische Umrechnung der Kochausbeute, individuelle Rezeptbilder, Sport- und Restetage, differenzierte Nährstoffreferenzen, Verlaufsgrafiken und Cloud-Synchronisation vorgesehen.
