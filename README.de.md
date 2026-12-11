# EOS Overview Card – Energieübersicht für Home Assistant

Eine eigenständige, nur lesende Dashboard-Karte für Akkudoktor EOS. Sie zeigt
Empfehlung, nächste Planschritte, Gültigkeit und Betriebsmodus gemeinsam mit
Solarleistung, Netzleistung, Akkustand, Strompreis und optionaler Solarprognose.
Deutsch/Englisch, Handyansicht und visueller Karteneditor sind enthalten.

**Die Karte schaltet keine Geräte. Ein Plan beweist nicht, dass er ausgeführt wurde.**
Unabhängiges Community-Projekt; kein offizielles EOS-Release und keine komplette
Home-Assistant-Integration. Die Karte konfiguriert weder EOS noch deine Geräte.

## 1. Mit HACS installieren

1. In HACS das Menü → **Benutzerdefinierte Repositories** öffnen.
2. `https://github.com/Wiesel1885/eos-overview-card` eintragen, Typ **Dashboard**.
3. **EOS Overview Card** herunterladen und Browser vollständig neu laden.
4. Unter Einstellungen → Dashboards → Ressourcen prüfen, ob
   `/hacsfiles/eos-overview-card/eos-overview-card.js` als JavaScript-Modul
   eingetragen ist; andernfalls ergänzen. Dafür ggf. den erweiterten Modus aktivieren.
5. Auf einem Test-Dashboard **Karte hinzufügen → EOS Overview** auswählen.

Das Repository ist nicht im HACS-Standardkatalog. HACS lädt nur die Oberfläche,
keine EOS-Installation und keine Sensoren. Bei bisheriger manueller Installation
die alte `/local/…`-Ressource entfernen: nicht beide Kopien gleichzeitig laden.

Ohne HACS: die JavaScript-Datei vom [Release](https://github.com/Wiesel1885/eos-overview-card/releases)
nach `/config/www/` kopieren und `/local/eos-overview-card.js?v=0.1.0` als Modul eintragen.

## 2. EOS-Statussensor einrichten

Wenn bereits ein Sensor mit dem Datenvertrag aus der englischen README existiert,
kannst du ihn direkt auswählen. Sonst:

1. HA-Konfiguration sichern. In `eos-status-package.yaml` **YOUR_EOS_HOST** durch
   den für HA erreichbaren EOS-API-Host ersetzen. Nicht den Dashboard-/Ingress-Link
   verwenden. Beispielport: 8503. EOS muss `/v1/config` und
   `/v1/energy-management/plan` bereitstellen (getesteter Vertrag: EOS 0.4.0rc6).
2. Datei im vorhandenen HA-Paketverzeichnis ablegen. Falls noch keines existiert,
   `packages: !include_dir_named packages` in den vorhandenen `homeassistant:`-Block
   der `configuration.yaml` aufnehmen und ein Verzeichnis `packages` anlegen.
   Den Block nicht doppelt anlegen.
3. Konfiguration prüfen und HA neu starten. Vorhandene Installationen können
   gegebenenfalls REST-Befehle und Template-Entitäten gezielt neu laden.
4. Nach höchstens einer Minute sollte `sensor.eos_card_status` vorhanden sein.
   Bei Namenskonflikten den tatsächlich erzeugten Sensor auswählen.

Das Beispiel liest einmal pro Minute Konfiguration und Plan. Es schreibt nichts
in EOS. API nur im vertrauenswürdigen Netz betreiben. Benötigte Zugangsdaten
gehören serverseitig in HA-Secrets, nie in die Karte oder ein öffentliches Repository.

## 3. Messwerte im Karteneditor zuordnen

| Feld | Erwarteter Wert | Bedeutung |
|---|---|---|
| EOS-Statussensor | Status + Planattribute | Voraussetzung für Empfehlungen |
| Solar | mehrere Sensoren in W/kW | Hauptanlage und Balkonsolar gemeinsam; keinen Summensensor zusätzlich zu seinen Einzelteilen wählen |
| Netz | W/kW | Positiv = Bezug, negativ = Einspeisung |
| Akkustand | % | Zwischen 0 und 100 |
| Strompreis | EUR/kWh, €/kWh oder ct/kWh | Arbeitspreis, keine berechnete Ersparnis |
| Solarprognose morgen | kWh | Optional; passenden Prognosesensor wählen |
| EOS-Link | relativer Pfad | Optional, z. B. `/hassio/ingress/YOUR_ADDON_SLUG` |

Die Messwerte sind optional. Ein unbekannter Solarsensor macht die Summe
unverfügbar; fehlende Werte werden niemals als 0 W erfunden. Antippen eines
Einzelwerts öffnet die HA-Detailansicht. Ein vollständiges YAML-Beispiel steht
in der [englischen README](README.md#example).

## Zustände verstehen

- **EOS verbinden:** Statussensor fehlt oder wurde noch nicht ausgewählt.
- **EOS nicht erreichbar:** Backend-Abfrage fehlgeschlagen; Add-on/Adresse prüfen.
- **Status veraltet:** Abfrage älter als 120 Sekunden oder Zeitstempel ungültig.
  Empfehlungen werden dann ausgeblendet.
- **Noch kein Energieplan:** EOS meldet HTTP 404. Einrichtung/Planberechnung prüfen.
- **Plan nicht abrufbar:** anderer Abruffehler; nicht gleichbedeutend mit „kein Plan“.
- **Plan beginnt später / abgelaufen / unvollständig:** keine gültige Empfehlung
  für jetzt. Details im EOS-Plan prüfen.
- **Quelle nicht verfügbar / Einheit prüfen:** Messsensor oder Einheit korrigieren.

HA-Aktualisierungszeiten in der Diagnose sind **kein Nachweis frischer
Gerätemessungen**. Die Karte kann keine physische Ausführung bestätigen.
FRBC-Empfehlungen werden je Ressource dargestellt; unbekannte Anweisungen verweisen
auf den ausführlichen EOS-Plan. Browser-Zeiten werden in der HA-Zeitzone angezeigt.

## Aktualisieren und zurückrollen

In HACS die neue Version herunterladen und den Browser neu laden. Bei Problemen
über HACS eine frühere Version herunterladen; alternativ die gesicherte JS-Datei
und Ressourcenregistrierung wiederherstellen. EOS-Konfiguration und andere
Dashboards müssen dafür nicht geändert werden. Zum Entfernen Testkarte und
Ressource entfernen; ein nur hierfür angelegtes Backend-Paket optional ebenfalls
entfernen, danach HA-Konfiguration prüfen.

Lizenz: MIT. [Testumfang und Grenzen](docs/testing.md).
