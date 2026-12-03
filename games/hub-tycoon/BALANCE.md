# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-03 – v0.41.0 „Richtung 2.0“ (CEO-Push, neue Wirtschaft)

Alle älteren Messungen unten gelten für die alte Wirtschaft (bis v0.34.2) und sind nur noch Geschichte.
Bots: `tests/bots.js` (echte Sekunden bei 1×). Prüfung: `tests/first-minutes.test.js`.

| Messung (Freies Spiel, 1×) | v0.34.2 | v0.41.0 |
|---|---|---|
| Flug Berlin–Paris | 102 s (Kapitel 1), 11,5 s (frei) | 6,4 s |
| Erste Landung nach dem Start | 109 s (Kapitel 1) | 3 bis 8 s |
| Erste Woche mit Gewinn | nie in 10 Minuten | nach 56 s |
| Zweites Flugzeug (aktiver Bot) | – (Geld für 8 Flugzeuge ab Sekunde 0, jedes mit Verlust) | nach 86 s |
| Unternehmenswert nach 10 Minuten (aktiv) | sinkt von 2,03 auf 1,93 Mio € | steigt von 0,19 auf 1,70 Mio € |
| Käufe und Einsätze in 10 Minuten (aktiv) | 2 beim Aufbau, danach keine sinnvolle | 19 |
| Passiv (1 Route, 1 Flugzeug) | verliert jede Woche Geld | verdient, verliert aber Ruf: Ende nach 30 Minuten |
| Untätig (keine Route) | Ende nach etwa 5 Minuten (frei) | Ende nach 8 Minuten |
| Überdehnt (alle Routen, 1 Flugzeug) | nicht gemessen | Ende nach 5 Minuten |

| Kapitel (aktiver Bot / 1 Flugzeug / untätig) | Dauer | Passagiere | Sterne |
|---|---|---|---|
| Berlin–Paris | 7,5 min | 6.564 / 2.740 / 0 | 3 / 1 / 0 |
| Europanetz | 15 min | 50.956 / 10.890 / 0 | 3 / 0 / 0 |
| Alpenkreuz | 20,5 min | 58.546 / 9.962 / 0 | 3 / 0 / 0 |
| Transatlantik (1 Widebody / 2 / keiner) | 15 min | 10.436 / 13.313 / 0 | 2 / 3 / 0 |

Befund: Die ersten 10 Minuten sind eine positive Schleife. Offen: Mittelspiel (28 Flugzeuge nach 30 Minuten ist zu viel, HT-104).
Der aktive Bot schafft in Europanetz und Alpenkreuz die 3 Sterne mit großem Abstand: Ziele nach einem Spieltest von Hand anheben (HT-108).

## 2026-12-02 08:00 – v0.32.0 (unverändert)

| Messung | Ergebnis | Befund |
|---|---|---|
| `scenario-balance.test.js` + `finance.test.js` | 10 von 10 grün | Stand wie 01.12. 08:03 |

Befund: Kein neuer Code seit 01.12. Kein neuer Auftrag, vier Balance-Aufträge offen.

## 2026-12-01 08:03 – v0.32.0 (unverändert), Pleite-Warnung, Seeds 1/3/7/17/31 (alle gleich)

| Szenario / Strategie | Ergebnis | Warnung „Pleite in N Wo.“ (Tage sichtbar, kleinster Wert) |
|---|---|---|
| Europanetz gestaffelt Billig / Premium | 3 ★, 21 Min. | 49 / 42 von 630 Tagen, 45 / 77 Wo. |
| Europanetz 1 Route Billig / Premium | 0 ★, keine Pleite | 623 / 560 von 630 Tagen, 85 Wo. |
| Alpenkreuz gestaffelt Billig / Premium | 2 ★, 24 Min. | 77 / 84 von 721 Tagen, 11 / 24 Wo. |
| Transatlantik 1 Widebody gekauft / geleast | 1 ★, 24,3 Min. | Tag 7: 10 Wo. / 15 Wo. |
| Transatlantik 2 Widebodies geleast | Pleite Min. 5,6 / 17,5 | Tag 7: 8 Wo. |

Befund: Die Warnung steht auch bei gutem Spiel und weit über dem Szenario-Ende (Auftrag). Die drei älteren Aufträge gelten weiter.

## 2026-12-01 04:57 – v0.32.0 (unverändert), Freies Spiel mit ruhigem Start, Seeds 1/3/7/17/31 (alle gleich), 84 Tage

| Netz | Wartende max. | Tag zu Tag (Median / 90 %) | Warnung „Terminal voll“ |
|---|---|---|---|
| LON–PAR, 2 Narrowbodys | 79 | 47–49 % / 66–73 % | nie |
| BER–PAR, 1 Turboprop | 66 | 24–27 % / 74–75 % | nie |
| Dreieck LON–PAR–BER, je 1 Flugzeug | 320 / 320 / 200 | 17–27 % / 43–54 % | BER 7× je 0,8–1,5 Tage im 6-Tage-Takt |
| Gleich, `overloadConfirmDays` 1 → 2 | – | – | BER 4× je 0,2–0,5 Tage |

Befund: Die Zahl springt mit jeder Abholung (Sägezahn). Die Warnung ist echt: Im Netz werden 1162 Passagiere abgewiesen (9 %), der Ruf bleibt 98. Kein neuer Auftrag, die drei offenen Aufträge gelten weiter.

## 2026-12-01 01:57 – v0.32.0, Seeds 3/17/31 (alle Seeds gleich)

| Szenario / Strategie | Ergebnis | Befund |
|---|---|---|
| Europanetz untätig / 1 Route / 2 Routen | Ruf Min. 7 / 0 ★ / Billig 1 ★, Premium 0 ★ | passiv verliert |
| Europanetz 4 Aktionen bis Min. 3, dann nichts | 3 ★, 94 Tsd. (Ziel 85 Tsd.), Kasse 4,4 / 7,6 Mio. € | unverändert, Auftrag offen |
| Alpenkreuz 4 Aktionen | 2 ★, 76–81 Tsd. | gestaffelt |
| Transatlantik untätig / 1 Widebody | Ruf Min. 1,9 / 1 ★, Kasse am Ende 6,7–10,7 Mio. € | passiv verliert |
| Transatlantik Kauf / Leasing (2. Widebody ab Tag 84) | 3 ★ ab Min. 23,0 / ab Min. 17,0, Partie 24,3 Min. | Leasing schneller, Kauf +6 Mio. € (Premium) |
| Transatlantik 2 Widebodies geleast ab Tag 0 | Pleite Min. 5,6 (Billig) / 17,5 (Premium) | Fehler wird bestraft |
| Freies Spiel 52 Wo.: Dreieck still / + Flugzeuge / + Flughafen | Wert 5,16 / 4,28 / 5,59 Mio. € | Flugzeuge senken Wert weiter |

Befund: Die drei offenen Balance-Aufträge gelten weiter. Kein neuer Auftrag.

## 2026-11-30 07:58 – v0.25.1, Szenarien, Seeds 1/3/7/17/31 (alle Seeds gleich)

| Szenario / Profil | untätig | 1 Route | nur Turboprops | gestaffelt (4 Flugzeuge bis Min. 3) | aktiv (jede Minute Stadt oder Flugzeug) |
|---|---|---|---|---|---|
| Europanetz Billig | Ruf, Min. 7 | 0 ★ | Pleite Min. 19 | 3 ★, 94 Tsd. Pass., 4,3 Mio. € Kasse | 3 ★, 133 Tsd. |
| Europanetz Premium | – | 0 ★ | 0 ★ | 3 ★, 91 Tsd., 7,6 Mio. € | 3 ★, 140 Tsd. |
| Alpenkreuz Billig | Ruf, Min. 7 | 0 ★ | Pleite Min. 8 | 2 ★, 78–83 Tsd. | 2 ★, 100 Tsd. |
| Alpenkreuz Premium | – | 0 ★ | Pleite Min. 8 | 1–2 ★, 62–77 Tsd. | 2 ★, 89 Tsd. |
| Freies Spiel 52 Wo.: 1 Route / Dreieck ohne Ausbau | – | +14 Tsd. €/Wo., Wert 2,52 Mio. | – | Dreieck +72 Tsd. €/Wo., Wert 5,16 Mio. | Dreieck + 6 Flugzeuge: Wert 4,28 Mio. |

Befund: Europanetz gibt 3 ★ ohne Aktion nach Minute 4. Erste Route trägt sich seit v0.25.1. Stillstand schlägt weiter Wachstum (Auftrag „Neue Städte“ offen). Neue Stadt mit Narrowbody ab 600 Tsd. € Kasse: Pleite.

## 2026-11-30 04:58 – v0.25.0, Freies Spiel, Seeds 1–5 (alle Seeds gleich), 52 Wochen

| Strategie | Profil | Ergebnis | Gewinn/Woche W12 → W52 | Wert Start → W52 | Reputation W52 |
|---|---|---|---|---|---|
| nur BER–PAR, Start-Turboprop | Klassisch | keine Pleite | −13 → −13 Tsd. € | 2,13 → 1,24 Mio. € | 16 |
| nur BER–PAR, Start-Turboprop | Billig | Ruf-Niederlage Tag 119 | −7 Tsd. € | – | 0 |
| Dreieck, 3 Turboprops | Klassisch | keine Pleite | −5 → +3 Tsd. € | 1,56 Mio. € | 7 |
| Dreieck, Turboprop + 2 Narrowbody | Klassisch / Billig / Premium | keine Pleite | +45 / +35 / +54 Tsd. € | 3,65 / 3,12 / 4,29 Mio. € | 67–72 |
| Dreieck + jede neue Stadt (ab 600 Tsd. €) | Klassisch / Billig | keine Pleite | +38 → +42 / +16 → +17 Tsd. € | 2,44 / 1,83 Mio. € | 29–32 |
| Dreieck + jede neue Stadt (ab 250 Tsd. €) | Klassisch | Pleite Tag 77 | – | – | 47 |
| Städte-Takt | – | – | – | – | Tag 7, dann alle 14 Tage: passt |

Befund: Stillstand im Dreieck schlägt Wachstum. Neue Route = 320 Tsd. € für 1–9 Tsd. € Wochengewinn.

## 2026-11-30 02:11 – v0.22.0, Freies Spiel, Profil Klassisch, Seeds 1–5 (alle Seeds gleich)

| Strategie | Ergebnis nach 52 Wochen | Routen / Flugzeuge | Wert Start → Ende | Gewinn letzte Woche | Befund |
|---|---|---|---|---|---|
| 1 Route BER–PAR, 2 Flugzeuge | keine Pleite | 1 / 2 | 1,79 → 0,82 Mio. € | −21 Tsd. € | Verwaltung 20 Tsd. € > Umsatz-Rest |
| Start-Turboprop BER–PAR (Woche 12) | – | 1 / 1 | – | −13 Tsd. € | 47 Passagiere/Woche geben auf |
| 2 Turboprops LON–PAR (Woche 12) | – | 1 / 2 | – | −7 Tsd. € | beste erste Route, trotzdem Minus |
| wachsen (`grow`) | keine Pleite | 2 / 6 | 1,49 → 2,10 Mio. € | +11 Tsd. € | Hub nie gebaut, Kasse zu knapp |
| jede neue Stadt anschließen (ab 400 Tsd. €) | keine Pleite | 10 / 4 | – | +5 Tsd. € | Reputation 42, 254 überfüllte Flughafen-Tage |
| jede neue Stadt anschließen (ab 150 Tsd. €) | Pleite Tag 119 | 10 / 4 | – | +1 Tsd. € | Pleite nur bei Überdehnung: passt |
| Städte-Takt | – | – | – | – | Tag 7, dann alle 14 Tage: passt. Auslassen kostet nur einmal −2 Reputation |
| Wartende (Tag zu Tag) | – | – | – | – | Schwankung Median 27–49 %, 90 %-Wert 145–160 % |
