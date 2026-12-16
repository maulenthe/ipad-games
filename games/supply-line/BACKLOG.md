# Supply Line – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Pro Session **ein** Item fertig und rund (Akzeptanzkriterien erfüllt, Tests grün).
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie). Die Spezifikation steht in `VISION.md` – sie ist verbindlich.

**Ziel: v1.0** nach der Checkliste in `VISION.md` Abschnitt 0 (Gesellschafter, 2026-11-29). Zielbild: 4–6 Tage.
**Fahrplan danach** (Gesellschafter, 2026-11-30): v1.1 Kommandant mit Talentbaum → v1.2 neue Ketten und Türme → v1.3 Endlos mit Modifikatoren. Siehe „Später“.
Baue keine neuen Systeme außerhalb der Checkliste. Jede Version bringt etwas für das **Spielgefühl** und etwas für die **Grafik**.

## Jetzt

> **Nächstes Item:** Feature-Runde abwarten. Ab 17.12. (CSO-Sperre für neue Rat- und Vorschau-Zeilen endet mit dem 16.12.): BACKLOG-Idee „Ein Plan mit Preis“ (Gold-Plan, Flak-Plan, Alles planen) als Probe auf genau einer Karte. Bis dahin keine neue Regel, keine neue Probe (Kurs-Kasten: Ideen gehen über die Feature-Runde). „★ als Tausch“ eingefroren auf Frostsee (CEO 15.12.). Kurs (2) „länger“ erfüllt (I 14–18, II 21–24, III 25–28); Kurs (3) gemessen (HQ- und Depot-Weiche passen auf keine weitere Karte).
> **v0.359.7 – QA-SOFORT 16.12. (Gletscher W20/W21):** Flieger bleiben die Ursache, wenn ein anderes Gut als Schrapnell knapp ist (`airAmmo` in `supplypreview.js`; Gießerei gemessen −11 ♥, 2 Flak −2 ♥). „✓ hält“ mit leeren Türmen nennt die Bedingung zuerst. **v0.359.9:** Auch bei „N von 16 ♥ bleiben“ steht die Bedingung vorne, wenn früh rufen mehr kostet (`cond` aus `callForecast`, `previewview.js condLine`). **v0.359.10:** Neben „Flak ›“/„Mine ›“ kein Gold-Rat mehr (QA-Spaß 16.12. (3)). **v0.359.12:** Nach einem Bau ist die alte Prognose grau („rechnet neu …“, kein Knopf), der Wellen-Knopf wartet auf den neuen Preis (`fc.shownKey`/`cn.key` in `forecastrun.js`, Gate-Schlüssel in `callGate`; Test `forecast-busy.test.js`).
> **v0.360.0/.1 – ART AI „Das Netz fährt Linie“:** `src/waypath.js` (`wayLine`: Depot↔Depot/HQ gerade, sonst `wayPath` 45° am Knoten + Bogen; Bogen nie über Wasser), `wayview.js` zeichnet Wege und Träger darauf. v0.360.1: geknickte Depot-Links gemessen und verworfen – Saboteure der Polarnacht kappten dann den Vorposten-Link, `BRIDGE_P` 7 ♥ → L22. Offen: Parallelen (AI Schritt 2) erst nach Art-Prüfung.
> **v0.359.8 – D3 Leistung, Scheibe 3:** Fester Körper von Läufer, Schildträger, Schwarm, Käfer, Flieger und Heiler als Stempel (`drawStill` in `enemyview.js`, `stampsOn` in `enemypass.js`); Beine, Schlüssel, Flügel, Propeller, Treffer-Blitz bleiben Vektoren in gleicher Reihenfolge. Taumelnde Flieger, Bosse, Luftschiff, Netz-Gegner, Icons: Vektoren. Eisenkessel W15 Zoom 1: Gegner 2,5 → 1,3 ms, Bild 9,9 → 8,2 ms. Test `enemy-stamp.test.js` (Stempel enthält den ganzen Körper). Stufen messen: `__m`-Marken lokal in `draw()` setzen (`tests/d3-stage-times.mjs`).
> **D3 Scheibe 4 gemessen, nicht gebaut (16.12.):** Gebäude ≈ 4,7 ms (Eisenkessel W15, DPR 2, Zoom 1; Stufen-Marken). Je Teil (mit Flush je Gebäude): Figur 2,6 ms (8 Armbrüste 0,9, 4 Mörser 0,5, 2 Depots 0,3, HQ 0,3, 4 Sägewerke 0,3), Schatten 0,4, Rest < 0,2. Versucht: (a) gedrehter Stempel für Armbrust- und Mörser-Kopf → 4,66 → 4,88 ms (kein Gewinn), (b) Stempel auf ihren gemalten Rand zuschneiden → kein Gewinn (das Leuchten füllt den Rand). Kleinerer Rand (`STAMP_OVER` 0,25 → 0,02) spart ≈ 1 ms, schneidet aber Leuchten ab. Bild 8–9,5 ms im Container (Budget 16,7). **D3 ruht bis zu einer iPad-Messung** (Safari rastert anders als Chromium im Container).
> **v0.359.0 – ART AH Salzgarten** (Art 15.12., Salzküste): `src/saltview.js` im Gelände-Cache – Hauptdamm mit Schleuse, 6 flache Becken (L* 54 → 92), Kruste mit Rissen und 3 Kegeln, Nacht-Abdunkelung; Glitzer nur in Becken 1–2, Kähne nur im Kanal (`seaview.js`). Lage `saltGarden` in `maps-chapter2.js`, Werte `THEME.saltGarden`, Test `salt-garden.test.js`, Bild `tests/shot-day.mjs salz de 10 salzkueste 0.9`. **Offen:** Prüfung AH (1) durch QA.
> **Gemessen, nicht gebaut (v0.351.0):** HQ mit Weiche auf Polarnacht (`tests/polar-ways-try.mjs`): Brücke 7 ♥ → Leitstelle 5, Zeughaus 11; Eisern mit Zeughaus 1 ♥ statt L22. Aber das Gold im HQ ersetzt Stufe 3 und Feuer: `polarnacht.test.js` (Meisterstufe, Feuer am Osttor), `brood.test.js`, `finale.test.js` brechen. Depot-Weiche dort: Brücke 2–3 ♥. Polarnacht bleibt ohne Weichen.
> **Offen danach:** Kette C mit gefrorenem Öl auf Nordlager/Gletscher erst prüfen, wenn Feuer dort im Marsch etwas ändert (heute nicht in der Polarnacht). Frostsee-Finale: Plan bräuchte Nachschub statt Türme (`emptyCause` leer).
> **Proben offen:** „Werk mit Weiche“ (fällt bei QA ≤ 5/10). **Eingefroren:** „★ als Tausch“ (nur Frostsee, `swapTrialStart`/`swapPreview`; CEO 15.12.), „Die Tasche wird leer“ (nur Gletscher, `deplete.ore`; CEO 15.12.; QA neu 6/10, Verständlichkeit 8/10 – bleibt eingefroren).
> **Regeln:** Code-Atlas am Ziel – keine Datei über 1.500 Zeilen (`main.js` 1.434, `ui.js` 1.405 seit v0.359.11: Meldung in `toastview.js`; `code-size.test.js`), Neues in eigene Dateien. Messwerkzeuge: `tests/finale-try.mjs`, `tests/callnow-try.mjs`, `tests/glacier-mid-try.mjs`, `tests/polar-ways-try.mjs`.
> Ältere Stand-Notizen: Git-Historie von `BACKLOG.md` und `BACKLOG_ARCHIV.md`.

## Später

- **v1.1 Kommandant mit Talentbaum:** Sterne geben Talentpunkte. 3 Äste (Logistik, Industrie, Feuerkraft), je 4–5 Knoten, spürbare, aber faire Boni. Jederzeit neu verteilbar. Neue Sterne auf alten Karten bringen neue Punkte (Grundlage: `meta.stars` mit Sieg, Leben, Herausforderung je Karte und Schwierigkeit).
- **v1.2 Neue Ketten und Türme:** Jede Kette bringt ein neues Puzzle (anderes Gut, andere Lieferlogik) und einen Turm mit eigener Rolle.
- **v1.3 Wiederspielwert:** Endlos mit Modifikatoren („Gegner schneller“, „Depots teurer“), Rekord je Karte und Schwierigkeit.

## Ideen

- [ ] (SL-Lead, 16.12., Balance 16.12. „Endlos: Gold ist nicht die Grenze“) **Kriegsanleihe mit neuem Plus:** Im Endlos bringen „+400 Gold“ nichts, und „−30 % Wellengold“ kostet nichts (Eisenkessel L58 mit und ohne Minus, `BALANCE.md`). Ein Plus für Nachschub oder Platz und ein Minus, das zählt; Lange Schicht prüfen (Minus kostet auch nichts). Design-Frage für die Feature-Runde.
- [ ] (SL-Lead, 16.12., aus QA-Spaß 15./16.12. Gletscher W20 und Vorposten W22, je 6/10) **Ein Plan mit Preis („Flak-Plan“, „Alles planen ›“, „Gold-Plan ab W16“ – eine Probe):** Die Vorschau nennt die ganze Antwort vor der Welle mit Preis und Ergebnis, z. B. „Mine + 4 Flak · 400 Gold → hält“; ein Tipp setzt alle Geister wie der Kettenplan (heute: viermal „Flak ›“, die Anzahl erfährt der Spieler erst danach). Eine Zeile mit zwei Wegen nur, wenn der billigere Weg Gold für später lässt, das zählt: **auf dem Gletscher nicht** (Balance 16.12., `airstarve.test.js`: Mine + 4 Flak W20–W22 ohne Verlust, Mine + 2 Flak ≤ 14 ♥, ohne Ausbau fällt jede Linie W22 – dort nur der volle Weg). Zwei Wege zuerst auf einer Karte mit Boss am Boden messen (Vorposten: Endfenster kennt den Gold-Plan schon). Neue Vorschau-Zeile → Probe auf genau einer Karte, frühestens 17.12., über die Feature-Runde.
- [ ] (SL-Lead, 15.12., aus QA-Spaß 15.12. „Die Stange ist ein Knopf“ 6/10) **Zwei Wege an den Stangen:** Die Stange zeigt nur den Weg über das Eis, nie den am Rand (Saboteure, kürzer). Wird die Tasche leer, pulsiert ein frischer Wimpel bis zur Nordader, und „Erz fehlt“ in der Vorschau endet mit „→ tippe auf eine Stange (80 Gold zur Nordader)“. Neue Rat-Zeile → erst nach 16.12. und nur, wenn „Die Tasche wird leer“ nicht mehr eingefroren ist.
- **Finale-Weg „Nachschub + Ausbau“ (SL-Lead 14.12., QA-Idee Eisgang):** Bringt der Nachschub-Weg allein keinen Sieg, rechnet der Ausblick den Rest des Golds als Ausbau auf der Nachschub-Kopie (Eisgang W23: Bolzen-Kette + Ausbau hält mit 5 ♥, jeder Weg allein fällt W26).

- [ ] (SL-Lead, 14.12., Messung v0.343.0) **Weiche II mit eigenem Ziel statt größerer Zahl:** Feldwerkstatt, Fernversorgung und Exerzierplatz ändern auf 14 Karten nie ein Ergebnis (spät, und Schaden zählt nicht, solange Munition die Grenze ist). Vorschlag als Probe: Die Weiche II wirkt auf die Munition – „Exerzierplatz: Türme treffen mit dem ersten Schuss nach dem Nachladen doppelt“ gegen „Notmunition“; Feldwerkstatt senkt den Preis der Meisterstufe. Erst nach Feature-Runde.
- [ ] (SL-Lead, 14.12., aus QA-Spaß 14.12. „★ als Tausch“ 6/10) **★ umsetzen kostet Zeit:** Das Werk rüstet nach dem Wechsel eine halbe Bauphase um und liefert so lange nichts; die ★-Zeile nennt den Preis („umsetzen: Flakwerk 15 s still“). Dann ist der Wechsel in W20/W21 eine Wahl, kein Hinweis. Neue Regel = nur in der Probe „★ als Tausch“ (Frostsee), nach dem Spaß-Tor.
- [ ] (SL-Lead, 14.12., SL 1.1 Punkt 5 „Forschung strukturieren“) **Forschung mit Ebenen früh/mitte/spät braucht zuerst FP.** Gemessen: `FLAK_F` auf dem Frostsee hat nach 21 Wellen 6 Knoten (chainB, chainF, depot2, ammoEff, doubleShift, reserve) und nie mehr als 114 FP, keine Weiche – aber 1.812 Gold frei. Vorschlag als Probe auf einer Karte ohne laufende Probe (Nordlager): späte Ebene mit einer Weiche je Ast (Gold-Senke, z. B. „Labor kauft FP für Gold“ oder Knoten mit Gold-Preis ab W15). Erst nach Feature-Runde.
- **Spätwellen-Rat bei viel Gold** (Codex 11.12., CEO 13.12.): Droht eine Niederlage und liegt viel Gold ungenutzt, nennt das Spiel einen konkret baubaren oder ausbaubaren Turm. Beleg: Bergpass-Bot ohne Ausbau fällt W20 mit 733 Gold, der wachsende Bot gewinnt.
- **Brand mit eigener Rolle** (QA-Spaß 13.12., Bergpass/Vorposten 5/10: „Der Brand +50 % ist eine Zahl, kein neues Erlebnis“): Liegt der Flammenwerfer je Gold weiter unter der Armbrust (Vorposten `SPLIT_F`: Schaden-Anteil 19–33 %), braucht der Brand eine Regel statt einer größeren Zahl, z. B. „Brand stoppt das Heilen“ oder „trifft Schwärme doppelt“. Neue Regel = Probe auf Vorposten, erst wenn ein Probe-Platz frei ist (heute 3 offen). **Gemessen 13.12. (v0.322.1, Vorposten, nicht gebaut):** (a) „Brennende Saboteure/Sappeure arbeiten nicht“: `LINK_V` kappt in der ganzen Partie nur 2 Verbindungen (8 Depots gestört), mit 2 Flammenwerfern an den Kreuzungen 5 → 4 – die Netz-Gegner kosten dort fast nichts, die Regel hätte keinen Moment. (b) „Feuer springt über“ (stirbt ein brennender Gegner, fangen 2–3 Nachbarn Feuer): `SPLIT_F` 41–62 Sprünge je Partie, Abschüsse Flamme 104 → 112, Leben gleich – fast kein Gegner stirbt, während er brennt (die Flammen stehen am Ende des Pfads, die Armbrüste davor). Besser: die Flamme an einen Ort, an dem eine dichte Gruppe ankommt (Brut am Tor, siehe Probe „Feuer am Osttor“).
- **Säge-Weiche statt Werk-Weiche auf Ausgeschöpft** (SL-Lead 09.12., QA-Spaß „Werk mit Weiche“ 5/10: „Ablesen statt Wählen, die Weiche berührt die Umzugs-Frage nicht“): Die Weiche sitzt am Rohstoffgebäude. „Raubbau“ = schneller, leert das Feld schneller (dann umziehen); „Schonung“ = langsamer, jede 3. Ladung ohne Abbau (länger bleiben). Die Karte zeigt beide Pläne als Restzeit des Feldes („Wald hier: noch 2 Wellen · Raubbau 1 · Schonung 3“) – das ist dort ehrlich, weil die Säge den Vorrat zieht. Neue Regel = Probe, nur bei Nein zur Werk-Weiche.
- **Frostsee: Flak vor der ersten Luftwelle versorgt** (SL-Lead 09.12., Messung Probe Sperrfeuer): Im Hauptbot `FLAK_F` haben beide Flaks vor W8 0–1 Schrapnell (Frost-Eisen geht in die Gießerei), die Armbrüste tragen die Luft. Darum zeigt die Flak dort 11 Schaden je Gold. Vorschlag: Flak-Batterie-Lieferung früher oder Flakwerk mit Vorrang im Start-Tipp. Erst danach lohnt Sperrfeuer am Frostsee. **Gemessen 09.12. (v0.293.5, `FLAK_F` mit `grow`):** Die erste Flak steht erst vor W8 und ist leer (0/1 Schrapnell nach W8); die eine Schmelze (Frost 2,5×) gibt kaum Eisen, Erz liegt am HQ (46 → 105). Gratis-Flakwerk (+ Gasbohrung) über `state.kits`, wenn Kette F frei wird: Flak vor W8 geladen (8), danach wieder leer; 19 → 20 ♥, Flak-Abschüsse 53 → 63, Gold-Rest gleich. Zu wenig Wirkung für eine Änderung; der Engpass ist das Eisen in W8, nicht der Bau. Nächster Versuch: zweite Schmelze im Start-Tipp (FLAK2_F verliert heute W10, weil das Gold für die Mörser fehlt).
- **Häuser mit Wirkung** (QA-Spaß 09.12., R2 6/10: „Das Haus ist Schmuck, keine Wahl“): Jedes bewohnte Haus zahlt am Wellenende +2 Gold (oder 1 Träger mehr am HQ). Dann kostet frühes Rufen mit Risiko etwas, das man sieht, und eine Serie lohnt sich. Neue Regel = Probe auf einer Karte, CEO-Ja nötig.
- **Westader Polarnacht** (QA-Spaß 09.12., 7/10: „ab W10 steht alles in einer Linie am Fjord, die äußeren Schleifen bleiben leer“). Gemessen, nicht gebaut: Eine kleine Erzader im äußeren Westbogen (8–9, 13; 3 Depots über Reihe 9) trägt nicht. Türme im Bogen haben im Hauptbot 0 Abschüsse – die Gegner sind dort schon tot. Als Ersatz für die Brücke verliert sie (W14, ohne zweite Querung; die Ostseite hat ohne Brücke keine Granaten), als Zusatz spät nur gleich viel wie 3 Mörser mehr am Ufer (13 ♥ gegen 13 ♥). Ein Bogen wird nur wichtig, wenn dort etwas ankommt (z. B. Flieger auf dem Luftweg, der über den Bogen führt) oder wenn er Gold spart.
- **Start-Tipp Eisenkessel: erst Bolzen, dann Kette B** (QA-Spaß 08.12., 6/10): Der Tipp schickt zuerst zu Kette B; 2 Mörser holen 12 % der Kills, die Bolzen fehlen in W10 (650 Gold übrig). Prüfen: Tipp-Reihenfolge Kette A vor B, oder die Wand W8–W10 glätten (Bot-Messung `bots-eisen.js`).
- **Aussicht im Tagebau (QA-Spaß 08.12., Ausgeschöpft):** Eine Ecke der Treppe sieht zwei Stufen, das Feld dort ist knapp oder teuer. Gibt der Treppe eine echte Wahl („wo baue ich zuerst?“). Erst als Probe auf Ausgeschöpft.
- **Panzer verlangen den Pfad, nicht das Gold** (QA-Spaß 07.12., Salzküste W9: einfache Ausbauten mit 574 Gold halten die Käfer-Welle): Käfer-Wellen so stellen, dass nur „Durchschlag“ oder Säure hilft und „Kadenz“ fast nichts bringt. Dann fragt die Welle „welcher Pfad?“ statt „Gold ausgeben?“. Mittel: Zahl, Abstand und Panzerung je Welle; Messung mit `tests/choice-map.mjs` (Antwort je Pfad statt Gold-Plan).
- **Bauphase beginnt im Wellenrest** (QA-Spaß 07.12., Frostsee W8): Erreicht kein Turm die letzten Gegner, darf der Spieler schon bauen; „Welle rufen“ bleibt gesperrt, bis die Welle leer ist. Macht Wartezeit zur Planungszeit. Regel = Probe auf einer Karte, frühestens ab 10.12., CEO-Ja nötig. (Die reine Anzeige „Rest 3×“ ist seit v0.230.0 da.)
- Partietagebuch (Codex-Vorschlag, 03.12.): Wellenstarts und Bauaktionen als Zeitlinie, um Engpässe nachzuvollziehen. Frühestens nach Kapitel II und Endlos II.

- **Punkte für frühes Rufen** (QA-Spaß 06.12., Note 6 für Punkte): Ein guter Spieler endet mit 20 ♥ und hat immer den Höchstwert. Vorschlag: +1 Punkt je gesparte Sekunde Countdown (`state.stats` hat den Rufbonus schon). Macht „Welle rufen“ zur Punkte-Entscheidung. Braucht CEO-Ja (Regel = Probe auf einer Karte oder im Tagesbefehl).
_(vom Agenten vorgeschlagen, noch nicht priorisiert)_
- **Doppelwelle als Wette** (QA-Spaß 07.12., Note 6: „kein Moment der Gefahr“, ab W9 liegt Gold herum): Zeigt die Vorschau „✓ hält“, bietet der Rufknopf „Doppelwelle: W n und n+1 zusammen · +50 % Gold“. Sichere Spieler bekommen eine echte Wahl, Neulinge spielen wie bisher. Neue Regel = Probe auf einer Karte, frühestens ab 10.12. (CEO-Ja nötig).
- **Lieferung sagt, wann sie hilft** (QA-Spaß 07.12., Note 6): „Wert 90 Gold“ gegen „Wert 115 Gold“ macht die Lieferwahl zum Zahlenvergleich. Vorschlag: jede Lieferung nennt ihren Zeitpunkt („hilft sofort, Welle 1–3“ gegen „hilft ab der Gaskette, ≈ Welle 6“), aus der Welle, in der der Hauptbot die Kette baut. Dann wählt der Spieler Eröffnung gegen Mittelspiel. Nach der Ernte (Text, keine neue Regel).
- **Startbausatz für alle im Tagesbefehl** (QA-Spaß 06.12., Idee 2): Nur der Gast einen Bausatz geben macht die Tafel ungleich. Fair wäre: Jeder Befehl gibt allen denselben Bausatz (Feldzug-Lieferung der Karte), dann Werkmeister neu messen (`tests/daily-bench.mjs`). Braucht CEO-Ja (ändert die Schwierigkeit aller Befehle).
- **Luft-Wellen als Staffel** (SL-Lead 05.12., nach QA-Spaß Luftweg 6/10 „Luft ist Nebensache, höchstens 1–3 Luft-Gegner zugleich“): Die Zahlen sind schon wichtig (Eisgang ohne Flak 1 ♥ statt 16 ♥), man sieht sie nur nicht. Vorschlag: Flieger einer Welle kommen gebündelt (kurzer Abstand, 4–6 zugleich) statt verteilt. Achtung: Die Flak trifft alle im Sprengradius, also wird sie stärker – Bot-Messung je Winterkarte nötig.
- **Wege in Kettenfarbe** (QA-Spaß 05.12., Art I Note 6/10): In der Netz-Ansicht jeden Weg in der Farbe der Kette zeichnen, die ihn nutzt (Sägewerk → Werkstatt → Armbrust hell, Erz → Schmelze → Mörser grau). Dann zeigt die Farbe, welche Kette wo reißt – eine Entscheidung, nicht nur Lesbarkeit. Grundlage: `chainsOf` in `hallview.js`.
- **Nachmessung Ränge + Verbund** – gemessen 05.12. (v0.162.0, `tests/lesson-margins.mjs`): Die Bots sind deterministisch, Seeds ändern nichts. Lektionen halten auf 11 von 14 Karten (Kohlental, Kupfer, Rost, Eisenkessel, Bergpass, Hafen, Frostsee, Eisgang-Eis, Nordlager, Polarnacht klar). Knapp: Messing Kette B 18 gegen Armbrüste 14 ♥, Eisgang Flak 18 gegen 14 ♥, Vorposten Verbinden = Getrennt 17 ♥. Globale Hebel sind kein sauberer Weg: Verbund 4 % macht Messing B schwächer (14) und Armbrüste stärker (16); Ränge 20/50/100 kosten Salzküste 7 ♥ und Ausgeschöpft den Sieg. Vorposten mit mehr Käfern (W12/W14) trifft beide Pläne gleich. Nächster Schritt nur je Karte. Alter Text: (SL-Lead 05.12., v0.159.0): Mit Ränge + Verbund werden Armbrust-Batterien so stark, dass einige Karten-Lektionen im Bot (1 Seed) schwächer wurden. Gelockert und zu prüfen: Messingküste (Kette B 20 ♥ ≈ Armbrüste allein 18 ♥; Ausbau bringt dem Bot nichts, aus `upgrade-value` genommen; Herausforderung 18 = 18 ♥), Eisgang (Flak +4 ♥ statt +5), Eisenkessel (8-Turm-Bot 14 ♥, Stern ab 15), Vorposten (Verbinden = Getrennt 17 ♥; Saboteure/Sappeure kosten keine ♥ mehr; „Netz“ ±1 ♥), Ausgeschöpft (Funkloch kostet keine ♥), Nordlager („Netz“ −2 statt −5 ♥), Endlos nach Rostfluss (3 von 6 Modifikatoren fallen an Welle 38 wie ohne). Hebel-Messung Messing (hp 1,3, 1 Seed, Armbrüste allein): nur Verbund → verliert W14, Verbund ohne Feuerrate-Bonus → verliert W14, nur Ränge → 8 ♥, beides → 20 ♥. Erst die Summe trägt sie. Vorschlag: Verbund-Feuerrate 8 → 4 % oder Rang-Schwellen 12/30/60 → 20/50/100, dann Karten-hp zurück.
- **Saboteur auf weiteren Karten?** (SL-Lead 05.12., Messung v0.154.0, nicht gebaut; Saboteur hat CEO-Ja): 3/4/5/5 Saboteure in W7–W13 je Hauptbot: Eisgang −3 ♥ (nur der Nord-Erz-Weg über den Pfad), Frostsee −4 ♥ (HQ-Wege; Wache auf „Netz“ hält alle Schnitte, ♥ gleich), Hafenfestung ±0 (1 Schnitt), Salzküste −6 ♥, Bergpass verloren (beide vor der Einführung auf Karte 9). Auf 10–12 laufen Proben. Ergebnis: Der Saboteur sitzt schon dort, wo er das Puzzle ändert (9, 13, 14). Breiter Ausbau bringt kaum eine neue Wahl. Nächster Netz-Schritt: Ja zu Sappeur oder Störsender, oder Polarnacht mit Vorrat (oben).
- **Kapitel-III-Regel „Schnee“** (SL-Lead 04.12., für Karte 12): Wenig befahrene Verbindungen schneien zu (Träger 30 % langsamer), Karrenweg und Gleis (`sim/ways.js`) bleiben frei. Entscheidung: wenige starke Strecken statt vieler schwacher. Nutzt das Lebendige Netz als Regel, nicht nur als Bild.
- **Helligkeits-Leiter Kapitel II: Netz-Boden heller als Pfad?** (QA-Spaß 04.12., Punkt 1; Entscheidung Art/CEO): Gemessen Hafenfestung v0.134.0, Zoom 0,45: Pfad L* 26,5, Boden im Netzlicht 16–18, außen 11,7. QA schlägt Pfad L* ≈ 18 und Netz-Boden L* ≈ 24 vor; das widerspricht ART A2 (Pfad 23–27, Boden im Licht ≤ 20, Sockel ≥ Boden + 8 → Sockel müsste auf L* 32). Umsetzung wäre klein (`THEME.biomes.coast/mountain` + `brightness-ladder.test.js`), wartet auf eine neue Leiter in `ART.md`.
- **Säurekette läuft leer** (QA-Spaß 04.12., Punkt 3): Säurewerfer 10 % der Kills, Saline und Säurewerk stehen auf „Lager voll“. Mit der Idee unten prüfen (Balance-Lauf).
- **Säure stapelt sich oder stoppt Heilung** (SL-Lead 04.12., Messung v0.130.0): Der Säurewerfer ist je Gold der schwächste Turm; ein neuer Stoß frischt die Ätzung nur auf. Vorschlag für Codex (SLC-031b): Ätzung stapelt bis 3-fach je Gegner, oder geätzte Gegner werden nicht geheilt (Lernkarte verspricht „stark gegen Heiler“). Dann lohnt sich die Kette E auch ohne Bosse.
- Verbund teilt Erfahrung (QA-Spaß 04.12.: fast alle Kills holt der Eckturm): Rang des Verbunds aus den Kills aller Partner, Schwellen mit der Größe. Nur mit Ja zur Probe „Türme mit Charakter“.

- **Auto-Ausbau-Hinweis:** Zeige im Netz-Overlay Depots mit Engpass deutlicher – der Bot verlor vor allem durch überlastete Depots und leere Armbrüste.
- **Kette B näher ans HQ:** Kette B braucht 5 Depots bis zu Erz und Kohle (≈ 200 Gold). Prüfen, ob das als Hürde zu hoch ist, sobald der Gesellschafter gespielt hat.
- **Karte oben nutzen:** Die Reihen über dem ersten Pfadstück sind noch leer – Platz für Rohstoffe/Bonusfelder in späteren Karten-Iterationen.

## Erledigt
- D3 Leistung, Scheibe 3: fester Gegner-Körper als Stempel, Eisenkessel W15 Gegner 2,5 → 1,3 ms je Bild, Test `enemy-stamp.test.js` – v0.359.8
- D3 Leistung, Scheibe 2: Boden als Bild der Bildschirmgröße, solange Kamera und Licht ruhen (`src/groundcache.js`), nach dem Schieben 21 → 7 ms, Prüfung `tests/d3-ground-check.mjs` – v0.359.6
- D3 Leistung, Scheibe 1: Tisch nur neben der Platte (`drawTable` mit Loch, Clip gerade-ungerade), Platte nur als Rahmen (`drawBoardRing`, 4 Streifen); Eisenkessel W15 DPR 2: Zoom 1 21 → 13 ms, Zoom 0,45 35 → 23 ms je Bild (Chromium, Software). Test `board-ring.test.js`; `d3-render-profile.mjs` mit `D3_ZOOM` – v0.359.5
- Gletscher: „Flak ›“ wählt die Flak und setzt sie unter die Fluglinie neben das Flakwerk (`airSpot` in `placement.js`), „✓ Luftweg doppelt gedeckt“ (QA-Spaß 15.12.), Test in `airstarve.test.js`, Bild `tests/shot-flak-show.mjs` – v0.359.4
- Gletscher: Minen-Karte unter „Mine ›“ rechnet Schrapnell (gemessen + Zuwachs der Mine), Hinweis-Zeile bricht um (QA-SOFORT 15.12.), Test in `airstarve.test.js` – v0.359.3
- Winter bei Tag: Netzkanten-Saum ≤ 1,3 : 1 auch auf dem Gletscher-Eis, keine Schneezäune bei Tag (Art 15.12.), Test in `day-plate.test.js` – v0.359.2
- Fehler-Paket Lesbarkeit IV: Flak-Symbol im Endfenster, Rezept zuerst, „N ♥ gerettet“, Leiste nicht mehr abgeschnitten, 3 englische Texte, Test `polish-iv.test.js` – v0.359.1
- Salzküste: Die Lagune ist ein Salzgarten – Damm mit Schleuse, 6 Becken bis zur Salzkruste mit Kegeln (ART AH1–AH3), Test `salt-garden.test.js` – v0.359.0
- Gletscher: Wimpel weht an freien Stangen, Trefferfläche ≥ 44 px, „Erz fehlt“ führt per „Zeigen ›“ zur Stange (ART AG2, QA-Idee 15.12.), Test `pennant.test.js` – v0.358.0
- Polarnacht: Licht an der Front (ART M2) – Mündungslicht und Treffer-Glut nur in echter Dunkelheit, Test `front-light.test.js` – v0.356.0
- Gletscher: Tipp auf eine freie Stange führt auch bei leerer Tasche zur Nordader (QA-SOFORT 15.12.), Test in `gletscher.test.js` – v0.355.1
- HQ-Fenster: Endtext des fertigen Ausbaupfads bricht um statt aus dem Fenster zu laufen (Messingküste, Hafenfestung, Frostsee), Test in `panel-tiers.test.js` – v0.352.1
- Gletscher: Markierstangen auf dem sicheren Weg über das Eis bis zur Nordader (QA-Spaß 15.12.), Test in `scenery.test.js` – v0.352.0
- Jede Winterkarte ihr Bild (ART P3.W): Frostsee Fischer, Gletscher Steinmänner und Markierstangen, Nordlager Zelte mit leuchtender Tür; Test in `scenery.test.js` – v0.351.0
- Vorschau wartet die Bauphase ab (alle Karten, kein falscher Alarm direkt nach der Welle; POLISH Eisgang W27 mit erledigt), Test in `forecast.test.js` – v0.350.1
- Vorposten: Öl am Vorposten, Kolosse W19–W21, Spät-HP 1,6 – Stillstand ab W16 fällt, Test in `vorposten.test.js` – v0.350.
- Küste bei Tag (ART AE1–AE4): Schotterweg, Weiden hinter Mauern, Strandhafer, Festung am Tor der Hafenfestung; Test `coast-day.test.js` – v0.348.
- Eisgang: W22–W26 verlangen das gesparte Gold (ohne Bau ab W21 Niederlage W26, mit Türmen 15 ♥), Messwerkzeug `tests/late-idle-try.mjs` (QA 5/10 „späte Wellen fragen nichts“) – v0.347.0
- Polarnacht im Ausblick aufs Finale ab W20, Nachschub-Weg „Depots zu einem freien Feld“, Lernkarte Feuer ohne Rezept (Spaß-Tor Feuer → QA-Idee); Feuer-Weg gemessen, nicht gebaut – v0.346.0
- Fehler (POLISH): Turm-Fenster „leer in W23“, wenn die Prognose den Turm leer sieht (`ammoWord(…, dryWave)`, Bild `tests/shot-ammo-dry.mjs [png] [lang] [welle] [karte]`) – v0.345.2
- Fehler (POLISH): Niederlage nennt das Gold der letzten Bauphase (`stats.callGold`, `spareGold`), gefrorene Pumpe 0/min; QA-Idee „Äcker im Netz“ gemessen, nicht gebaut (`tests/farm-net-try.mjs`) – v0.345.1
- D2 Folge: ungültige Gegner- oder Trägereinträge → Sicherung laden (Codex, #138) – v0.344.5
- D3 Eisenkessel W15: Zeichenschritte profiliert, Platte ≈ 70 %, Wegpfeile ≈ 17 % (Codex, #135) – v0.344.4
- QA-SOFORT Ruf-Knopf: wartet auf die Prognose (höchstens 4 s), fragt bei „✗ Niederlage“ zweimal (`callGate`/`callTap` in `wavebar.js`) – v0.344.2
- QA-Spaß Frostsee „★ als Tausch“ (3): Zeile „Neu: ★ … hält jetzt besser.“, wenn der ★ am schwächeren Weg steht; HQ-/Depot-Weiche nachgemessen (keine neue Karte) – v0.344.1
- ART W3: Schnee-Hauch statt Funken, Flieger-Schatten 0,35, Rauch 0,45 auf den Winterkarten bei Tag – v0.344.0
- ART AD3: Halde mit Höhe, Hecken als L mit Baum; Weichen im gleichen Platz gemessen (`switch-niche-try.mjs`) – v0.343.0
- D3 Eisenkessel W15: Rechenzeit der Simulation und Zeichnung gemessen, 0,03 ms je Takt (Codex, #133) – v0.341.2
- QA-SOFORT Frostsee: Prognose wartet die Bauphase ab wie die ★-Zeile, Ruf-Knopf nennt den Preis von „jetzt“ – v0.341.1
- „Für alle“ kauft so viele Ausbauten, wie das Gold reicht (angetippter Turm zuerst, dann die meisten Abschüsse) – v0.341.0
- ART AC „Kohlerevier bei Tag“: Äcker mit Hecken, eine Halde, leiserer Dunst bei Tag – v0.340.0
- Probe „★ als Tausch“ (Frostsee): Vorschau mit beiden ★-Wegen und ihren ♥, ★ weich (2 von 3 Eisen) – v0.339.0
- Kapitel I länger, Scheibe 2: Kupferschlucht 15 → 17 Wellen (Flieger-Schwarm, Schildwand); Rostfluss und Messingküste gemessen, bleiben 15 – v0.337.0
- Kapitel I länger, Scheibe 1: Eisenkessel 15 → 18 Wellen (Sturm Südtor, Flieger, Sturm Nordtor), Lernkarte „Sturm auf ein Tor“ (Auftrag 1.1 Punkt 6) – v0.336.0
- Spielstand-Robustheit D2: fehlende Spiellisten, Forschung/Statistik (Codex, #128) und ungültige Gebäudeeinträge (Codex, #129) → Sicherung – v0.340.2
- Spielstand-Robustheit D2: Hauptstand mit fehlendem Spielfeld oder ungültigem Gold/Leben gilt als unvollständig, das Spiel lädt die Sicherung (Codex, #126) – v0.335.1
- Gletscher „Die Tasche wird leer“: Lernkarte rechnet live mit den eigenen Minen (`live: 'reserve'`, `stageReserve`), Tipp nennt die Wahl Flak gegen Ader (QA-Spaß 14.12.) – v0.335.0
- Balance: Erschwernis „Zähe Bosse“ Boss-LP ×1,75 → ×2,5 (kostet jetzt Herzen wie die anderen ×1,2-Erschwernisse) – v0.334.5
- QA-SOFORT Gletscher: Fußspur im Schnee (Weg Stufe 0) dunkler und größer – neue Ketten über Eis und Schnee sind vor dem ersten Fluss sichtbar – v0.334.4
- Code-Atlas Scheibe 38: Warnzeilen, Proben-Ebenen, Menü-Kamera, Marken „neu“/„mehr“, Meilenstein-Fenster und Entwickler-Anzeige aus `main.js`; keine Datei über 1.500 Zeilen – v0.334.3
- Spielstand-Robustheit D2: Ein Hauptstand ohne Gebäudeliste gilt als unvollständig, das Spiel lädt die Sicherung (Codex, #125) – v0.334.2
- D6 Vorposten: Saboteure gegen gleich viele Läufer, Seeds 1–5, 16 bzw. 12 ♥ (Codex, #130) – v0.340.3
- D6 Vorposten: Verbund-Bot mit und ohne Saboteure, Seeds 1–5, Sieg W22 mit 16 bzw. 14 ♥ (`tests/d6-vorposten.mjs`) (Codex, #123) – v0.333.2
- Spielstand-Robustheit D2: Nach dem Laden der Sicherung überschreibt ein weiterer fehlgeschlagener Speicherversuch die Sicherung nicht mehr mit dem defekten Hauptstand (Codex, #122) – v0.333.1
- Nordlager „Der letzte Wald“: Vorposten-Wälder werden spät leer, der große Wald südlich der Biegung trägt das Finale (Idee 12.12., Kurs 2) – v0.333.0
- Spielstand-Robustheit D2: echter v40-Stand auf Ausgeschöpft (Welle 4) startet nach dem Kartenumbau bewusst bei Welle 0 neu, Einstellungen bleiben (Codex, #121) – v0.330.2
- Spielstand-Robustheit D2: teilweise und ganz erschöpfte Rohstofffelder aus Spielcode v41 behalten beim Laden ihren Vorrat und laufen identisch weiter (Codex, #120) – v0.329.1
- QA SOFORT Polarnacht: Pumpe nach W23 sagt „⚠ Zu spät“ vor dem Bau, Fenster „Gefroren bis nach dem Finale“ – v0.327.4
- Spielstand-Robustheit D2: verbundenes Vorposten-Netz aus Spielcode v22 mit laufender Kohlelieferung lädt und läuft identisch weiter (Codex, #117) – v0.327.3
- Spielstand-Robustheit D2: Vorposten-Lager und laufende Lieferungen aus Spielcode v22 bleiben beim Laden erhalten (Codex, #116) – v0.327.2
- Code-Atlas Scheibe 37: Vorschau-Notizen und Bruch-Bericht nach der Niederlage in `defeatnotes.js` (`main.js` 1.678 → 1.651) – v0.327.1
- Jetzt oder Finale: Ausbau-Wirkung gegen die nächste Welle (Panzer, verschenkter Rest), Tabelle „Jetzt / Finale“ auf allen Karten (QA-Spaß 12.12. „immer Grün“) – v0.327.0
- Spielstand-Robustheit D2: HQ IV/V mit echten Ausbauaktionen des Spielcodes v31 als Teststand, lädt und läuft identisch weiter (Codex, #114) – v0.326.2
- Spielstand-Robustheit D2: Endlos-HQ IV/V in historischen Ständen v31–v47 laden und laufen identisch weiter (Codex, #113) – v0.326.1
- Probe „Feuer am Osttor“ Stufe 2: gefrorenes Öl (Pumpe läuft 2 Wellen nach dem Bau), Zähler „🔥 N Brut verbrannt“, Endfenster-Zeile – v0.326.0
- Code-Atlas Scheibe 33: `updateUI` und `drawBuildings` geteilt, Meilenstein-Zeile in `milestoneline.js` – v0.323.2
- Review von außen D6: Rostfluss-Botvergleich (4 Baupläne × 3 Schwierigkeiten), Salzküste-Weiche (Codex, #112) – v0.323.1
- Probe „Feuer am Osttor“ (Polarnacht): Kette C offen, Ölfeld am Osttor, Karte „Feuer fängt die Brut“, Prognose-Rat mit Flammenwerfer – v0.323.0
- Hang am Bergpass als Keile statt Lineal (QA-Spaß 13.12.) – v0.321.1
- Tag auf allen Karten (ART Y): 14 von 15 Karten bei Tag, Polarnacht bleibt Nacht – v0.318.0–v0.321.0
- Schilder auf der Platte (ART Z1–Z5): neben dem Ding, nie darauf, 13 px, Chip bei weitem Zoom – v0.316.0, Bewegung v0.317.0
- Flammenwerfer brennt heißer (Brand 8 → 12): Vorposten „getrennt“ 7 → 14 ♥ – v0.309.0
- Sperrfeuer auf Nordlager: ohne Flak verliert man, die Flak am Eingang trägt nicht mehr – v0.297.0
- HQ mit Weiche ausgerollt: 5 von 15 Karten (Kupferschlucht, Rostfluss, Eisenkessel, Gletscher, Nordlager), 3 Stufen nach der Wahl statt Ende bei HQ II – v0.296.0
- Spielstand-Robustheit D2: historische Stände 1–47 mitten in der Welle migrieren und laufen identisch weiter (Codex, #110) – v0.294.1
- Englisch: Ziel-Meldung nach „Nochmal für den Stern“ übersetzt, ungenutztes `label` raus – v0.293.4
- QA-Fix Ausgeschöpft: kein Rohstoffgebäude auf leerem Feld, Kettenhinweis hält Herausforderung und Feld-Vorrat ein, sonst Sparwerk/Depot – v0.293.3
- Code-Umbau Scheibe 6: config.js 1.883 → 1.087 Zeilen (Kapitel I, Gebäude, Animation in eigene Dateien) – v0.293.2
- Probe Meisterstufe: Boss-Zeile auf jeder Ausbau-Karte (auch Stufe I/II) auf Karten mit Stufe 3 – v0.293.1
- Depot-Weiche ausgerollt: 12 von 15 Karten (Frostsee, Hafenfestung zuletzt); Nordlager, Polarnacht, Salzküste bewusst ohne – v0.283.0–v0.288.0
- QA SOFORT Polarnacht W25: Prognose und Endfenster nennen den Boss, der zu spät fällt – v0.281.2
- Spaß-Tor „Depot mit Weiche“ bleibt (CEO 09.12.): Arsenal-Füllstand am Rufknopf, Arsenal III 96 → 64 – v0.282.0
- Gesellschafter 09.12.: Fehlerfenster nennt die Ursache, Safari-Hinweis ist kein Absturz (CEO) – v0.266.1
- QA-Idee Eisenkessel: Turm-Geist nennt die Fronten („Trifft Nord + Süd“) – v0.266.0
- SL 1.1 Punkt 7: Ausgeschöpft mit eigenem Gesicht (Tagebau-Treppe) – v0.255.0
- ART Q1/Q2: Probe „Tag“ – Dunst statt Fleck, Halden weg, Flieger mit Kontur (Kohlental) – v0.254.0
- Probe Paket E Scheibe 1: Depot mit Weiche (Umschlag / Arsenal) auf Rostfluss – v0.251.0
- Paket C: Depot-Lager (sichtbar, ausbaubar, schaltbar) – v0.241.0
- Paket A Rest: Feedback-Knopf und Export/Import raus – v0.240.0
- Paket B: späte Wellen (Kapitel II 21–24, Kapitel III 25), Ketten C/D günstiger – v0.239.0
- POLISH U6 Eine Meldung zur Zeit: ein Platz, Warteschlange, Taps zuerst – v0.212.0
- SL-070 Lieferung am Gleis wählen: Bausatz-Schild je Liefer-Gleis, Icon über der Lok (QA-Spaß 05.12.) – v0.172.0
- Zielwahl „Netz“ (v0.154.0, Idee SL-Lead 04.12.; Konter zum Saboteur).
- Probe „Forschung mit Weiche“ Teil 2: zweite Weiche je Ast, Kosten bis 700 FP, FP/min im Kopf – v0.152.0
- SL-063 Kapitel III, Karte 15 „Polarnacht“ (Finale): zwei Fronten am Fjord, Eisgang nach Welle 8, Vorposten, Brücken-Kette, Bots – v0.151.0
- SLC-016 Endlos-HQ Stufe IV und V (Notreserve, zweiter Ausgang), Migration v30→v31 (Codex, #104) – v0.148.0
- SL-061 Kapitel III, Karte 13 „Gletscher“: drei Wege ans Erz (Eis, Seilbahn, Tal mit Saboteuren), Flak, Gletscher-Ansicht, Bots – v0.147.0
- Probe Luftweg Frostsee (QA-Spaß Punkt 1): Flieger und Luftschiffe fliegen über den See, gestrichelte Linie mit Flieger-Rauten, Lernkarte, Bots – v0.145.0
- QA-Fehler Frostsee: Munitions-Zeile nur bei echter Not (Träger fehlt oder Tiefpunkte fallen, 2 s stabil), Schritt „Baue … aus“ im Radius des Knotens (`ammosoon.js`) – v0.144.1
- Probe Störsender lesbar (QA-Spaß Note 5): Funkloch-Streifen und Wege im Funkloch vor der Welle, Zeile mit „Zeigen ›“, Störsender größer mit Leuchtpunkt, Rat korrigiert – v0.140.0
- QA-Fehler: Endfenster ohne „undefined“ bei leeren Feldern; Funkloch als Ursache in Karten-Zeile, Turm-Panel und `feedcause.js` (`radioHole`) – v0.139.1
- SLC-021 Tagesbefehl: Tagesauswahl je UTC-Tag (Karte, Schwierigkeit, Erschwernis, Seed), Serie, Prüfcode, Teilen, SAVE_VERSION 29; Wertung vorläufig bis SLC-003 (Codex, #100) – v0.136.0
- SLC-030c Bergpass: Steigung als Band quer über die Karte, −40 % Durchsatz je Verbindung über das Band, Seilbahn zählt zu „höchstens 4 Depots“, SAVE_VERSION 28 (Codex, #99) – v0.129.0
- SLC-031b Salzküste: Kette E (Saline, Säurewerk), Säurewerfer mit Ätzung (2 Pfade × 3 Stufen), SAVE_VERSION 27, Säure-Bot gewinnt Leicht/Normal mit 3 Sternen (Codex, #98) – v0.128.0
- SLC-030b Bergpass: Steigungen (Träger ×0,6), Seilbahn (7 Felder, 2 Lieferungen/s, 140 Gold), Herausforderung „höchstens 4 Depots“, SAVE_VERSION 25 (Codex, #97) – v0.120.0
- SLC-031 Salzküste: Lagune sperrt Lieferwege, Kohle östlich der Lagune, Lernkarte nennt die Regel (Codex, #96) – v0.116.1
- SL-053 Probe Veteranen-Ränge (Karte 8): Rang I–III aus Abschüssen, +10 % Schaden je Rang, Winkel am Sockel, Panel-Zeile mit Balken, Abriss nennt den Verlust, Lernkarte, Bot-Test. (v0.113.0)
- Balance Saboteur: gekappte Verbindung 50 s statt 30 s (Saboteure machen den Vorposten nicht mehr leichter), Bot-Test mit und ohne Saboteure. (v0.112.1)
- SLC-031 Karte 7 „Salzküste“: Küsten-Biom, Lagune, Lernkarte, Herausforderung „kein Tor verliert mehr als 1 ♥“, Bot-Test; Kette E und Säurewerfer offen (Codex, #95) – v0.114.0
- SLC-030 Karte 6 „Bergpass“: Berg-Biom, Lernkarte, Herausforderung „höchstens 5 Depots“, Bot-Test; Steigungen und Seilbahn offen (Codex, #94) – v0.109.0
- SL-057 Karte 10 „Hafenfestung“: drei Fronten mit eigenem Tor, 15 Wellen mit 3 Bosswellen, Herausforderung „Kein Tor verliert mehr als 2 ♥“ (neue Art `maxGateLeak`), Bot-Test. (v0.108.0)
- SL-056 Karte 9 „Vorposten“: zweites, kleines HQ mit eigenem Lager und Netz, Ausbau wie ein Depot, Entscheidung getrennt oder verbunden, Herausforderung „höchstens 4 Depots“, Bot-Test. (v0.107.0)
- SL-055 Karte 8 „Ausgeschöpft“: versiegende Vorkommen (Vorrat je Feld, leere Werke, Vorrat im Panel, Meldung, Grund in der Vorschau), Herausforderung „höchstens 4 Sägewerke“, Bot-Test. (v0.106.0)
- SLC-020 Feedback bei Tastatur absichern: Bildschirmgröße vor der Tastatur, Popup-Fehler abgefangen, Browser-Nachbau (Codex, #93) – v0.105.2

- SL-050 Lieferwege, Scheibe 1: Umweg um ausgelastete Depots (≤ 2 Depots länger), Verbindungen in der Netz-Ansicht sperren, fließende Verbindungen sichtbar. (v0.100.0)
- Fehler: englische Reste (Alarm am Tor, „Herausforderung verfehlt“); Kurswechsel übertragen (VISION §0, SL-050–054, `POLISH.md`). (v0.99.1)
- UX-Pass U5 Turm-Panel auf das Nötige: je Pfad Knopf mit Preis, Wert vorher → nachher, eine Zeile „Wirkung“; „je Gold“ entfernt; Zusatzwerte und Kettenbedarf hinter „Details“; beide Spalten gleich, voller Turmname, „Vorrang“ in den Details. (v0.99.0)
- Fehler: Endfenster ohne Weg ins Hauptmenü – jetzt „Zum Hauptmenü“ nach Sieg, Niederlage und Endlos-Ende, keine Schleife über „Kampagne“. (v0.98.1)
- UX-Pass U3 eine Diagnose an einem Ort (keine Leer-Meldung auf der Karte, kein Rat-Kasten im Turm-Panel, „Ursache zeigen ›“), U4 Wellen-Vorschau als eine Zeile („✓ hält“ / „✗ Bolzen fehlen · −3 ♥“), klappt bei ✗ einmal auf; Bau-Vorschlag nur auf Leicht. (v0.98.0)
- UX-Pass U10 Hauptmenü ohne Doppelung (ein Hauptknopf, Schwierigkeit nur in der Kampagne, Anleitung in den Einstellungen), U11 leere Zeilen weg (Rekord, Kommandant). (v0.97.0)
- UX-Pass U1 Kopfleiste schlank (ohne Titel, Version, FP; Erschwernisse im Ziel-Knopf), U2 Pause + ein Tempo-Knopf, U12 Tutorial ohne Echo-Toast. (v0.96.0)
- SLC-004 Feedback-Knopf (Grundform), SLC-005 Endlos-Wellennummer, SLC-006 Kartenansicht nach dem Ende, SLC-007 Bildschirm-Prüfung, SLC-008 App-Speicher, SLC-010 Store-Paket (Entwurf). (v0.95.0, Codex, #91)
- SLC-011 Erschwernisse sauber: eigener Begriff, Icon-Chips, Kopfleisten-Knopf mit aktiven Regeln. (v0.94.0, Codex, #90)
- Englisch Schritt 9: Endfenster (ohne Box „Durchbruch“), Bilanz, Boss-Karte. (v0.89.3, v0.90.0)
- SL-043 Hauptmenü: Titel auf ruhiger Fläche, Schaubild rechts der Knöpfe. (v0.89.4)
- SL-042 Teil Vorschau: Feuerkraft-Schritt vor dem Nachschub-Rat, wenn er laut Probelauf mehr Leben rettet. (v0.87.0)
- Englisch Schritt 6: Panels (Turm, Depot, HQ, Fabrik, Labor, Wartungshalle, Signalturm) mit Ausbau-Karten. (v0.86.0)
- Englisch Schritt 5: Fenster „Forschung“ (Baum, Detail, Gründe, Meldungen). (v0.85.0)
- Art-Befunde Grenz-Chip (Bau-Karte) und Kopf „Kommandant“ (TP genau einmal). (v0.84.3)
- QA-Befund Bauleiste ab Karte 2: nur baubare Karten, eine Reihe bis 6 Bauten, Punkt auf neu erforschten Bauten. (v0.84.2)
- SLC-002 Herausforderungen vor dem Start: Auswahl in der Kartenwahl nach dem ersten Stern, Faktor in der Kopfleiste. (v0.83.0, Codex, #89)
- SLC-001 Modifikatoren in der Simulation: sechs optionale Regeln ab Welle 1, Punktefaktor, Migration v20. (v0.81.0, Codex, #88)
- QA-Befund Niederlage-Rat: Endfenster nimmt den Rat der Warnung („Baue das HQ aus“) und markiert den Knoten. (v0.78.16)
- Art-Befund Forschung: jede Zahl einmal, Knoten gleich gebaut, Linien durchgezogen. (v0.78.15)
- Art-Befund Fabrik-Panel: Rezept als Bild-Zeile mit Balken, Rate einmal, Details hinter einem Knopf. (v0.78.14)
- QA-Befund Niederlage Feuerkraft: Rat und freies Gold einmal in der Box, kein doppelter Tipp, „Besiegt von“ nur bei mehreren Turmarten. (v0.78.7)
- Art-Befund Depot-Panel: Depot und HQ mit Auslastungs-Balken und Ausbau-Karte im Turm-Stil. (v0.78.6)
- QA-Befund Bauphase: Bilanz startet als Kopfzeile, Rat nur in der Vorschau, Tempo-Hinweis einmal je Spieler. (v0.78.5)
- QA-Befund Kupferschlucht W8: Prognose nennt die Leben, die bleiben, rot ab höchstens 2. (v0.78.4)
- Art-Befund Front bricht: ein rotes Zeichen je leerem Turm, kein Reichweiten-Ring, roter Pfad höchstens 0,25. (v0.78.3)
- QA-Befund Kommandant: Kosten eines Talents nur einmal neben dem Namen, Kreis zeigt nur den Zustand. (v0.78.2)
- Art-Befund Turm-Panel: alle Texte ≥ 13 px, Preis und Wirkung 15 px, Ketten-Zeile nur bei Mangel. Test `panel-fonts.test.js`. (v0.76.16)
- QA-Befund Rostfluss: Depot-Rat mit Preis, Rest der Depot-Grenze und Feld auf der Karte; Bilanz verspricht Preis nur mit Preis. Test `depot-advice.test.js`. (v0.76.12)
- QA-Befund Niederlage-Grund und Gold-Zeile mit Fabriken, Menge und Preis statt Armbrüsten, Test `breach-fix-gold.test.js`. (v0.76.11)
- QA-Befund Rat der Vorschau verschlechtert die Prognose: kein Turm-Rat bei grüner Prognose, Bolzen-Check vor der Armbrust, Test `advice-safe.test.js`. (v0.76.3)
- QA-Befund Talente in der Partie ohne Wirkung, Startgold falsch: Zeile je Talent, Werte je Schwierigkeit, Test in `match-talents.test.js`. (v0.76.2)
- Art-Befund Talentbaum grau und ohne Äste: Ast-Farben, Linie, Zustände, Menü-Icon, Test in `commander.test.js`. (v0.76.1)
- Balance-Auftrag Lagerhaus und Depot III: aus den Kampagnen-Bäumen, Test in `campaign-maps.test.js`. (v0.72.2)
- QA-Befund Armbrust-Icon wie Verbotszeichen: Icon-Pose nach oben, Test `crossbow-icon.test.js`. (v0.72.1)
- QA-Befund grüne Prognose trotz Lebensverlust: Leben in der Prognose, Test `forecast-lives.test.js`. (v0.72.0)
- QA-Befund drei verschiedene Räte bei leeren Türmen: `chainAdvice`, Test `advice-one.test.js`. (v0.69.5)
- QA-Befund ✓-Knopf auf dem nächsten Waldfeld: Seitenwahl mit `coversBuildable`, Tests in `build-confirm.test.js`. (v0.69.4)
- Balance-Auftrag Messingküste Ausbau vor Welle 12: Käfer erst ab Welle 13, Test in `campaign-maps.test.js`. (v0.69.3)
- QA-Befund Nachschub-Zeile ohne Schwere und Rat: `supplyCheck.lost/level`, `supplyAdvice`, Tests in `supply-preview.test.js`. (v0.63.4)
- Art-Befund Tutorial 1/10 ohne Tor: Routen-Ansicht und Tor-Rahmen, Test `tutorial-route.test.js`. (v0.63.3)
- QA-Befund Boss-Zeile springt aus der Vorschau: Klasse `is-boss`, Test `boss-chip.test.js`. (v0.63.2)
- Spielgefühl Forschung: Feld-Schild springt auf beim Freischalten (`signSeen`/`signOpened` in `render.js`), Meldung nennt neue Felder, `fieldSignState` „hidden“ ohne Kette auf der Kampagnenkarte; Tests in `field-signs.test.js`. (v0.60.0)
- CEO-Befund „Kartenstart wirkt leer“: Feld-Schilder (`mapFields`/`fieldSignState` in `sim/fields.js`, `drawFieldSigns` in `render.js`), Test `field-signs.test.js`. (v0.59.0)
- Balance Eisenkessel-Herausforderung: `maxTowers 8`. Bot-Tests in `eisenkessel.test.js`: `BOTH_E` bricht sie, `LEAN_E` hält sie und gewinnt mit Leben-Stern, `LEAN_BOWS_E` (falsche Mischung) hält schlechter. (v0.57.1)
- Art Menü-Schaubild: `createShowcase()`/`stepShowcase()` in `sim/showcase.js` (fester Seed, Wellen 2–4 wiederholt, Turmlager nie unter der Warnmarke), `showcaseFrame()` in `main.js` zeichnet es nur ohne laufende Partie. Test in `menu-showcase.test.js`. (v0.57.0)
- QA Startansicht Messingküste: `camera.rows`/`cols` der Karte, `fitRowsView(…, width)` passt Zeilen und Spalten ein, unterer Rand = Wellen-Knopf − `camera.previewReserve` (80 px). Test in `start-view.test.js`. (v0.56.2)
- Balance Herausforderungen: Kupferschlucht `maxBuilt crossbow 4`, Rostfluss `maxBuilt depot 4`. Bot-Tests: `TESLA_K`/`BRIDGE_R` brechen sie, `LEAN_K`/`LEAN_R` halten sie und gewinnen. QA Rat: `crossbowRoom()` in `sim/challenge.js`, `idleGold(…, room)` mit `limited`, `idleText()` in `ui.js`. Test in `challenge.test.js`. (v0.56.1)
- QA Nachschub-Vorschau: `supplyCheck()`/`supplyLine()` in `sim/stats.js` aus dem letzten `history`-Eintrag (`dry`), `.chip.supply.ok/.low` in der Vorschau, Hersteller-Name aus `recipe.out`. Richtwert `preview.coverGoodSeconds` (12 s). Test `supply-preview.test.js`. (v0.56.0)
- QA Gegner-Zahl: `countChange()` in `sim/waves.js`, `.chip.str .cnt` in der Vorschau, orange ab `preview.moreRatio`. Test in `wave-strength.test.js`. (v0.55.2)
- Art Turm-Panel: `.btn.demolish` mit `demolishIcon()` (SVG) im `.info-head`, Bestätigung `.pconfirm` (`CONFIG.panel.demolishArmSeconds`), breiter Knopf unten entfällt. `.dbar-top` (Wirkung + Balken), `.dbar-row` ohne Umbruch. Debug-Hook `__game.select(id)` für Panel-Messungen. (v0.55.1)
- QA Deckung je Weg: `pathCoverage()` liefert `seconds` je Route (ganzer Weg mit gemeinsamem Abschnitt, Läufer-Tempo `breach.refEnemy`), `inReach`, `weakest`. `coverageHint()` warnt unter `breach.coverLowSeconds` (8 s) und zeigt Lücken nur auf schwachen Wegen (`lowGaps`). Niederlage „zu wenig Reichweite“ nutzt dieselbe Zeit. Tests in `path-cover.test.js`. (v0.55.0)
- QA Zahlen: Verbrauch-Zeile aus `flow.perMinute` („zuletzt“) und Nennwert („höchstens“), Chip auf der Ausbau-Karte mit „höchstens“. `recordWave` speichert `dry.count/towers/ammo`, `dryText()` in `sim/stats.js` (aus main.js verschoben). `.rp-head` mit Umbruch. Tests in `wave-dry.test.js`. (v0.53.2)
- QA Tutorial-Reiter: `stepText(step, state, openTab, tool)` in `tutorial.js` setzt „Tippe auf „Reiter““ vor Bau-Schritte, `ui.openTab()`. Forschungsknoten: Fußzeile „N FP“ + `.rest` „noch N FP“. Test in `tutorial.test.js`. (v0.53.1)
- QA Pfad gedeckt: `coverageHint()` in `sim/breach.js` (nur Bauphase, nur mit Turm), `drawCover()` in `render.js` unter den Gebäuden, Zeile `.chip.cover` in der Vorschau, rot unter `breach.coverLow`. Test `path-cover.test.js`. (v0.53.0)
- Art Wellen-Karte: `.wave-btn.dim`, `.running` und `:disabled` ohne `opacity`, Panel-Farbe auf `--bg` (deckend), kein Leuchten. Test in `wave-bar.test.js`. (v0.52.1)
- QA Lücke schließen: `fixFor()` in `sim/supply.js` prüft je einen weiteren Bau jeder Kettenstufe (allein und zusammen, nur freie Typen), wählt den günstigsten, der die Lücke schließt, sonst den mit der meisten Munition je Gold; Zeile `.bal-fix` im Bau-Hinweis. Test in `ammo-balance.test.js`. (v0.52.0)
- QA Bau-Hinweis frei: `toolInfo` und `confirmBtn` sperren Tipp-Plätze in `hintSlots()`, ohne freien Platz wartet der Tipp (`.hint.away`); weiche Meldung (`showToast(…, soft)`) wartet bei offenem Bau-Hinweis. Test in `tip-dodge.test.js`. (v0.51.2)
- QA Anleitung: `chainStages()` in `sim/supply.js` leitet jede Kette aus den Rezepten ab, `chainRow()` in `ui.js` zeichnet sie als Icon-Zeile, Punkte mit Icons, ✕ sticky (`.panel.help`). Test in `ammo-balance.test.js`. (v0.51.1)
- QA Bolzen-Bilanz im Bau-Hinweis: `ammoBalance()` in `sim/supply.js` (Herstellung der Kette, begrenzt durch das schwächste Glied; Bedarf = Dauerfeuer × `CONFIG.supply.fightShare` 0,25, gemessen 15–45 %), zwei Balken in `.tool-bal`, Toast weicht dem Bau-Hinweis aus. Test `ammo-balance.test.js`. (v0.51.0)
- Balance Kohlental: Panzerkäfer in Welle 8 (2) und 10 (3), Bot-Test „armour warns before the boss“ in `campaign-maps.test.js`. (v0.50.5)
- QA Eisenkessel-Startansicht: `camera.rows` je Karte, `fitRowsView()` in `engine/camera.js` passt Zoom und Lage zwischen obere Leiste und Bauleiste (Test `start-view.test.js`). (v0.50.4)
- Art Ausbau-Karte: Nebenwerte als Icon-Chips ≥ 13 px, Mehrverbrauch als Kupfer-Chip mit Munitions-Icon statt Warndreieck, „je Gold“ als Abzeichen neben „Wirkung“ (`deltaList()` in `ui.js`). (v0.50.3)
- QA Niederlage-Tipp: Konter nur mit Türmen der Karte, sonst mit der nötigen Forschung (`counterTip()`, `towerAccess()`, Test `counter-tip.test.js`). (v0.50.2)
- Spielgefühl laufende Welle: Balken im Wellen-Knopf (Anteil der Gegner, die weg sind), Tippen führt die Kamera zum Gegner mit dem kürzesten Weg zum Tor (`src/wavebar.js`, Test `wave-bar.test.js`). (v0.46.0)
- Lesbarkeit Tipps: Ein offener Tipp prüft alle 0,25 s vier Plätze (oben, links, rechts, über der Bauleiste) und nimmt den Platz mit den wenigsten Pfad-Feldern, ohne andere Panels zu verdecken (`src/dodge.js`, Test `tip-dodge.test.js`). (v0.45.4)
- Politur Boss-Karte: unter der Ziel-Leiste statt auf dem Pfad, ersetzt kurz die Boss-Leiste (`under-card`), höchstens 460 px breit, Tipps warten (Test `wave-start-clear.test.js`). (v0.44.4)
- QA-Befund Wellenstart: Bilanz klappt beim Wellenstart zum Knopf „Bilanz Welle N“ zu (`foldReport`/`clearReport` in `ui.js`), Wellen-Banner einzeilig unter der Ziel-Leiste (Test `wave-start-clear.test.js`). (v0.44.3)
- QA-Befund Baumodus: Tippen auf ein eigenes Gebäude beendet den Baumodus und öffnet sein Panel (`buildTap` in `placement.js`, Test in `build-confirm.test.js`). (v0.44.2)
- Politur-Pass Teil 2: alle 5 Karten (Kohlental, Messingküste, Kupferschlucht, Rostfluss, Eisenkessel) bei 1180×820 bis zum Endfenster gespielt (Sieg und Niederlage, Bot-Spielstand + Playwright). Behoben: Endfenster rollte beim Sieg (Sterne jetzt in einer Zeile), Lebens-Stern klarer, Turm-Werte ohne „…“ – v0.44.1
- Politur-Pass Teil 1 (Art-Befund): Warnung als eine Zeile unten links (`.alert` in `ui.js`/`style.css`, `short`/`focus` aus `warning()` in `hints.js`), Tipp darauf öffnet den Turm, voller Rat im Turm-Panel unter „Munition“, auch während eines Bosses – v0.44.0
- SL-029 Balance: alle 5 Karten × 3 Schwierigkeiten per Bot gemessen, Eisern in der Kampagne mit `campaignHp: 1` (`levelHp` in `sim/difficulty.js`), Endlos unverändert (Tests in `balance-difficulty.test.js`) – v0.37.0
- SL-028 Status-Zeichen: Chip mit Gut-Icon am Gebäude (`statusMark` in `marks.js`, `statusChip` in `render.js`, Größe in `CONFIG.anim.statusMark`), kein Blinken mehr – v0.36.0
- QA-Befunde Rat und Tutorial: Warnung bei leeren Türmen unterscheidet „zu wenig gemacht“ und „Netz liefert zu langsam“ (`deliveryStuck` in `hints.js`), keine Herausforderung im Tutorial, Erklärung am Ende (`challengeIntro`) – v0.35.1
- SL-032 Karte 5 Eisenkessel: zwei Fronten mit eigenem Tor (`fronts`, `gatesOf`, `exitRoute` in `sim/map.js`), Alarm-Pfeil zum Tor der durchbrechenden Front, Niederlage markiert das Tor der gebrochenen Front (`brokenExit` in `sim/breach.js`), Karte „Zwei Fronten“, Herausforderung „Höchstens 16 Türme“ (Tests in `eisenkessel.test.js`) – v0.33.0
- QA-Befunde Niederlage und Meldungen: Hauptknopf „Nochmal“ mit Grund der letzten Niederlage (`retryMap` in `main.js`), Knöpfe der Statistik bleiben unten sichtbar, Karte „Neu: …“ wartet auf die Bilanz, Tipps warten auf offene Karten (`cardOpen` in `ui.js`), mitgebrachte Forschung zählt nicht in der Statistik – v0.32.0
- SL-032 Karte 4 Rostfluss: Fluss mit 2 Brücken, Träger und Netz kommen nur über Brücken (`bridgesOnly`, `supplyClear`, `wetAt` in `sim/map.js`, Netz in `sim/network.js`, Vorschläge in `netplan.js`), Brücke als heller Holzsteg mit Messing-Geländer (`drawBridge`), Karte „Fluss und Brücken“, Herausforderung „Höchstens 6 Depots“ (Tests in `rostfluss.test.js`) – v0.31.0
- SL-024 Teil 2 Niederlage auf der Karte (FEEDBACK CEO): `src/sim/breach.js` (`pathCoverage`, `breachReport`) bestimmt den Grund (leere Türme, Reichweite, Feuerkraft, Werte in `CONFIG.breach`). Nach der Niederlage: roter Ring und Schild am Tor, letzte Lücke vor dem Tor rot gestrichelt, Türme ohne Munition mit rotem Ring, Grund oben in der Statistik mit „Auf der Karte zeigen“ (Tests in `breach.test.js`) – v0.28.0

- SL-033 Sterne mit Karten-Herausforderung (Gesellschafter 2026-11-30, Stufe 1): ★ Sieg, ★ mindestens 75 % Leben, ★ Herausforderung (`src/sim/challenge.js`: `maxBuilt`, `maxTier`, `maxTowers`, einmal verfehlt = verfehlt). Kohlental „Höchstens 4 Depots“, Messingküste „Kein Turm-Ausbau über Stufe 2“. Sichtbar in Kampagne, beim Start, in der Ziel-Leiste (Stern mit Ring), Warnung am Bau-Schild und im Ausbau-Fenster, roter Hinweis beim Verfehlen. Sterne als Marken `{ win, lives, challenge }`, alte Zahlen bleiben erhalten. `SAVE_VERSION` 16 mit Migration. Bot-Tests: Herausforderung je Karte erreichbar (`challenge.test.js`) – v0.27.0

- SL-034 QA- und CEO-Befunde Lesbarkeit: Kampagne mit 3 Karten je Reihe und fester Fußleiste (Schwierigkeit, Zurück, Start). Niederlage mit einem Hauptgrund und Gebäude-Icon („Du hast keine Bolzenwerkstatt …“, `supplyGap` in `sim/breach.js`), keine Tipps, die dem Grund widersprechen (`endTips` in `sim/stats.js`). Depot-Vorschlag und Bauvorschau nennen Rohstofffelder („9 Turmplätze · 2 Wald“). Tests – v0.35.0
- SL-026 Teil 2 Ausbau stärker als Neubau (Checkliste 7, Balance-Auftrag): Stufe 1–2 aller 4 Türme günstiger und stärker, „Je Gold“ 0,95–1,15× Neubau (+23–84 % Wirkung). Schadens-Stufen brauchen im selben Maß mehr Munition („stärker, aber hungriger“). Gegner-LP der Kampagne neu: Kohlental 1,0, Messingküste 1,1, Kupferschlucht 1,05, Rostfluss 1,15, Eisenkessel 0,9, Messingküste klassisch Rampe bis ×2. Bot-Test je Karte: gleiche Bauliste mit Ausbau ≥ 5 Leben mehr oder Sieg statt Niederlage (`upgrade-value.test.js`), Bot-Modi `surplus` und `mixed` in `helpers.js` – v0.34.0
- SL-025 Boss-Auftritt: Karte „Ankündigung“ nach der Welle vor dem Boss, Karte „… ist da!“ beim Auftritt mit Fakten (`src/boss.js`, Test), Boss rot in der Wellenvorschau – v0.26.0
- SL-026 Teil 1 Turmstufen sichtbar: Ring der Stufen am Sockel (`tierCollar`), Modell ändert sich je Stufe bei allen 4 Türmen, Ausbau-Effekt mit „Stufe II“ (`upgradeAnim`, `upgradeBurst` in `render.js`), Wirkung mit Reichweite und Effekten (`towerPower`) und „Je Gold“ in der Vorschau (Tests) – v0.25.0
- SL-031 QA-Befunde Forschung, Tutorial und Verluste: Forschungsfenster ohne Labor zeigt „Labor wählen“, Tutorial-Schritt „Welle rufen“ wartet (`hold`), neuer Schritt „zweite Armbrust“ (`count` in `tutorial.js`), Bilanz und Toast nennen Verluste rot mit Grund, Wellenvorschau zeigt „Stärke“ zur letzten Welle (`waveStrength`, `strengthRatio` in `sim/waves.js`, Tests) – v0.24.0
- SL-030 Bauen sicher machen (Checkliste 10): Tippen setzt eine Vorschau, „✓ Bauen“ daneben baut (`confirmPlace()` in `placement.js`, Test), ein Finger verschiebt immer die Karte, Long-Press zieht die Vorschau, „✕ Auswahl aufheben“ links an der Bauleiste. Tutorial-Texte angepasst – v0.23.0
- SL-023 Netz-Bauvorschläge (Checkliste 4): Bis zu 3 Sterne markieren gute Depot-Plätze (Rohstoffe, Turmplätze am Pfad, getrennte Gebäude), die Vorschau zeigt neue Felder und neu versorgte Gebäude mit Text („+11 Felder · 5 am Pfad“), ein angetippter Turm zeigt seinen Lieferweg und das Depot mit Engpass. `src/netplan.js`, `networkWith()` in `sim/network.js` (Tests) – v0.22.0
- Fehlerbehebung: Der Alarm-Rand fing seit v0.21.0 alle Taps ab (CSS-Test) – v0.21.1
- QA-Befunde + SL-025 Teil 1 (Alarm): Überblick zum Start (Kamera zeigt die ganze Karte, dann Fahrt zum Start), Tor am Pfadende (`gateSpot` in `sim/map.js`, Test), roter Rand bei Leben-Verlust, Pfeil zum Tor mit „−N ♥“ (tippen = Kamera zum Tor), „Netz-Ansicht“, Tutorial-Text „Werkstatt“ – v0.21.0
- SL-027 Forschung als illustrierter Baum (Checkliste 7, Info-Pass Punkt 2): Äste als Spalten, eine Zeile je Tiefe, Linien (SVG) zu den Nachfolgern, Icon je Knoten (`drawTechIcon` in `icons.js`), Status-Farben, Detailkarte mit Wirkung, Kosten, Voraussetzung und Knopf „Erforschen“. `techDepth()` in `sim/tech.js` (Test) – v0.20.0
- SL-024 Teil 1 Wellenbilanz (Checkliste 5, Info-Pass Punkt 5): Karte nach jeder Welle mit Gold, Leben, Lieferungen, Versorgung, bestem Turm, Balkendiagramm „Gold je Welle“ und Engpass-Hinweis. `waveReport()` in `stats.js` rechnet aus der Wellen-Historie (alte Einträge ohne neue Felder zählen als 0, daher ohne Migration) – v0.19.0

- Info-Pass Teil 2 (FEEDBACK CEO, Punkt 1): Icons für alle 10 Güter und 7 Turm-Effekte (`src/icons.js`), Lieferungen als Marke mit Güter-Icon (Sprite je Gut, `drawImage`), Icons in den Zeilen des Infopanels. Test: jedes Gut hat ein Icon – v0.18.0

- Info-Pass Teil 1 (FEEDBACK CEO, Design-Grundsätze 8 und 9): Ziel-Leiste im HUD (Wellen, Boss-Welle, Sterne der aktuellen Leben, Karte beim Tippen; `goalModel` in `campaign.js`), Turm-Ausbau als Baum mit Knoten, Kosten und Schloss, Vorher/Nachher je Ausbau (`upgradeDelta`, „Wirkung“ = Schaden pro Minute über alle Treffer). Tests in `info-pass.test.js` – v0.17.0

- SL-022 Gestaffeltes Lernen im Kohlental: Stufen als Daten (`campaign.learn`, `src/sim/learn.js`): Depot nach der ersten Armbrust, Labor und Forschung nach Welle 2, Turm-Ausbau nach Welle 4. Gesperrtes ist ausgeblendet bzw. nennt den Zeitpunkt. Karte mit „Wozu?“ und „Wann?“ beim Freischalten (nicht während des Tutorials), goldener Puls am Knopf, Punkt am Reiter. `SAVE_VERSION` 15 mit Migration. Tests in `learn.test.js` – v0.16.0

- SL-021 Kurze Kampagnenkarten: Wellenplan und Forschung je Karte (`CONFIG.maps[id].campaign`), Boss in der letzten Welle, Endlos danach mit dem Gerüst. Kohlental 14 Wellen (Kette A, HP 90 %), Messingküste 15 Wellen (Ketten B und C, Wartung). Fremde Gebäude und Forschung sind ausgeblendet. Alte Partien laufen „klassisch“ weiter (Migration v14), Rekorde merken die Wellenzahl, ein Sieg schlägt jede Niederlage. Bot-Tests je Karte (`campaign-maps.test.js`). Grafik: Gelände mit Flecken, Grasbüscheln, Steinen, Bäumen mit Stamm und Schatten, Ufer mit Gischt – v0.15.0

- SL-020 Hauptmenü und Kampagnen-Gerüst: Hauptmenü beim Start (Weiterspielen, Neues Spiel, Kampagne, Schwierigkeit, Anleitung, Einstellungen), Kamera zieht hinter dem Menü über die Karte, Emblem mit Zahnrädern. Kampagne mit Freischaltung und 1–3 Sternen je Karte und Schwierigkeit (`src/campaign.js`, Tests), Sterne und „Neue Karte frei“ in der Statistik, ältere Siege werden Sterne. HQ als Fabrikhalle mit Rauch, Licht, Fahne, Schild und Netz-Puls; Schatten unter allen Gebäuden – v0.14.0

- SL-014 Wartungshalle (statt Reparaturwerkstatt, Regel in VISION §6): Forschung „Wartung“ (Logistik, nach Kette B), 90 Gold, Umkreis 3, nächste Halle zählt, 1 Eisen pro 30 s Welle, Modi Schnellfeuer (+25 % Feuerrate, gleiche Munition pro Minute) und Sparbetrieb (−30 % Munition). Infopanel mit Modus-Wahl, Linien zu gewarteten Türmen, Bauvorschau, Tipp. Bot mit 3 Hallen im Sparbetrieb gewinnt Welle 40 mit 7 statt 3 Leben (Schnellfeuer: 2 Leben) – v0.13.0

- SL-018 Spielgefühl-Pass: Bauvorschau am Finger (Reichweite, Mindestabstand, Netzradius, Ziehen + Loslassen baut, Bauleiste bricht ab, Baumodus mit 2-Finger-Kamera), Labor-Pause, Niederlage-Tipp mit Gegnerart und Konter (`stats.livesBy`), Wellenvorschau je Steg mit Stegnamen auf der Karte, gedämpfter Wellenknopf vor Tutorial-Schritt „wave“. Bots unverändert – v0.12.0

- SL-013 Schwierigkeit Leicht/Normal/Eisern (Werte in `config.js`, Wahl bei „Neue Partie“), Rekord je Karte und Schwierigkeit, Endlos-Modus nach dem Sieg (Wellen 31–40 im Kreis, mehr Gegner, +5 % LP je Welle, Leviathan alle 10 Wellen). Bots: Leicht – passiv verliert in Welle 4 statt 3, nur Armbrüste in Welle 18 statt 15; solider Bot gewinnt ohne Verlust. Eisern – solider Bot verliert in Welle 12. Endlos – solider Bot hält bis Welle 42 (Kohlental) bzw. 46 (Messingküste) – v0.11.0

- SL-012 Karte 2 „Messingküste“: 2 Pfade von 2 Stegen, die sich am HQ vereinen, Wasser (nicht bebaubar), nur 3 Kohlefelder, Lebenspunkte-Anstieg ab Welle 20 (`hpRamp`). Kartenwahl mit Vorschaubild und Rekord je Karte, Tipps mit Orten der Karte, Zielmodus „Erster“ zählt die Reststrecke bis zum Ausgang. Bot `SOLID_M` gewinnt Welle 40 mit 8 Leben (≈ 82 min), `PASSIVE_M` verliert in Welle 3 – v0.10.0

- SL-011 Statistik-Endscreen und Politur-Pass: Statistik mit Kennzahlen, Kills je Turmart, bestem Turm, Ausgaben je Bereich, Gütern, Lebenskurve, Tipp und Rekord; „Karte ansehen“; App-Icon, Startbilder und Startbildschirm im Spielstil; Boss-Tipps korrigiert; Politur-Tests (Texte ↔ Werte, Icons, Startbilder) – v0.9.0

- SL-017 Geführtes Tutorial: 9 Schritte als Daten in `config.js` (Spotlight auf Knopf, dann Feld), Countdown steht bis Welle 1, überspringbar, im Menü neu startbar, Fortschritt im Meta-Speicher. Tipps einmalig, mit ✕ schließbar, im Menü abschaltbar (`src/hints.js`). Warnungen bleiben – v0.8.4

- SL-010 Bot-Balancing, Langlauf-Test (40 Wellen headless ≈ 5 s, Schritt im Mittel < 0,1 ms), Performance-Messung im Browser (Endspiel: Zeichnen ≤ 7,2 ms bei Zoom 1, 1,6 ms herausgezoomt), Gelände in 2 Auflösungen, Entwickler-Anzeige, Gegner-Obergrenze. Solider Bot gewinnt Welle 40 mit 3–4 Leben, passiver verliert in Welle 3 – v0.8.3

- SL-009 Bosse (Dampfkoloss Welle 20, Eiserner Leviathan Welle 40, Brut beim Tod, Bossbalken) und Signalturm (+15 % Reichweite, Forschung Signaltechnik). Bot `SOLID_D` gewinnt Welle 40 mit 6 Leben – v0.8.2

- SL-008 Kette D: Kupfermine, Wickelei, Tesla-Spule (Kettenblitz, Ausbaulinien Kette/Überladung, Betäubung, Puls), Heiler, Labor mit Spulen, Sieg nach Welle 40. Bot `SOLID_D` (mit Ausgabe des Restgolds) gewinnt Welle 40 mit 4 Leben in ca. 80 min, ohne Kette D verliert er in Welle 36. Nachschub-Planung schneller (40-Wellen-Lauf ≈ 4 s statt 10 s) – v0.8.0

- SL-007 Kette C: Ölpumpe, Raffinerie, Flammenwerfer (Kegel, Brand, Ausbaulinien Glut/Druck mit Brandpfütze und Panzerbrecher), Flieger, Schildträger, Labor mit Brandöl, Sieg nach Welle 30. Bot `SOLID_C` gewinnt Welle 30 mit 6 Leben, ohne Kette C verliert er vorher – v0.7.0

- SL-006 Ausbaulinien für Armbrust und Mörser (je 2 × 3 Stufen, Bloons-Regel, Stufe 3 per Forschung „Meisterstufe“), Rauch/Verlangsamung, Haftminen, Mehrfachziele, Durchschlag. Bot mit Ausbau gewinnt Welle 20 gleich gut wie Bot mit mehr Türmen – v0.6.0

- SL-005 Kette B: Erzmine, Zeche, Schmelze (2 Eingänge), Gießerei, Dampfmörser (Fläche, Mindestabstand, Flugzeit), Panzerkäfer (Panzerung 4, 2 Leben), Labor mit Eisen (3 FP), Bauleiste mit Reitern, Sieg nach Welle 20. Bot `SOLID_B` gewinnt Welle 20 knapp, reine Armbrust verliert in Welle 15 – v0.5.0

- Schreibregeln (CEO-Auftrag): `GLOSSAR.md`, alle Spieltexte nach STANDARDS §10 gekürzt – v0.4.2
- Stil- und Stabilitäts-Pass (CEO-Auftrag): `theme.js`, Look nach ART.md, dezente Animationen, Wellenbanner, Fehlerbehandlung, Backup-Spielstand, Auto-Pause, Abriss-Bestätigung, Fuzz- und Determinismus-Test – v0.4.1
- SL-004 Technologiebaum v1 + Labor: Labor (Bolzen → FP), Baum mit 3 Ästen (Doppelschicht, Depot II/III, Lagerhaus, Munitionseffizienz, Notreserve; Kette B angekündigt), Depot-/HQ-Ausbau – v0.4.0
- SL-003 Lesbarkeit der Logistik: Netz-Ansicht mit Depot-Auslastung, Raten pro Minute, Zielmodi, Nachschub-Priorität, Munitionswarnung – v0.3.0
- SL-002 Wellenrhythmus: Früher rufen mit Bonus, Wellenvorschau, 40-Wellen-Gerüst, Schwarm; Sieg vorläufig nach Welle 15 (`victoryWave`) – v0.2.0
- SL-001 Spielbarer Kern-Loop: Karte Kohlental, Depot-Netz mit Durchsatz, Kette A, Armbrust mit Munition, Wellen 1–10, Sieg/Niederlage, Abriss 70 % – v0.1.0
- SL-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
