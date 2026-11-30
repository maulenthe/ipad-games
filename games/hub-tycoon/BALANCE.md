# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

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
