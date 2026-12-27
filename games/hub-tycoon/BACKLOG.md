# Hub Tycoon – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Richtung: `VISION.md`.

## Übergabenotiz (2026-12-27, HT-Reserve, v0.87.0)

- **Gegenprobe 1 nicht bestanden, 14 Befunde behoben:** `RELEASE.md`, Abschnitt „Gegenprobe 1“ (Befund, Ursache, Prüfung). Offen: Gegenprobe 2 mit neuem Tester, B17 (Härte), was nur am Gerät geht.
- **Hilfe:** `src/guide.js` (rein): `introStep` beginnt sofort mit der Route; Reihenfolge in `CONFIG.guide.order`. `levelStep` kennt neu `danger` (erster Ring), `broke` (Kasse leer), `close` (leere Route, kein Flugzeug frei).
- **Sterne im Kopf:** `ui.js goalStars`, Satz bei Verlust in `main.js showEvents`.
- **Belohnungs-Satz:** `sim/advice.js perkEffect` liefert Code und Zahlen, `TEXT.perkNow` den Satz.
- **Preise:** `Preis + step × Käufe` (`CONFIG.planes.*.step`, `CONFIG.build.*.step`); der Hinweis liest dieselben Werte.
- **Platz auf der Karte:** `view.js fitLevel` legt fest, wo Name, „+3“ (`fit.pop`) und Fahne (`fit.flag`) stehen; Kopf und Leiste über `CONFIG.ui.hudBar` und `maxHall`.
- **Wochenende:** öffnet erst ohne Finger im Bild; eine Aktion währenddessen wartet in `queued`. Kein Tipp-Schutz mehr.
- **`play.mjs`:** Der erste Tipp nach jedem Ziehen geht unter der stehenden Uhr verloren (Werkzeug, siehe `RELEASE.md` unten). Beim Spielen nach jedem `drag` einmal ins Leere tippen.
- SAVE_VERSION 36 (unverändert; `career.fast` ist neu und optional).

## Jetzt

### Gegenprobe 2 (`docs/RELEASE_CHECK.md`): neuer Tester auf v0.87.0, danach Befunde beheben

### HT-021 Härte von Level 2 bis 6 für langsame Spieler (nach dem Test, `RELEASE.md` B17)

### HT-022 Gesten am iPad prüfen (am Gerät offen)

## Ideen

- Beim Ziehen über mehrere Flughäfen gleich mehrere Routen anlegen.
- Endlos-Modus nach Level 6: Wie lange hältst du durch?
- Die Hallen-Belohnung als zweiter Ring statt kleinerer Zeichen, wenn eine Halle über 25 Plätze hat.
- Wochenbilanz auf dem Wochenend-Blatt: „Diese Woche: +57 Tsd. €“ als Summe der Schildchen.
- Store-Bild und Screenshots aus den Szenen `career6`, `l4late`, `intro2`.

## Erledigt

- **v0.86.0 – Dein Flughafen wächst (Release-Check):** Einführung als eigener, nicht verlierbarer Flug mit Finger und Nachhaken; Karriere als wachsender Flughafen (HT-C1, HT-C2); „So spielst du“ mit Nachschlagen; Menü; ganze Beträge; Fünfer-Gruppen; Tipps beim ersten Auftreten; `RELEASE.md`.
- **v0.73.0 – Der Weg zum nächsten Ring:** Flughafenfenster mit Block „Stadt“: Ringbild, Balken zum nächsten Ring, beste neue Route mit Preis und Fluggästen pro Tag als Knopf; Ringe auf der Karte kräftiger.
- **v0.72.0 – Deine Städte wachsen:** Bis zu 4 Ringe um die Stadtfläche nach geflogenen Fluggästen pro Tag; Flughafenfenster nennt Zahl und nächsten Ring.
- **v0.71.0 – Städte mit Gewicht:** Weiche Stadtfläche (56/80/110 px nach Stadtgröße) mit 4–8 Häuserblöcken unter jeder Stadt; neue Stadt blendet in 300 ms ein.
- **v0.70.2 – Der graue Knopf sagt, warum:** Rat und grauer Flugzeug-Knopf nennen Zusatz-Fluggäste, Preis, Nachfrage und vorhandene Sitze.
- **v0.70.1 – Kleine Wirkung, ruhiger Knopf:** Flugzeug mit weniger als 5 % (mind. 1.000 €) Gewinnwirkung ist neutral grau „lohnt sich kaum“; kein Farbwechsel mehr bei ±1 Tsd. €.
- **v0.70.0 – Grau heißt: kostet Gewinn:** Abgeratener Flugzeug-Knopf `.btn.dim` mit „senkt den Gewinn um … € pro Tag“; Heute-Bonus als Notiz unter dem Gewinn.
- **v0.69.0 – Preis vor Flugzeug:** Senkt das angebotene Flugzeug den Gewinn, steht „Preis auf … € erhöhen“ blau vorn, das Flugzeug grau darunter.
- **v0.67.0 – Rat als Knopf:** „Turboprop leasen · 15 Tsd. €“ bzw. „… einsetzen · aus dem Hangar“ unter dem Sitz-Rat, ein Tipp führt ihn aus.
- **v0.66.1 – Tutorial-Karte frei:** Rechtes Panel endet über der Karte (gemessene Höhe); Schritt 2 nur „Tippe auf Paris …“.
- **v0.66.0 – Finger zeigt die erste Geste:** Gestrichelter Bogen + gleitender Finger bis zur ersten Berührung; Schritt 2 tippt auf die Zielstadt.
- **v0.65.2 – Ziehen nennt die Lücke:** Zweite Zeile beim Ziehen „Es fehlen noch N Sitze ≈ k × Typ“; Touch-Probe ohne Fehler-Toast im Bild.
- **v0.65.1 – Ziehen zeigt Vorher/Nachher:** „Sitze je Tag 0 → 686 · Nachfrage 972“ statt „+686 · danach zu wenig“.
- **v0.65.0 – Karte bleibt frei nach dem Ziehen:** Nach dem Ablegen kein Routenfenster, nur Meldung „… fliegt London – Paris · Route ›“; Touch-Probe repariert (Finger-ID) und prüft den Knopf.
- **v0.64.0 – Flugzeug per Ziehen (HT-103):** Aus dem Hangar auf eine Route ziehen, fliegendes Flugzeug auf andere Route ziehen (wechselt nach der Landung), Vorschau „+ Sitze je Tag“ mit Urteil vorher → nachher; Weg über das Routenfenster bleibt.
- **v0.63.0 – Wünsche machen Fans:** Erfüllter Wunsch gibt der Zielstadt einmal +20 % Reisende für immer, Lohn vorher sichtbar, ♥ auf der Karte, Ziele ohne Fans zuerst, Save v31 (QA-Spaß 16.12.).
- **v0.62.0 – Wünsche der Passagiere (HT-105):** Alle 90 s ein Wunsch mit Frist als Ring, Lohn doppelter Normalpreis, verpasst ohne Schaden, höchstens 2, 22 Gruppen als Daten; aktiver Bot erfüllt ≥ 60 % (Test).
- **v0.61.0 – Die Wartenden rechnen mit:** Preisfenster mit gestrichelter Linie „heute mit Wartenden“, Wahl Flugzeug oder Preis mit Zahlen, Routenrechnung nennt Wartende (QA-Spaß 12.12.).
- **v0.60.0 – Tippe auf den Platz, den du bauen willst:** Tipp auf freien Platz rollt zur Ausbau-Karte und hebt sie hervor; Schrift im Bild so groß wie der Panel-Text (QA-Spaß 10.12.).
- **v0.59.0 – Dein Flughafen zeigt den Weg:** Jeder freie Platz im Flughafen-Bild nennt Schwelle, fehlende Routen oder Preis; der nächste Platz ist blau (QA-Spaß 09.12.).
- **v0.58.0 – Dein Flughafen als Bild:** Bild mit festen Plätzen und Umrissen im Flughafen-Panel, Stufe als Punkte (Art 02.12.); QA 02.12. Zielkarte geprüft und geschlossen.
- **v0.57.0 – Eine ruhige Europakarte:** weiche Küsten, Startansicht mit Nordsee und Ärmelkanal (Art 09.12.).
- **v0.56.0 – Ist die rote Kasse gefährlich?** Kauf/Leasing sagt, ob das Netz die Fixkosten deckt oder morgen Geld fehlt; nie Empfehlung und Warnung zugleich (QA-Spaß 09.12.).
- **v0.55.0 – Was bleibt in der Kasse?** Kauf/Leasing zeigt „Kasse danach“, Fixkosten-Warnung, empfiehlt nie einen Verlust (QA-Spaß 09.12.).
- **v0.54.1 – Lohnt sich das Flugzeug?** Kauf/Leasing aus der Flottenleiste zeigt den Gewinn auf der besten Route (QA 05.12.).
- **v0.54.0 – Ziele auf einen Blick:** Ziel-Symbole in Anthrazit auf weißer Scheibe (Art 06.12.), Ringe für erreichbare Städte nach dem Sprung über den Atlantik (QA 09.12.).
- **v0.52.0 – Jede Wahl zeigt vorher ihren Preis:** Restzeit des Städte-Bonus, Mitgehen/Bleiben gegen Nordlicht Air, Netzkosten beim Ziehen der 4. Route.
- **v0.51.0 – Neue Städte ohne starre Frist (D3):** neue Stadt erst nach dem ersten Flug der letzten, Willkommensbonus sinkt täglich, keine Strafe, Bot-Test Geldkurve Tag 1–30.
- **v0.43.0 – Warteanzeige:** Ziel-Symbole und Kapazitätsring schaffen Platz auf der Karte.

**Überarbeitungs-Push „Richtung 2.0“ (CEO-Session, 2026-12-03)**

- Münzen fliegen zur Kasse, schlankes Flughafen-Panel mit einem empfohlenen Ausbau, neue Städte immer im Bild, eine Meldung oben – v0.42.0
- Schlanke Kopfleiste, schlankes Routen-Panel mit Urteil und „Details“, Kondensstreifen, Steigflug, Münze bei der Landung, ungeduldige Figuren, Flugzeugnamen, Städte-Sprüche, Lob-Meldungen – v0.41.0
- „Neues Spiel“ ohne Profilwahl, Route öffnet sofort, freies Flugzeug startet von selbst, Tutorial mit 2 Schritten – v0.40.0
- Meilensteine mit Geld, Lob und Freischaltung (Ausbau, Narrowbody, Preise, Entwicklung, Hubs, Finanzen) – v0.40.0
- Neue Wirtschaft: kleiner Start, tägliche Fixkosten, steigende Eröffnungskosten, Reisenden-Vorrat je Stadt, Bonus für den ersten Flug einer neuen Stadt – v0.40.0
- Eine Uhr für alle Modi, schnelle Flugzeuge, kurze Bodenzeiten, Kapitelziele neu gemessen – v0.40.0
- Bot-Tests in echten Sekunden: aktiv gewinnt, passiv verliert langsam, untätig und überdehnt verlieren – v0.40.0

**Vor dem Push**

- HT-044 Eine aktuelle Pleitewarnung in der Kasse – v0.34.2
- HT-043 Pleitewarnung neben dem Routenpanel – v0.34.1
- HT-042 Kompakte Routenwahl, Menü-Flughafen und Nordlicht Air – v0.34.0
- HT-041 Eindeutige Stadtmeldung und lesbare Leasing-Markierung – v0.33.1
- HT-040 Profilvergleich für ein und zwei Flugzeuge – v0.33.0
- HT-039 Pleitewarnung bei naher Gefahr – v0.32.1
- HT-038 Kompakte Flugzeugkarten mit Routenvorschau – v0.32.0
- HT-037 Lesbare Anschlussfristen und Stadtmeldungen – v0.31.0
- HT-036 Flughafen-Baukasten mit Ausbaubildern und Vorher-Nachher-Werten – v0.30.0
- HT-035 Kampagnenkapitel „Transatlantik“ mit Widebody und Nordatlantik-Karte – v0.29.0
- HT-034 Entscheidungsvorschauen für Profil, Hub und Streckenausbau – v0.28.0
- HT-033 Wochenverlust und Vorlauf für Nordlicht Air – v0.27.0
- HT-031 Nordlicht Air und Preisvergleich auf umkämpften Routen – v0.26.0
- HT-032 Startwirtschaft und klare Pleite-Warnung – v0.25.1
- HT-030 Kauf und Leasing mit Wertvorschau – v0.25.0
- HT-029 Laufendes Jahr und Jahresabschluss – v0.24.0
- HT-028 Investitionsvorschau und Terminalstufen – v0.23.0
- QA: Kopfleiste bei 1180 px und Tutorial-Abschluss in Berlin–Paris – v0.22.1
- HT-027 Nachfragekurve und Kostenvergleich vor der Preiswahl – v0.22.0

- HT-026 Unternehmenswert im HUD, Wochenverlauf und Wertziel für den dritten Stern – v0.21.0

- HT-025 Städte-Takt mit Anschlussfrist, verteilte Ankünfte und ruhige Terminalwarnung – v0.20.0

- HT-024 Wartende Figuren nach Ziel und sichtbare Warnung vor Rufverlust – v0.19.0

- HT-023 Kauf oder Leasing, Kostenvergleich, Rückgabe im Hangar und Terminal-Grafik – v0.18.0

- HT-022 Europa-Kampagne, gestaffelte Freischaltung, Flugzeug-Sprites und gefüllte Ergebnissterne – v0.17.0

- HT-021 Ruhiger Start und Referenz-Bots für alle drei Szenarien – v0.16.0

- HT-016 Airline-Profil, Kredit, Verwaltung und Pleite-Prognose – v0.15.0

- HT-020 Drei Szenarien, sichtbare Ziele, Sternbilanz, Reputation und Entwicklungspfade – v0.14.0

- HT-015 Monatsgewinn und Kosten direkt im Routenpanel – v0.13.0

- HT-018 Karte und sichtbare Flughafen-Ausbauten – v0.12.0

- HT-019 Europanetz und kompletter Referenzlauf – v0.11.0

- HT-014 Ruhiger Start im freien Spiel – v0.10.0

- HT-013 Hauptmenü, Freies Spiel und Szenario Berlin–Paris – v0.9.0

- HT-006 Airline-Entwicklung – v0.8.0

- HT-011 Geführtes Tutorial – v0.7.0

- HT-005 Flughäfen ausbauen – v0.6.0

- HT-004 Flotte mit Turboprop, Narrowbody und Widebody, Reichweite, Routenwechsel und Sitzplätze pro Woche – v0.5.0
- HT-003 Umsteigen (max. 1 Umstieg, Umweg-Grenze, Umbuchen), Hub-Status (Bonus, Kapazität, Gebühr), Reputation über Service-Quote – v0.4.0
- HT-002 Ticketpreise (3 Preisstufen pro Route), Routen-Gewinn, Monatsbilanz mit schwächster Route – v0.3.0
- HT-010 Stil- und Stabilitäts-Pass: Kartenpapier-Look nach ART.md (`theme.js`), Städte-Symbole, Überlastungs-Ring, globale Fehlerbehandlung, Backup-Speicherstand, Fuzz-, Determinismus- und Langlauf-Test, Entwickler-Anzeige, Glossar – v0.2.0
- HT-001 Spielbarer Kern-Loop: Europakarte, Routen per Drag, Narrowbody, Passagiere mit Zielsymbolen, Terminal-Kapazität, Wirtschaft, Reputation, Game Over – v0.1.0
- HT-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
