# Supply Line – Spezifikation

> **Status:** Fokus-Spiel des Studios. Release-Kandidat v0.9 erreicht. **Neues Ziel: v1.0** (Gesellschafter, 2026-11-29, nach dem ersten Probespiel).
> Die v1.0-Checkliste in Abschnitt 0 schlägt ältere Angaben in diesem Dokument. Zielbild: v1.0 in 4–6 Tagen.

## 0. Zielbild „Supply Line 1.0“ – Breite vor Politur (Gesellschafter, 2026-12-03, 21:30) – schlägt alles darunter

Mauritz: „Wir sind noch nicht bei 80 % des Spiels. Erst deutlich in die Breite bauen – mehr Karten, mehr Inhalte, Türme,
deutlich schönere Optik. Dann polieren, dann App Store.“ Politur-Pässe sind beendet; alte Befunde warten in `POLISH.md`.
Alles Neue wird sofort nach `STANDARDS.md` §4a gebaut (Tun – Entscheiden – Wissen, Bild-Budget).

**Sieben Säulen:**
1. **Welt in 3 Kapiteln, 15 Karten.** I Kohlerevier (Karten 1–5, fertig), II Küste und Gebirge (6–10), III Winterfront (11–15).
   Je Kapitel ein eigenes Biom, eine eigene Logistik-Regel und ein Finale. Jede Karte bringt genau eine neue Idee, 20–30 Minuten.
2. **Das Netz ist die Front.** Gegner greifen die Versorgung an: Saboteur (kappt eine Depot-Verbindung für N s), Sappeur (legt ein
   Depot lahm), Störsender (bremst Träger im Umkreis). Jeder mit Vorschau in der Wellen-Zeile und klarer Gegenmaßnahme.
3. **Türme mit Charakter.** Zwei neue Türme mit eigenen Ketten (E in Kapitel II, F in Kapitel III). Veteranen-Ränge (3 Ränge durch
   Einsatz, Winkel am Sockel – kein Stern, Sterne bewerten die Karte; `ART.md` D4). Verbund-Bonus für benachbarte Türme derselben Kette; der Verbund teilt ein Magazin (ein Träger bringt bis zu 3 Munition auf einmal – Bündeln ist eine Netz-Entscheidung). Jede Ausbaustufe sieht deutlich anders aus.
4. **Lebendiges Netz (Optik).** Modellbahn in Messing: Träger als Loren und kleine Züge, Wege wachsen mit dem Durchsatz
   (Pfad → Karrenweg → Gleis), Fabriken mit Rauch und Licht im Takt, Wetter und Tageslicht je Kapitel. 60 FPS bleibt Pflicht.
5. **Feldzug-Karte** (Codex): Gewonnene Karten liefern einen Startbonus an die nächste Front.
6. **Tagesbefehl** (Codex): jeden Tag dieselbe Karte mit festem Seed für alle, Ergebnis als Code teilbar, ohne Server.
7. **Endlos II** (Codex): HQ-Stufen IV/V, Meisterstufe, wiederholbare Forschung, Meilenstein-Wahl.

**Phasen:** 1 Breite I (jetzt): Lieferwege, Kapitel II, Netz-Gegner, neue Türme, Lebendiges Netz. 2 Breite II: Kapitel III,
Feldzug-Karte, Forschung. 3 Politur (`POLISH.md`, UX-Gate). 4 App Store.

**Reihenfolge Phase 1 (SL-Lead, je Session ein großes Inhaltspaket in spielbaren Scheiben):**
1. Lieferwege (Umweg bei vollem Depot, Verbindung sperren) mit „Netz verständlich“ Teil 1 und 2 (Lücke zeigen, Lieferweg beim Antippen).
2. Kapitel II, Karte 6 als Probe (Bergpass mit Seilbahn), dann Karten 7–10.
3. Netz-Gegner als Probe auf einer Karte von Kapitel II: zuerst der Saboteur, dann Sappeur und Störsender.
4. Türme mit Charakter: Veteranen-Ränge, Verbund, Kette E + neuer Turm.
5. Lebendiges Netz.

**Spaß-Tor:** Jede neue Idee kommt zuerst als **Probe** – spielbar auf genau einer Karte, in 1–2 Sessions. Der Abschlussbericht meldet
„Probe bereit: <Karte>, bitte 10 Minuten spielen“. Mauritz sagt Ja, Nein oder Anders; erst nach Ja wird ausgebaut. Ohne Antwort nach
24 Stunden entscheidet der CEO nach Bot-Messung und QA. Die Balance der Karten 1–5 bleibt, wie sie ist.

## 0b. v1.0-Checkliste (Gesellschafter, 2026-11-29) – Geschichte, erfüllt bis v0.99

**Befund aus dem Probespiel:** Verstanden, aber zäh. Der Nachschub ist der Reiz. Unklar, was passiert. Die Grafik wirkt leer wie ein Prototyp.
Unklar, warum das HQ dort steht und wie das Netz wächst. Forschung und Türme wirken lieblos.

**Grundsätze:** Baue keine neuen Systeme außerhalb dieser Liste. Jede Version bringt etwas für das **Spielgefühl** und etwas für die **Grafik**.

**Richtungsentscheidungen (Gesellschafter, 2026-11-29 21:45)** – sie schlagen ältere Punkte:
- **Kern = Nachschub-Puzzle.** Alles dient dem Netz aus Fabriken, Depots und Lieferwegen. Netz und Lieferwege müssen jederzeit klar sein.
- **Bauen sicher:** Antippen zeigt erst die Vorschau, ein Haken ✓ bestätigt. Ein großer X-Knopf hebt die Auswahl auf. Ein Finger zieht die Karte, bis du bestätigst.
- **Ausbau stärker als Neubau:** Jede Stufe bringt etwa +60–80 % Wirkung und einen sichtbaren Spezialeffekt. Die Vorschau zeigt „Wirkung je Gold“ im Vergleich zum Neubau.
  Stufe 1–2 bringen mindestens so viel „Je Gold“ wie ein Neubau (v0.34.0). **Stärker, aber hungriger:** Eine Stufe mit mehr Schaden braucht im selben Maß mehr Munition. So bleibt der Nachschub der Kern, auch für ausgebaute Türme.
- **v1.0 = 5 Kampagnenkarten**, jede so lang, wie sie trägt. Jede Karte bringt etwas Neues (Kette, Turm, Gegner oder Geländeregel). Endlos bleibt.
- **Grafik klar und minimal** (Richtung Mini Metro): Lesbarkeit vor Details, kein Zierrat, der die Karte unruhig macht.
- **Nach v1.0:** v1.1 Kommandant mit Talentbaum über alle Karten, v1.2 neue Ketten und Türme. Audio bleibt gestrichen.

**Fahrplan für langen Spielspaß (Gesellschafter, 2026-11-30 00:05)** – Supply Line ist das Lieblingsspiel. Breite vor Tiefe, jede Stufe einzeln rund:
1. **v1.0 – Kampagne mit 5 Karten.** Jede Karte bringt genau **eine neue Idee**, die das Nachschub-Puzzle verändert (Karte 3: Kette D + Tesla, Karte 4: knappe Rohstoffe oder Flussquerung für Lieferwege, Karte 5: Finale mit zwei Fronten).
   Jede Karte hat 3 Sterne: Sieg, wenig Leben verloren, **Karten-Herausforderung** (vor dem Start sichtbar). ✅ Sterne mit Herausforderung (v0.27.0).
2. **v1.1 – Kommandant mit Talentbaum:** Sterne geben Talentpunkte. 3 Äste (Logistik, Industrie, Feuerkraft) mit je 4–5 Knoten, spürbar, aber fair. Jederzeit neu verteilbar. Neue Sterne auf alten Karten bringen neue Punkte.
3. **v1.2 – Neue Ketten und Türme:** Jede Kette bringt ein neues Puzzle (anderes Gut, andere Lieferlogik) und einen Turm mit eigener Rolle.
4. **v1.3 – Wiederspielwert:** Endlos mit Modifikatoren („Gegner schneller“, „Depots teurer“), Rekord je Karte und Schwierigkeit.
Prüffrage je Stufe: Will ich nach einer Karte sofort die nächste starten? Gibt es nach 2 Stunden noch neue Ziele?

| # | Punkt | Backlog |
|---|---|---|
| 1 | ✅ **Hauptmenü:** Neues Spiel, Weiterspielen, Kampagne, Schwierigkeit, Anleitung, Einstellungen. | SL-020 |
| 2 | ✅ **Kampagne mit 5 Karten:** Karten nacheinander freischalten, 3 Sterne je Karte (Sieg, Leben, Herausforderung). Jede Karte so lang, wie sie trägt, und mit genau einer neuen Idee. Endlos bleibt optional. ✅ (5 Karten seit v0.33.0.) | SL-020, SL-021, SL-033, SL-032 |
| 3 | ✅ **Gestaffeltes Lernen in der ersten Karte:** Kette → Netz/Depot → Forschung → Turm-Ausbau. Jede Freischaltung erklärt kurz, wozu sie dient und wann sie sich lohnt. | SL-022 |
| 4 | ✅ **Bau-Vorschläge für das Netz:** Beim Bauen zeigt das Spiel, wo ein Depot das Netz erweitert und welche Türme dann versorgt sind. Die Lieferwege eines Turms sind beim Antippen sichtbar. Das HQ ist als Zentrum erkennbar. | SL-020 (HQ), SL-023 |
| 5 | ✅ **Erfolg spürbar:** Bilanz nach der Welle, klare Ursache bei Niederlage (Grund und Stelle auf der Karte). | SL-024 |
| 6 | ✅ **Mehr Druck und Drama:** Bosse, Alarm, sichtbare Gefahr, wenn die Front bricht. ✅ (Front bricht seit v0.42.0.) | SL-025 |
| 7 | ✅ **Ausbau stärker als Neubau:** Jede Turmstufe sieht anders aus und bringt etwa +60–80 % Wirkung mit Spezialeffekt. Vorschau „Wirkung je Gold“ gegen Neubau, Bot-Test. Forschung als illustrierter Baum mit Icons (✅). | SL-026, SL-027 |
| 8 | ✅ **Grafik klar und minimal** (Richtung Mini Metro): Zustände am Objekt ablesbar, ruhige Karte, dezente Animationen. ✅ (Pfad mit leisen Pfeilen seit v0.43.0.) | in jedem Item, Abschluss SL-028 (Klarheits-Pass) |
| 9 | ✅ **Balance** per Bot-Simulation für alle Kampagnenkarten. ✅ Alle 5 Karten × 3 Schwierigkeiten gemessen (v0.37.0). | SL-021 (Bot-Tests je Karte), SL-029 |
| 10 | ✅ **Bauen sicher:** Vorschau mit Haken ✓, X-Knopf, kein Bau aus Versehen beim Scrollen. | SL-030 |

**Stand v0.43.0:** 10/10 erledigt. Offen vor der Meldung „v1.0-Kandidat“: Politur-Pass über alle 5 Karten (SL-029).

### 0.1 Hauptmenü (SL-020)

- Das Spiel startet immer im **Hauptmenü**. Hinter dem Menü zieht die Kamera langsam über die Karte des Spielstands. Die Partie steht still.
- **Weiterspielen:** nur sichtbar, wenn eine Partie läuft. Zeigt Karte, Welle und Schwierigkeit.
- **Neues Spiel:** startet die nächste Kampagnenkarte (die erste Karte ohne Sieg in der gewählten Schwierigkeit). Sind alle Karten gewonnen: die zuletzt gespielte Karte.
- **Kampagne:** Übersicht aller Karten in Reihenfolge, mit Schloss, Sternen und Rekord. Tippe eine freie Karte an, um sie zu starten.
- **Schwierigkeit:** Leicht / Normal / Eisern direkt im Hauptmenü. Die Wahl gilt für jede neue Partie und bleibt gespeichert.
- **Anleitung** und **Einstellungen** (Tipps, Tutorial neu starten, Spielstand exportieren/importieren, Entwickler-Anzeige).
- Das Menü ☰ im Spiel führt zurück ins Hauptmenü.

### 0.2 Kampagne: Freischaltung und Sterne

- Die Karten bilden eine feste Reihenfolge (`CONFIG.campaign.order`). Karte 1 ist immer frei.
- Eine Karte ist frei, wenn die Karte davor in **einer beliebigen** Schwierigkeit gewonnen ist. Gespielte Karten bleiben frei.
- **3 Sterne je Karte und Schwierigkeit** (nur bei Sieg, Werte in `CONFIG.campaign.stars`, Gesellschafter 2026-11-30):
  - ★ Sieg.
  - ★ Sieg mit mindestens 75 % der Start-Leben („wenig Leben verloren“).
  - ★ Sieg mit gehaltener **Herausforderung** der Karte (`campaign.challenge`, `src/sim/challenge.js`). Die Herausforderung ist eine Grenze für die ganze Partie
    (Arten: `maxBuilt` höchstens N Gebäude einer Art, `maxTier` kein Ausbau über Stufe N, `maxTowers` höchstens N Türme). Einmal verfehlt, bleibt sie verfehlt.
    Sie steht vor dem Start in der Kampagne, beim Start oben und als Stern mit Ring in der Ziel-Leiste. Bau-Schild und Ausbau-Fenster warnen vorher.
- Sterne aus verschiedenen Partien zählen zusammen (Leben-Stern in einer, Herausforderung in einer anderen). Der Endlos-Modus ändert die Sterne nicht.
  Alte Sterne (v0.14–v0.26, Zahl 1–3) bleiben vollständig erhalten.
- Jede Kampagnenkarte bringt höchstens 1–2 neue Systeme. Karte 1 lehrt die Grundlagen.
- **Kartenlänge (SL-021, `CONFIG.maps[id].campaign`):** Jede Karte hat eigene Wellen (Auswahl aus dem Wellengerüst mit 40 Wellen) und eigene Forschung.
  Die letzte Welle jeder Karte bringt einen Boss. Nach dem Sieg geht Endlos mit dem Gerüst weiter.
  - Karte 1 **Kohlental:** 14 Wellen, Gegner mit 100 % Lebenspunkten. Kette A, Netz, Forschung (ohne Ketten), Ausbau. Finale: Dampfkoloss. Herausforderung: Höchstens 4 Depots.
  - Karte 2 **Messingküste:** 15 Wellen, Gegner mit 110 % Lebenspunkten. Neu: Kette B, Kette C, Wartungshalle. Finale: 2 Dampfkolosse. Herausforderung: Höchstens 8 Armbrüste (Balance 2026-12-01).
  - Karte 3 **Kupferschlucht:** 15 Wellen, Gegner mit 105 % Lebenspunkten. Neu: Kette D und Tesla-Spule (nach Welle 1, mit Karte). Kette B und C bringt der Spieler mit. Kupfer liegt links, Kohle rechts vom HQ: Das Netz wächst in zwei Richtungen. Flieger und Schildträger kommen früh. Finale: Dampfkoloss mit Fliegern. Herausforderung: Höchstens 4 Armbrüste (Balance 2026-12-01).
  - Karte 4 **Rostfluss:** 15 Wellen, Gegner mit 115 % Lebenspunkten. Neu: der Fluss. Träger kommen nicht über Wasser, nur über die 2 Brücken (auch nicht über die Stege des Pfads). Das Netz endet am Ufer (`bridgesOnly`, `supplyClear` in `sim/map.js`). HQ und Wald liegen links, Erz und Kohle rechts vom Fluss, das Tor am rechten Ufer. Panzerkäfer kommen ab Welle 5. Karte „Fluss und Brücken“ mit dem ersten Depot. Kette B, C, D bringt der Spieler mit. Finale: 2 Dampfkolosse. Herausforderung: Höchstens 4 Depots (Balance 2026-12-01).
  - Karte 5 **Eisenkessel** (Finale): 15 Wellen, Gegner mit 90 % Lebenspunkten. Neu: zwei Fronten (`fronts` in `CONFIG.maps`, je Front ein eigenes Tor, `gatesOf` und `exitRoute` in `sim/map.js`). Jede Welle teilt sich auf beide Fronten. Die inneren Pfade laufen am HQ vorbei, ein Turm daneben trifft beide Fronten. Erz hinter der Nordfront, Kohle hinter der Südfront. Karte „Zwei Fronten“ mit der ersten Armbrust. Finale: 2 Dampfkolosse und der Eiserne Leviathan. Herausforderung: Höchstens 8 Türme (Balance 2026-12-01: 16 band nicht).
- **Gestaffeltes Lernen (SL-022, `campaign.learn`):** Im Kohlental öffnen sich die Systeme nacheinander: Depot nach der ersten Armbrust,
  Labor und Forschung nach Welle 2, Turm-Ausbau nach Welle 4. Jede Freischaltung zeigt eine Karte (Wozu? Wann lohnt es sich?).
- Spielstände von vor v0.15 behalten ihre Regeln: 40 Wellen und alle Forschung („klassisch“).

### 0.3 Entwurf: Kommandant mit Talentbaum (v1.1, CEO-Auftrag 2026-12-01)

> **Status: freigegeben (CEO, 02.12.).** Umgesetzt: Regeln in v0.74.0, Bildschirm „Kommandant“ in v0.75.0. Werte = Startwerte, Feinschliff nach Messung.

**Idee:** Sterne aus der Kampagne werden zu **Talentpunkten (TP)**. Der Kommandant verteilt sie auf einen Baum mit 3 Ästen.
Ein Talent macht eine Spielweise stärker, ersetzt aber nie den Nachschub. Die Kampagne bleibt ohne Talente schaffbar.

**Regeln**
- 1 Stern = 1 TP. Alle Sterne zählen: 5 Karten × 3 Sterne × 3 Schwierigkeiten = höchstens 45 TP.
- 3 Äste mit je 5 Knoten. Ein Knoten braucht den Knoten darüber im selben Ast. Kosten je Ast: 1, 2, 2, 3, 4 TP (12 TP je Ast, 36 TP für alle Knoten).
  Nach der Kampagne auf Normal (etwa 10–15 TP) hast du einen Ast ganz oder zwei Äste halb. Das ist die Entscheidung.
- **Neu verteilen:** jederzeit im Hauptmenü, ohne Kosten. Eine laufende Partie behält die Talente von ihrem Start.
- Talente gelten in Kampagne und Endlos. Sterne und Herausforderungen bleiben gleich.

**Äste und Knoten** (Werte als Startwerte, Balance per Bot)

| Ast | Knoten (TP) | Wirkung |
|---|---|---|
| **Logistik** | 1. Flinke Träger (1) | Träger laufen 15 % schneller. |
| | 2. Weites Netz (2) | HQ und Depots: Radius +0,5 Felder. |
| | 3. Volle Türme (2) | Ein neuer Turm startet mit vollem Lager. |
| | 4. Großer Umschlag (3) | Durchsatz von HQ und Depots +25 %. |
| | 5. Feldbahn (4) | Ein Träger bringt 2 Güter je Fahrt. Depots kosten 20 % mehr Gold. |
| **Industrie** | 1. Startkapital (1) | Du startest mit 40 Gold mehr. |
| | 2. Gute Werkzeuge (2) | Alle Fabriken arbeiten 10 % schneller. |
| | 3. Günstige Rohstoffe (2) | Sägewerk, Erzmine, Zeche, Ölpumpe und Kupfermine kosten 15 % weniger Gold. |
| | 4. Feldlabor (3) | Das Labor macht 20 % mehr FP. |
| | 5. Voller Rückbau (4) | Abriss gibt den vollen Preis zurück (sonst 70 %). Du kannst dein Netz ohne Verlust umbauen. |
| **Feuerkraft** | 1. Drill (1) | Alle Türme machen 5 % mehr Schaden. |
| | 2. Größere Magazine (2) | Türme speichern 25 % mehr Munition. |
| | 3. Scharfe Augen (2) | Alle Türme: Reichweite +0,3 Felder. |
| | 4. Günstiger Ausbau (3) | Turm-Ausbau kostet 10 % weniger Gold. |
| | 5. Ersatzmagazin (4) | Ein leerer Turm schießt einmal je Welle noch 5 Schuss ohne Nachschub. |

**Echte Entscheidungen**
- Logistik hilft bei großen Netzen und weiten Wegen (Rostfluss, Eisenkessel). Industrie hilft beim schnellen Aufbau. Feuerkraft hilft bei knappen Herausforderungen („Höchstens 8 Türme“).
- Die letzten Knoten haben einen Preis oder eine Grenze: Feldbahn macht Depots teurer, das Ersatzmagazin wirkt nur einmal je Welle.

**Darstellung**
- Knopf **„Kommandant“** im Hauptmenü mit „N TP frei“. Das Fenster zeigt 3 Spalten (Ast = Spalte), Knoten als Icons mit Linien, gesperrte Knoten grau mit Schloss.
- Jeder Knoten zeigt Kosten und Wirkung als Vorher/Nachher-Zahl (z. B. „Radius 3 → 3,5 Felder“). Oben steht „TP: 7 von 12 verteilt“ und der Knopf „Neu verteilen“.
- Woher TP kommen: Unter jeder Karte in der Kampagne steht „+1 TP“ an jedem freien Stern.

**Technik (für die Umsetzung)**
- Werte in `CONFIG.commander` (Äste, Knoten, Kosten, Wirkung). Meta-Speicher `meta.talents`.
- Beim Partiestart kopiert das Spiel die Talente in `state.talents`. Die Simulation liest nur `state.talents` (deterministisch, testbar). `SAVE_VERSION` + 1, Migration: alte Spielstände ohne Talente.
- Tests: Jeder Knoten wirkt (Vorher/Nachher). Die Kampagne bleibt ohne Talente gewinnbar (Hauptbots unverändert). Mit allen 36 TP verliert der passive Bot weiter bis Welle 5 (Kohlental und Eisenkessel), und ein Bot mit nur einer Front verliert Eisenkessel weiter: Talente ersetzen den Nachschub nicht.
  *Messung v0.74.0:* „Hauptbot höchstens 5 ♥ mehr auf Eisern“ ist kein stabiles Maß. Die Hauptbots verlieren auf Eisern nur an 1–2 knappen Stellen; schon ein einzelner Knoten (z. B. Ersatzmagazin mit 3 Schuss) schließt sie (Eisenkessel 3 → 10 ♥), auch mit halbierten Werten. Darum gelten die Startwerte der Tabelle; der Balance-Agent misst die Wirkung je Ast mit eigenen Bots.

## 1. Pitch

**Steampunk-Tower-Defense mit Nachschub.** Deine Dampfgeschütze feuern nur, solange deine Fabriken sie beliefern.
Sägewerk → Bolzenwerkstatt → Repetier-Armbrust. Erz + Kohle → Schmelze → Gießerei → Dampfmörser.
Bricht die Versorgung, verstummt die Front.

**Vorbilder:** Bloons TD 6 (Upgrade-Pfade, Wellenrhythmus, „Welle früher rufen“), Kingdom Rush (Lesbarkeit),
Factorio light (Ketten), Mini Metro / Thronefall (flacher Minimalismus).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **20–30 Minuten** pro Kampagnenkarte (v1.0, vorher 45–90), jederzeit pausierbar, Autosave |
| Setting | **Industrie / Steampunk** – Messing, Kupfer, Dampf, Zahnräder |
| Logistik | **Depot-Radius** – alles im Netz wird automatisch versorgt |
| Gegnerpfad | **Fester Pfad** (Gegner laufen einen vorgegebenen Weg) |
| Tempo | **Bauphase + Welle**, „Welle früher rufen“ bringt Bonusgold |
| Progression | **Upgrade-Bäume im Spiel** (Turm-Pfade + Technologiebaum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach**, alles per Canvas gezeichnet |

## 3. Kern-Loop

1. **Bauphase** (Zeit läuft nicht): Rohstoffgebäude auf Rohstofffelder, Verarbeiter, Depots, Türme am Pfad, Upgrades, Forschung.
2. **Welle** (Zeit läuft, 1×/2×/3×, Pause jederzeit): Gegner laufen den Pfad. Produktion und Transport laufen weiter,
   Türme verbrauchen Munition. Der Spieler kann auch während der Welle bauen und upgraden.
3. **Welle vorbei** → Bauphase. Der Spieler kann die nächste Welle auch **früher rufen**: Bonusgold proportional zur verbleibenden Bauzeit-Ersparnis
   (Basis: 10 % des Wellenwerts + 1 Gold je verbleibender Sekunde des laufenden Wellentimers – genaue Werte in `config.js`).
4. **40 Wellen** pro Karte (+ Boss in Welle 20 und 40). Sieg nach Welle 40, Niederlage bei 0 Leben.
   **v1.0:** Kampagnenkarten haben weniger Wellen (Ziel 20–30 Minuten, Zahl je Karte in `config.js`, siehe SL-021).
5. Nach dem Sieg optional **Endlos-Modus** auf derselben Karte (Highscore = erreichte Welle).

## 4. Logistik: Depot-Netz

- **Hauptquartier (HQ)** steht fest auf der Karte: Startdepot, Lager, Radius 4 Felder.
- **Depot** (baubar): Radius 3 Felder, muss **innerhalb des Radius** eines bestehenden Netz-Depots stehen → das Netz wächst wie ein Pilzgeflecht.
- **Netzregel:** Gebäude gehören zum Netz, wenn sie im Radius irgendeines verbundenen Depots stehen. Bauen außerhalb des Netzes ist nicht möglich.
- **Transport:** Güter wandern von Erzeugern über das Netz zu Verbrauchern. Sichtbar als **kleine farbige Punkte** (Lieferdrohnen/Karren),
  die von Gebäude zu Depot zu Gebäude fliegen. Jedes Depot hat einen **Durchsatz** (Güter pro Sekunde); ist er ausgelastet, stauen sich Güter → Engpass.
- **Verteilung:** Verbraucher fordern an, wenn ihr Eingangslager unter 50 % fällt; Priorität: Türme > Verarbeiter > Labor.
  Der Spieler kann pro Turm die **Priorität** auf „hoch“ stellen (z. B. an der Hauptfront).
- **Lager:** Das HQ puffert Güter (Kapazität 200 je Gut). Depot-Upgrade „Lagerhaus“ erhöht die Kapazität.
- **Depot-Stufen:** I (Radius 3, 4 Güter/s) → II (Radius 4, 8/s) → III (Radius 5, 14/s).

## 5. Rohstoffe und Ketten

Rohstofffelder sind auf der Karte fest platziert (Wald, Erzader, Kohleflöz, Ölquelle, Kupferader).

| Kette | Rohstoff → Zwischenprodukt → Munition | Turm |
|---|---|---|
| **A: Bolzen** (Start) | Holz (Sägewerk) → **Bolzen** (Bolzenwerkstatt, 1 Holz → 3 Bolzen) | Repetier-Armbrust |
| **B: Granaten** | Erz (Mine) + Kohle (Zeche) → **Eisen** (Schmelze, 1+1 → 1) → **Granaten** (Gießerei, 1 Eisen → 2 Granaten) | Dampfmörser |
| **C: Brandöl** | Öl (Pumpe) → **Brandöl** (Raffinerie, 1 → 4) | Flammenwerfer |
| **D: Spulen** | Kupfer (Mine) + Kohle → **Spulen** (Wickelei, 1+1 → 1) | Tesla-Spule (verbraucht 1 Spule pro 6 Entladungen) |

Freischaltung der Ketten B–D über den **Technologiebaum** (Abschnitt 8). Kohle wird von B und D gebraucht → gewollte Konkurrenz um Kohle.

## 6. Türme

Jeder Turm hat **2 Upgrade-Pfade à 3 Stufen** (Bloons-Regel: nur **ein** Pfad darf über Stufe 2 hinaus, der andere maximal Stufe 2).
Stufe 3 braucht die Forschung „Meisterstufe“ und gibt es nur in Klassisch. In der Kampagne endet jeder Pfad bei Stufe 2 (Balance 2026-12-01: Gold reicht dort nicht für Stufe 3).
Höhere Stufen kosten Gold **und** erhöhen den Munitionsverbrauch oder brauchen ein besseres Gut.

| Turm | Rolle | Pfad 1 | Pfad 2 |
|---|---|---|---|
| **Repetier-Armbrust** | schnell, Einzelziel, billig | *Präzision:* Reichweite → durchschlagende Bolzen → Scharfschütze (riesige Reichweite, hoher Schaden) | *Kadenz:* Doppelmagazin → Dreifachlauf → Bolzenhagel (Mehrfachziele) |
| **Dampfmörser** | Flächenschaden, langsam, kann nicht nah | *Sprengkraft:* größerer Radius → Splittergranaten → Großkaliber (Schaden ×3, Bosskiller) | *Taktik:* Rauchgranaten (verlangsamen) → Haftminen auf dem Pfad → Sperrfeuer |
| **Flammenwerfer** | kurze Reichweite, Schaden über Zeit, gegen Schwärme | *Glut:* längeres Brennen → brennende Pfütze auf dem Pfad → Inferno | *Druck:* Reichweite → Panzerbrechend (ignoriert Rüstung) → Feuerwalze |
| **Tesla-Spule** | Kettenblitz, zerstört Schilde | *Kette:* +2 Sprünge → +4 Sprünge → Gewitterturm | *Überladung:* Betäubung → Schildbrecher (doppelter Schaden an Schilden) → Überlast-Puls (Flächen-EMP) |

Zusatzgebäude: **Signalturm** (Support, Reichweite +15 % für Türme im Umkreis) und **Wartungshalle** (siehe unten).

### Wartungshalle (SL-014, ersetzt die geplante „Reparaturwerkstatt“)

**Entscheidung:** Gegner beschädigen keine Türme. Ein Reparatursystem wäre Pflege ohne Entscheidung (Klickorgie)
und würde das Balancing aller 40 Wellen verschieben. Die Halle wirkt stattdessen auf den Nachschub: Sie tauscht Eisen gegen Feuerkraft oder gegen Munition.

| Regel | Wert (in `config.js`) |
|---|---|
| Freischaltung | Forschung **„Wartung“** (Logistik, 60 FP, braucht „Kette B“) |
| Kosten | 60 Gold, Reiter „Türme“ |
| Umkreis | 3 Felder. Ein Turm bekommt nur die Wartung der **nächsten** Halle im Netz. Mehrere Hallen addieren sich nicht. |
| Gut | **Eisen** (Eingang 4). 1 Eisen reicht für 30 s Wellenzeit. Die Halle verbraucht nur Eisen, wenn eine Welle läuft und ein Turm im Umkreis steht. |
| Modus **Schnellfeuer** | +25 % Feuerrate. Jeder Schuss braucht 20 % weniger Munition, die Munition pro Minute bleibt gleich. |
| Modus **Sparbetrieb** | −30 % Munition pro Schuss. Die Feuerrate bleibt gleich. |
| Nachschub-Rang | wie Fabriken: nach Türmen, vor Laboren |

**Gegenspieler:** Die Gießerei und das Labor brauchen dasselbe Eisen. Jedes Eisen für die Halle fehlt dem Dampfmörser.
**Die Entscheidung:** Fehlen der Front Bolzen, wähle Sparbetrieb. Hat die Front genug Munition, aber zu wenig Feuerkraft, wähle Schnellfeuer.
Ohne Eisen wirkt die Halle nicht (Anzeige „Wartet auf Eisen“).

Jeder Turm zeigt: **Munitionsbalken** (rot blinkend bei leer), Reichweitenkreis bei Auswahl, Zielmodus (Erster / Letzter / Stärkster / Nächster).

## 7. Gegner (Steampunk-Automaten und Kreaturen)

| Gegner | Eigenschaft | Konter |
|---|---|---|
| **Läufer** | Standard | alles |
| **Schwarm** | viele kleine, schnell | Flammenwerfer, Bolzenhagel |
| **Panzerkäfer** | Rüstung (−X Schaden pro Treffer) | Mörser, Panzerbrechend |
| **Schildträger** | Energieschild absorbiert die ersten Y Schaden | Tesla |
| **Flieger** | fliegt (Mörser treffen nicht) | Armbrust, Tesla |
| **Heiler** | heilt Gegner im Umkreis | Fokus-Feuer, Scharfschütze |
| **Boss: Dampfkoloss** (Welle 20) / **Eiserner Leviathan** (Welle 40) | riesig, gepanzert, gibt beim Tod Schwarm frei | Kombination |

Die Wellen sind in `config.js` als Daten definiert (Typ, Anzahl, Abstand, Skalierung). Am Anfang jeder Bauphase zeigt eine **Wellenvorschau**
die Gegnertypen der nächsten Welle als Icons.

## 8. Technologiebaum (innerhalb der Partie)

- **Labor** (Gebäude) wandelt Güter in **Forschungspunkte (FP)** um (verbraucht z. B. Bolzen, Eisen, Brandöl, Spulen – höhere Güter = mehr FP).
- Drei Äste mit je 5–6 Knoten, Knoten kosten FP und setzen Vorgänger voraus:
  - **Industrie:** Kette B → Kette C → Kette D, schnellere Produktion, Doppelschicht (+25 % Output).
  - **Logistik:** Depot II, Depot III, Lagerhaus, Wartung (Wartungshalle, braucht Kette B), Express-Drohnen (+Durchsatz), Prioritätsrouten.
  - **Feuerkraft:** Stufe-3-Upgrades freischalten, Signalturm, Sparmunition (−20 % Verbrauch), Notreserve (Türme speichern mehr Munition).
- Die Wahl des Asts ist eine echte Entscheidung: Wer früh Ketten freischaltet, hat schwächere Logistik und umgekehrt.

## 9. Wirtschaft

- **Gold:** Startkapital, Gold pro Kill, Wellenbonus am Ende jeder Welle, Bonus für früheres Rufen.
- **Kosten:** Gebäude und Upgrades kosten Gold. Abriss gibt 70 % zurück.
- **Kein Zins, kein Passiveinkommen** außer Wellenbonus – Gold kommt aus dem Kampf, Güter aus der Industrie.
- Ziel: Der Spieler soll ständig zwischen „mehr Industrie“ und „mehr Türme“ abwägen.

## 10. Karten

- **Karte 1 „Kohlental“** (v0.1–v0.9): langer S-Pfad, viel Wald nahe HQ, Erz/Kohle in der Mitte, Öl und Kupfer am Rand (Netz muss wachsen).
- **Karte 2 „Messingküste“** (Release-Kandidat): zwei Pfade, die sich vereinen; knappe Kohle.
- Karte 3 + Schwierigkeitsgrade (Leicht / Normal / Eisern) für v1.0.
- **v1.0:** Die Karten bilden eine Kampagne (Abschnitt 0.2).
- **Kapitel II „Küste und Gebirge“ (Karten 6–10):** Karten 6 und 7 baut Codex (`src/maps-chapter2.js`), Karten 8–10 der SL-Lead (`src/maps-chapter2b.js`, CEO 04.12.).
  - **Karte 8 „Ausgeschöpft“** (v0.106.0, Probe): **versiegende Vorkommen.** Jedes Rohstofffeld hat einen Vorrat (`deplete` je Feld-Art × Felder, `src/sim/reserves.js`). Kleine Wälder am HQ sind etwa in Welle 4–6 leer, große Felder liegen weit draußen. Das Netz muss wandern. Leere Werke stehen still (graues Abzeichen, Feld grau); Abriss gibt wie überall 70 % zurück (keine Sonderregel: eine Regel weniger zu lernen). Herausforderung: höchstens 4 Sägewerke gleichzeitig. Bot-Messung: passiv verliert (W3), wer am HQ bleibt, verliert (W8), wer wandert, gewinnt (Normal 25,7 Min., 13 ♥; Leicht 22,0 Min.).
  - **Karte 9 „Vorposten“** (v0.107.0, Probe): **zweites HQ.** Ein kleiner Vorposten (`CONFIG.buildings.hq.outpost`: Radius 3, Durchsatz 4, Lager 80, 20 Bolzen) steht im Osten zwischen den zwei mittleren Pfaden; die Gegner kommen zuerst an ihm vorbei. Er wächst wie ein Depot (Stufe II/III). Erz liegt nur am HQ, Kohle nur am Vorposten. Entscheidung: zwei Netze getrennt (nur Armbrüste) oder mit 4–5 Depots verbinden (Granaten, Mörser). Bot-Messung Normal: getrennt gewinnt knapp (3 ♥), verbunden klar (13 ♥, 25 Min.); passiv verliert (W3). Herausforderung: höchstens 4 Depots – das geht nur mit „Depot II“.
  - **Karte 10 „Hafenfestung“:** Finale II mit drei Fronten.
- **Kapitel III „Winterfront“ (Karten 11–15, Biom `winter`, `src/maps-chapter3.js`):**
  - **Karte 11 „Frostsee“** (v0.139.0, Probe): **Kette F und Flak.** Luftwellen: Flieger in dichten Schwärmen, ab Welle 6 Luftschiffe (Panzerung 3, kosten 2 ♥). Die Gasbohrung steht nur am Eis (See unter dem mittleren Pfad, Teich rechts). Flakwerk: 1 Gas + 1 Eisen → 4 Schrapnell. Die Flak trifft nur Flieger, aber alle im Sprengradius (1,1 Felder, Durchschlag 2). Entscheidung: Eisen für Mörser (Boden) oder Flak (Luft); Armbrüste allein gewinnen auch, verlieren aber viel mehr ♥ an Flieger. Herausforderung: höchstens 6 Armbrüste. Bot-Messung Normal: passiv verliert (W3), mit Flak 16 ♥ (24,8 Min.), ohne Flak 8 ♥.
- Kartengröße ca. 40×26 Felder à 48 px; Kamera mit Pan und Zoom, Startansicht zeigt HQ und Pfadanfang.

## 11. Bedienung (iPad)

- **Bauleiste unten** (große Icons, Kategorie-Tabs: Rohstoffe, Verarbeitung, Türme, Logistik). Gebäude antippen → antippen auf Karte = platzieren.
  Gültige Felder werden hervorgehoben, Netzradius wird beim Platzieren angezeigt.
- Gebäude antippen → **Infopanel** rechts: Status („Wartet auf Kohle“), Ein-/Ausgang pro Minute, Upgrades, Priorität, Abriss.
- **Oben:** Gold, Leben, Welle x/40, FP, Geschwindigkeit, Menü. **Unten rechts:** großer Button „Welle starten / früher rufen (+N Gold)“.
- **Overlay-Schalter:** Netz-Ansicht (Radien, Durchsatz-Auslastung pro Depot als Farbe: grün/gelb/rot).
- Long-Press auf Gebäude = Schnell-Info.

## 12. Look & Feel

Flach und minimalistisch: dunkles Grünbraun als Boden, **Messing (#d4a24c)**, **Kupfer (#c8743c)**, **Dampfweiß**, Rohstofffelder als klare Muster.
Gebäude als einfache geometrische Silhouetten mit Zahnrad-/Schornstein-Akzenten, kleine Dampfwolken bei Produktion.
Güterpunkte in Warenfarben (Holz braun, Bolzen hellbraun, Eisen grau, Granaten dunkelgrau, Öl schwarz, Brandöl orange, Spulen kupfer).
Sound: gestrichen (Gesellschafter, 2026-11-29). Das Spiel bleibt stumm.

## 13. Definition „fast serienreif“ (v0.9, Ziel nach ~2 Tagen)

> Erreicht mit v0.10. Die Definition für v1.0 steht in Abschnitt 0.

- Karte 1 komplett spielbar über 40 Wellen inkl. 2 Bossen, Dauer 45–90 Minuten.
- Alle 4 Ketten, 4 Türme mit vollständigen Pfaden, Signalturm, Labor + Technologiebaum.
- Alle 7 Gegnertypen, Wellenvorschau, Welle früher rufen.
- Netz-Overlay, Infopanels, Munitions- und Engpass-Warnungen.
- Kurzes Tutorial (erste 3 Wellen mit Hinweisen), Statistik-Endscreen.
- Balancing per Bot-Simulation abgesichert: Ein passiver Bot verliert früh, ein solider Bot gewinnt knapp auf „Normal“.
- Keine Fehler im Smoke-Test, 60 FPS bei voller Karte, Spielstand übersteht Neustart.

## 14. Nicht-Ziele

Förderbänder, freies Straßenbauen, Multiplayer, In-App-Käufe, Meta-Progression zwischen Partien (ggf. nach v1.0).
