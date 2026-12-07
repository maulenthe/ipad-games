# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

## Jetzt

### NK 3.0 „Vom Dorf zur Festung“ – Reihenfolge ab 07.12.

1. ~~**NK-060 Probe Graupass (v0.40.0)**~~, ~~**NK-064 3.0 überall, Regionen raus (v0.41.0)**~~ – erledigt.
2. ~~**NK-066 Truppen aufwerten und steuerbar (v0.42.0)**~~ – erledigt.
3. ~~**NK-062 Bergfried wächst, Dorf-Details (v0.43.0)**~~ – erledigt. Offen daraus: Bauleiste unten, Holzstapel, Fackeln an Türmen.
4. **NK-061 Mauer als echte Linie:** Gegner gehen um Mauerenden herum oder greifen die Mauer an. Schwächste Stelle über eine Fähigkeit.
5. **NK-063 Mauerstufen:** Holzpalisade → Steinmauer → verstärkte Mauer mit Ecktürmen.
6. **NK-065 Danach:** Niederlage mit Rat und „Nochmal“, Feuerfalle und Wachtor zeigen, Wiederaufbau-Fähigkeit prüfen.

### Übergabenotiz (2026-12-07, v0.43.0)

- **Alle Karten laufen auf dem 3.0-Modell.** Kein `state.regions`, keine Bauplätze, keine Aktion `build` oder `conquer`. Jedes Gebäude entsteht über `place`.
- Karte = `CONFIG.campaigns.<id>`: `terrain` (Straßen als Linienzüge mit Namen, Bach, Hügel, Wald, Felsen, `ore`, Berge) und `start` (Startdorf, kostenlos).
- Straßen: `buildPaths(terrain, slots)` in `map.js`. Straßensperren merken `pathId` und `d`. `roadNear` rastet sie ein.
- Spielstand v21 ist ein neuer Start (Entscheidung Gesellschafter). `migrate.js` meldet ältere Stände als `outdated`; das Hauptmenü zeigt einen Hinweis.
- Tests neu geschnitten: `tests/maps.test.js` (Karten, Bot je Karte, neuer Start, Tutorial) und `tests/rules.test.js` (Regeln, Kampf, Kronrat, Fuzz). Bots in `tests/helpers.js`.
- Bot-Stand (leicht und normal, je 3 Seeds): passiv fällt (Kronland und Graupass bis Nacht 3, Steinkrone bis 7), Dorf mit Mauer und Türmen gewinnt. Endlos: Dorf-Bot fällt zwischen Nacht 16 und 44.
- **Truppen (v0.42.0):** Aktion `setRally` (ohne Koordinaten = löschen), `slot.rally`, Werte in `CONFIG.troops` (`rallyRange`, `restHeal`, `returnAbove`), `troopCap` je Ausbaustufe. `troopBot` und `villageBot` gewinnen beide Kronland und Graupass auf Normal. Auf Graupass schafft der Truppen-Bot 3 Sterne, der Turm-Bot 2: bei Bedarf Truppen leicht senken.
- **Bergfried (v0.43.0):** Vier Stufen nur im Bild (`THEME.keep`, Stufe = `castleProjectLevel`), keine neue Regel. Tippen auf den Bergfried öffnet `ui.openKeep`. `castleMargin` ist 62. Die Nacht-Zusammenfassung (5 s) ist gelöscht. Keine Bilder bestellt.
- Offen: Kronland ist für den Dorf-Bot sehr leicht (3 Sterne). Steinkrone hat noch die alten, ruhigen Wellen. Gegner laufen weiter nur auf Straßen (NK-061).

## Frühere Prüfpunkte

1. **Freigabe.** Mauritz prüft Kronland, Steinkrone, Endlos und Bedienung auf dem iPad.
2. **Niederlage.** Zeige einen passenden Rat und einen direkten Neustart für die Karte (QA).
3. **Bauvorschau.** Kennzeichne aktive Nachbarschaftsboni (QA).

## Später

- Zurückgestellt bis nach der ersten v1.0: NK-006 Heiliger Hain und weitere automatische Verteidigung

- NK-009 Politur v1.0

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

- Reichweitenkreis schon im Bau-Panel als Vorschau zeigen, bevor man den Turm kauft.
- Gegner-Info beim Antippen in der Nacht (LP, Ziel).
- Truppen-Sammelpunkt selbst wählen (Long-Press auf eine Straße), statt automatisch „nächste angegriffene Straße“.
- Kamera springt nach einer Eroberung sanft so, dass das ganze Reich sichtbar ist.

## Erledigt

- NK-060 Probe 3.0 Graupass: Gelände, freier Bau, wachsendes Dorf – v0.40.0
- NK-050 Zielbild und Reihenfolge für Burgbau und Belagerung – v0.38.2
- NK-049 Freie Gebäudesilhouetten zwischen Baumgruppen – v0.38.1
- NK-048 Angriffsvorschau bei Eroberung und Lager auf aktiven Straßen – v0.38.0
- NK-047 Baumenü nach Ostmark und Überblick zum Nachtstart – v0.37.0
- NK-046 Kronrat mit Vorher-Nachher-Werten – v0.36.0
- NK-045 Truppenfiguren und Kasernenvergleich – v0.35.0
- NK-044 Ausbaubilder und sichtbare Ausbauwerte – v0.34.0
- NK-043 Steinkrone nach dem Tutorial freigeben – v0.33.0
- NK-042 Beute im Kronland und Burgbau in Steinkrone – v0.32.0
- NK-041 Bebilderte Landschaft und Rohstofffelder – v0.31.0
- NK-040 Endlos-Druck, Burgverlauf und Schamanenbild – v0.30.0
- NK-039 Schildformationen und Wellenvorschau in Kronland – v0.29.0
- NK-038 Ausbaubilder für Turmpfade, Steinmetz und Steinmauer – v0.28.0
- NK-037 Festungsbau mit Reichweitenbonus und fester Schaltfläche in der Morgenbilanz – v0.27.0
- NK-036 Ansteigender Angriffsdruck in Endlos – v0.26.0
- NK-035 Kürzeres Nachtende und freie Sicht auf die Karte – v0.25.0
- NK-034 Morgenbilanz mit Gebäudeschäden und Burgzustand – v0.24.1
- NK-031 Kompakte Baukarten mit Gebäudebildern – v0.24.0
- NK-033 Nachtlesbarkeit und freigegebene Gegnerbilder – v0.23.0
- NK-032 Kronland-Balance und Feuerfalle – v0.22.0
- NK-030 Morgenbilanz mit Einkommen, Verlusten und Eroberungsvergleich – v0.21.0

- NK-029 Mittige Startkamera und unterscheidbare Gegner – v0.20.0

- NK-028 Startkamera, Gebäude-Sprites und Turmwimpel – v0.19.0

- NK-027 Schildträger, Magierturm und sichtbare Angriffsvorschau – v0.18.0

- NK-026 Kronland und Steinkrone mit unterschiedlichen Zielen, Endlos mit Bestleistung – v0.17.0

- NK-025 Feuerfallen, automatische Nacht und Auswertung am Morgen – v0.16.0

- NK-024 Eroberungsvorschau für Wald und Steinbruch, Wachtor und Kampfbonus – v0.15.0

- NK-023 Nacht überspringen, Morgenbilanz, durchgängige Burg-LP und Burgbild – v0.14.0

- NK-017 Eroberungsvorschau, drei Nachbarschaftsboni und Baukarten – v0.13.0

- NK-018 Zehn Nächte, Nachtkönig, Sterne und Niederlage erklärt – v0.12.0

- NK-020 Zeichenfundament und Bilderbuch-Wiesen – v0.11.0

- NK-016 Tempo und Morgenbilanz – v0.10.0

- NK-015 Freies Bauen – v0.9.0

- NK-014 Hauptmenü und Schwierigkeit – v0.8.0

- NK-005 Gegner und Bosse für 30 Nächte – v0.7.0

- NK-004 Kronrat-Baum – v0.6.0

- NK-013 Mehr Licht für die erste Nacht – v0.5.1

- NK-011 Die erste Nacht – v0.5.0

- NK-003 Upgrade-Stufen und Pfade, sichtbare Ausbaustufen, Magierturm, Hof und Bot-Balancing – v0.4.0

- NK-002 Expansion: 2 Ringe Regionen, Straßennetz mit Front, Eroberung (Gold + Truppen + Beute), Kaserne + Truppen, Rohstofffelder (Mine, Holzfäller, Steinmetz), Sieg nach Nacht 8, Bot-Tests (Expansion lohnt sich) – v0.3.0

- NK-010 Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Pastell-Stil laut ART.md, weicher Tag/Nacht-Übergang, Bau-Animation, Fehlerbildschirm, Backup-Speicherstand, Fuzz-/Determinismus-/Langlauf-Test, `GLOSSAR.md` – v0.2.0

- NK-001 Spielbarer Kern-Loop: Burg, Bauplätze + Straßenplätze, Haus/Bogenturm/Palisade, Wellenvorschau, Plünderer, Feuerregen, Morgen mit Einkommen/Ruinen, Sieg nach Nacht 5, Bot-Balancing-Tests – v0.1.0

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
