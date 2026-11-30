# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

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
