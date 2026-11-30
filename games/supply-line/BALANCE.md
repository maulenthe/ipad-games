# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-11-30 03:30 – v0.36.0 → v0.37.0, Kampagne, alle Schwierigkeiten (SL-029, Game-Agent)

Bots: Kohlental `LAB_K`, Messingküste `OPEN_M + CHAIN_B_M`, Kupferschlucht `TESLA_K`, Rostfluss `BRIDGE_R`, Eisenkessel `BOTH_E`, alle mit Ausbau (`spend`). Seeds ändern nichts (geprüft 1–2).

| Karte | Leicht | Normal | Eisern alt (LP 115 %) | Eisern neu (LP 100 %, 10 Leben) |
|---|---|---|---|---|
| Kohlental | Sieg 30 ♥, 21 Min. | Sieg 14 ♥, 23 Min. | Niederlage W12 | Sieg 4 ♥ |
| Messingküste | Sieg 30 ♥, 26 Min. | Sieg 14 ♥, 27 Min. | Niederlage W12 | Sieg 4 ♥ |
| Kupferschlucht | Sieg 30 ♥, 20 Min. | Sieg 19 ♥, 22 Min. | Niederlage W7 | Sieg 9 ♥ |
| Rostfluss | Sieg 30 ♥, 21 Min. | Sieg 15 ♥, 25 Min. | Niederlage W7 | Sieg 5 ♥ |
| Eisenkessel | Sieg 30 ♥, 18 Min. | Sieg 10 ♥, 23 Min. | Niederlage W10 | Niederlage W14 (Finale) |

Passiv auf Leicht: Niederlage in Welle 4 auf allen Karten. Befund: Die Bots liegen auf Normal nah an der Kante. Schon +3 % Gegner-LP lassen 4 von 5 Karten fallen (+5 %: 3 von 5). Darum hält Eisern in der Kampagne die LP von Normal, nur die 10 Leben machen es schwer. Das Finale braucht auf Eisern besseres Spiel als der Bot. Leicht bleibt entspannt (auch mit LP 85 % 29–30 ♥).

## 2026-11-30 02:11 – v0.30.0, Kampagne Normal, Seeds 1–5

| Karte | Bot | Sieg | Min. | Leben | Türme / Ausbau | 1. Lebensverlust | Befund |
|---|---|---|---|---|---|---|---|
| Kohlental | passiv / Wirtschaft zuerst | 0/5 | 6–7 | 0 | 2 / 0 | Welle 2 | Wirtschaft ohne Türme fällt in Welle 3 |
| Kohlental | LAB + Ausbau | 5/5 | 22,4 | 17 | 23 / 10 | Welle 14 (Boss) | Welle 3–13 ohne Gefahr |
| Kohlental | LAB ohne Ausbau | 5/5 | 22,5 | 12 | 23 / 0 | Welle 14 | 669 Gold am Ende übrig |
| Kohlental | 4 Armbrüste + nur Ausbau | 0/5 | 18,2 | 0 | 4 / 16 | Welle 10 | Ausbau ersetzt keinen Turm |
| Messingküste | OPEN_M + CHAIN_B_M | 5/5 | 27,3 | 18 | 15 / 10 | Welle 10 | passt, 4 Mörser |
| Kupferschlucht | TESLA_K | 5/5 | 23,0 | 17 | 10 / 20 | Welle 7 | Gegner-LP +10 % → Niederlage Welle 6 |
| Kupferschlucht | TESLA_K ohne Ausbau | 0/5 | 23,2 | 0 | 10 / 0 | Welle 7 | 1061 Gold am Ende übrig |
| alle 3 | Referenz auf Eisern / Leicht | 0/3 / 3/3 | 10–23 / 21–26 | 0 / 30 | – | – | Eisern: Kupferschlucht fällt in Welle 7. Seeds ändern nichts. |
