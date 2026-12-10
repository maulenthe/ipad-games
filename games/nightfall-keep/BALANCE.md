# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-10 – v0.83.0, Belagerung fragt wieder (NK-Lead), Normal, Bot-Test Seeds 1–10

- Neu: `siege.hp` = Gegner-LP +x je Belagerungsnacht (`enemyHpFactor` in `sim/waves.js`, HUD „+ % LP“).
- Graupass 0,15: `siegeBot` 10 / 10 gewonnen, 1–3 Gebäude in Nacht 6–12 verloren (vorher 0). `villageBot` (Seeds 1, 3, 7): 2 / 3 gewonnen, 7–8 verloren.
- `troopBot` fiel ab 0,12 in Nacht 7 (Mauer gebrochen): Er steckte jedes Gold in neue Kasernen, nie in Ritter oder Steinmauer. Neu baut er ab Nacht 6 zuerst Mauer und Ritter aus → Graupass 3 / 3 gewonnen (0–1 verloren), Frostmark unverändert.
- Rabenhöhe: ohne LP-Zuwachs verliert `siegeBot` schon 0–9 Gebäude (8 / 10 Seeds mit Verlust; Seed 7 war die Ausnahme). 0,03: bis 22 verloren, 0,05: 2 / 10 Niederlagen → bleibt 0.
- Kronland (Lernkarte) nutzt die Runden aus `campaignAssaults`, keinen zweiten Akt → bleibt.

## 2026-12-10 – v0.82.0, NK-103 Vorhut plündert (NK-Lead), Normal, Seeds 1–20, alle zehn Karten

- `siegeBot`: 1 / 200 verloren (Furt, Nacht 11; v0.81: 2). Beute je Partie 0–10 Gold (Tiefwald 9,8, Furt 6,8): Die gute Burg schützt ihre Häuser.
- `villageBot` (kein Mauerbau an neuen Straßen): Beute bis 11 Gold je Partie (Tiefwald). Niederlagen wie vorher am Ende der Belagerung (Steinkrone, Klippenwacht, Nachtzinne).
- Test: Frostmark Seed 11, drei Häuser an der neuen Straße → 3 Häuser geplündert, −21 Gold.

## 2026-12-10 – v0.81.0, NK-101 Rabenhöhe (NK-Lead), Normal, `siegeBot`, Seeds 1–40

- v0.80.1: 2 Niederlagen in Seeds 1–20 (Seed 10, 11, Nacht 5, Hügelpfad). Der Bot-Turm auf dem Westhügel stand an der Mauer und brannte jede Nacht; Gold je Morgen nur 6–32.
- Bot-Türme 60 px hinter die Mauer (alle Karten): Rabenhöhe 0, aber Furt 5 und Klippenwacht 7 statt 1 → verworfen.
- Westhügel von (−190, 150) nach (−230, 130) (≈ 100 px vom Hügelpfad): Rabenhöhe 0 / 40 verloren; `villageBot` 1 / 10 (Nacht 15), passiv fällt in Nacht 1–3.

## 2026-12-09 – v0.80.1, NK-099 Rabenhöhe (NK-Lead), Normal, `siegeBot`, Seeds 1–20

- v0.80.0: 4 Niederlagen (Seed 5, 10, 11 in Nacht 5; Seed 14 in Nacht 7). Das Start-Haus stand 66 px neben dem Hügelpfad und brannte ab Nacht 2 jede Nacht.
- Start-Haus nach (−140, 60) (≥ 100 px von jeder Straße): 3 Niederlagen, Einkommen 49 → 56 Gold je Nacht.
- Nacht 5 mit einem Schamanen je Straße statt zwei: 2 Niederlagen (Seed 10, 11, Nacht 5, Hügelpfad, Schildträger) → NK-101.

## 2026-12-09 – v0.80.0, Vorhut plündert nur (NK-Lead), Frostmark Normal, Seeds 1–30

- Fall (QA): `villageBot` bis Nacht 2, Tag 3 ohne Bau, Nacht 3.
- v0.79.0: 7 Niederlagen, 5 davon mit Vorhut (Vorhut + bekannte Straße zugleich überfordern die Türme; jede Straße allein hält).
- Nur Schadensgrenze (Burg nie unter 50 % durch die Vorhut): weiter 5 mit Vorhut. Vorhut 15 s später: 0 mit Vorhut, 2 ohne (gebrochene Palisade an bekannter Straße).
- Seed 11: tiefster Stand der Burg 88/260 LP, Nacht überlebt. Passive Bots fallen auf Nebelmoor, Rabenhöhe, Klippenwacht, Dornwald jetzt in Nacht 3 statt 2, auf Nachtzinne bis Nacht 4.

## 2026-12-09 – v0.79.0, NK-097 Vorhut auf jeder Straße (NK-Lead), Normal, Seeds 1–20, alle zehn Karten

`siegeBot`, 200 Partien. Wert: verlorene Partien (Nacht des Falls).

| Stand | Verloren | Frühe Niederlagen (≤ Nacht 5) |
|---|---|---|
| v0.78.0 | 15 / 200 | 5 (Frostmark 5/10/11 in Nacht 3, Rabenhöhe 5 in Nacht 4, 10 in Nacht 3) |
| + Vorhut beim ersten Angriff je Straße | 11 / 200 | 3 (Rabenhöhe 5, 10, 11) |
| + `siegeBot` baut in der Belagerung erst Türme, dann Häuser | 7 / 200 | 3 (Rabenhöhe 5, 10, 11) |

Befund: Frostmark fiel mit Zufall in Nacht 3, wenn die ersten zwei Oger über eine Straße kamen, die noch nie angegriffen war (kein Turm dort, Gold < 15). Jetzt ist der erste Angriff je Straße ab Nacht 2 die Vorhut (70 %, kein Endgegner). Das Wachtor hilft dem Bot nicht: Es wirkt nur mit Truppen. Offen (NK-099): Rabenhöhe Seed 10/11 fällt in Nacht 3 – Hügelpfad mit Schamane bricht durch, die Bot-Häuser stehen an den Straßen und brennen ab (am Ende 0–1 Haus). Passiv fällt weiter früh (Kronland Nacht 3–4, sonst ≤ 3).

## 2026-12-09 – v0.77.0, NK-088 Ringmauer (NK-Lead), Normal, Seeds 1/3/7/11

`siegeBot` gegen `ringBot` (= `siegeBot` + ab Nacht 2 je Umweg eine Ringmauer vom nächsten Mauerende über die Ecke des Umwegs hinaus). Wert: Gegner um die Mauer gelaufen (ganze Partie) · niedrigste Burg-LP · Gold für den Ring.

| Karte | `siegeBot` | `ringBot` |
|---|---|---|
| Frostmark | 71 / 50 / 57 · 122 / 230 / 218 LP | 3 / 7 / 23 · 158 / 224 / 242 LP · 30–50 Gold |
| Rabenhöhe | 0–1 · 255–260 LP | 0 · 206–260 LP · 20–30 Gold |

Befund: Der Ring wirkt gegen Wölfe (Frostmark −60 % bis −95 % Umwege) und ist billig; Kosten bleiben (10 Gold je 160 Weltpunkte). Auf der Heide laufen fast keine Gegner herum. Fehler gefunden und behoben: Dieselbe Ringmauer ließ sich mehrfach bauen. Offen: Seed 11 fällt mit beiden Bots (Frostmark Nacht 3, zwei Oger; Rabenhöhe Nacht 12) – die Bots bauen kein Wachtor.

## 2026-12-09 – v0.76.0, NK-095 „Neuer Weg“ (NK-Lead), Normal, Seeds 1/3/7/11

`siegeBot` bis zum Tag vor der neuen Straße, dann drei Spielweisen an der neuen Straße. Wert = niedrigste Burg-LP in der ersten Nacht der Straße (Mittel der Überlebenden).

| Karte | voll (Mauer + Türme) | nur Mauer: vorher → jetzt | nichts: vorher → jetzt |
|---|---|---|---|
| Weidenfurt | 100 % | 58 % → 87 % | 1/4 fällt, 75 % → 0/4, 74 % |
| Nebelmoor | 100 % | 78 % → 92 % | 78 % → 92 % |
| Frostmark | 83–100 % | 83 % → 100 % | 2/3 fallen, 61 % → 1/3, 80 % |
| Rabenhöhe | 100 % | 75 % → 98 % | 75 % → 98 % |
| Dornwald | 100 % | 92 % → 100 % | 92 % → 100 % |

Befund: Ohne Mauer endete die Partie an der neuen Straße oft in einer Nacht (nach 9–11 Nächten Bauzeit). Jetzt kommt in der ersten Nacht nur die Vorhut (`newRoadShare` 0,7, kein Endgegner); ab der zweiten Nacht die volle Stärke. Ein Fehler kostet Burg-LP, beendet aber selten die Partie.

## 2026-12-02 05:00 – v0.31.0 (unverändert), Kronland, Seeds 3/7/13/17/31

| Messung (Burg-LP = niedrigster Wert, Median) | Normal | Anspruchsvoll |
|---|---|---|
| turtle mit Feuerfallen (5–6 Fallen ab Nacht 5) | 5/5, 158 LP | 5/5, 164 LP |
| turtle ohne Feuerfallen | 5/5, 156 LP | 5/5, 116 LP (min. 62) |
| Mauer / Langbogen | 5/5, 156 / 212 LP | 5/5, 148 / 180 LP |

Befund: Die Feuerfalle (10 Gold) lohnt sich auf Anspruchsvoll (+48 LP Median). Bot-Tests grün (17/17). Kein neuer Auftrag, zwei Balance-Aufträge offen.

## 2026-12-01 08:03 – v0.31.0 (unverändert), Seeds 3/7/13/17/31

| Messung | Ergebnis | Befund |
|---|---|---|
| Kronland Normal: passiv / gierig / turtle / solid / Mauer / Langbogen | 0/5 N2 / 0/5 N2 / 5/5 158 / 5/5 156 / 5/5 156 / 5/5 212 LP | unverändert |
| Kronland Anspruchsvoll: turtle / solid / Mauer / Langbogen | 5/5 164 / 1/5 / 5/5 148 / 5/5 180 LP | Auftrag Eroberung offen |
| Steinkrone Normal: alle Bauer-Bots | Ziel nie erreicht, Burg-LP ≥ 248 von 260 | Auftrag Burgbau offen |
| Gold am Morgen übrig, Nacht 8–10 (Seed 3) | Langbogen 37–125 · turtle 34–72 · solid 1–47 · Mauer 0–5 | Langbogen-Bot findet spät nichts zu kaufen |
| Nachtlänge Nacht 1 → 10 | 20 → 288–310 s | im Ziel |

Befund: Keine Änderung seit 04:57. Kein neuer Auftrag, zwei Aufträge offen.

## 2026-12-01 01:57 – v0.31.0, Seeds 3/7/13/17/31 (Burg-LP = Median der niedrigsten LP)

| Messung | Ergebnis | Befund |
|---|---|---|
| Kronland Normal: passiv / gierig | 0/5, Nacht 2 | passiv verliert |
| Kronland Normal: archer / wall / turtle / solid | 5/5 · 212 / 156 / 158 / 156 LP | 4 Langbögen + 2 Häuser am besten |
| Kronland Anspruchsvoll: archer / wall / turtle / solid | 5/5 180 / 5/5 148 / 5/5 164 / 1/5 | Vielfalt mit Eroberung verliert |
| solid Anspruchsvoll ohne Eroberung / Beute 60 / `perRegion` 0,06 | 4/5 (108) / 4/5 (74) / 2/5 | Auftrag Beute |
| Feuerfallen (turtle mit / ohne) | Normal 158 / 156 · Anspruchsvoll 164 / 116 | Fallen wirken erst bei Druck |
| Nachtlänge Kronland (Nacht 1 → 10) | 20 → 291 s, Partie 26,6 Min. Nachtzeit | im Ziel |
| Steinkrone: Burg-LP aller Bots / Stufe 3 (Steinmetz-Bot) | ≥ 238 von 260 / Nacht 8–10 | kein Druck, Auftrag Burgbau |
| Steinkrone Burgbau 45/70 / ×1,5 Gegner | Stufe 3 Nacht 9–10, 5/5 / LP 62–260, 4/5 | Kosten passen, Druck offen |

## 2026-11-30 – NK-036, Endlos auf Normal

| Seeds | 3 | 7 | 13 | 17 | 31 | Median |
|---|---|---|---|---|---|---|
| Niederlage | Nacht 33 | Nacht 36 | Nacht 44 | Nacht 36 | Nacht 41 | Nacht 36 |

`solidBot` spielt bis zum Ende. Eine Stufe bringt alle zwei Nächte 40 % der Grundzahl an zusätzlichen Gegnern. Bei 25 % lag der Median im aktuellen Spiel bei Nacht 45.

## 2026-11-30 07:58 – v0.23.0, Kronland, Seeds 3/7/13/17/31 (Burg-LP = Median der niedrigsten LP von 260)

| Bot | Normal | Gegner ×1,5 | Gegner ×2,0 | Befund |
|---|---|---|---|---|
| passiv / gierig | 0/5, Nacht 2 | – | – | passiv verliert |
| `archerCampaignBot` (4 Langbogen St. 3) | 5/5, 244 LP | 5/5, 196 LP | 5/5, 204 LP | dominiert |
| `wallCampaignBot` | 5/5, 188 LP | 5/5, 28 LP | 1/5 | Mauern schwächer |
| turtle + Steinmauer + Langbogen | 5/5, 260 LP | 5/5, 128 LP | 2/5 | Mauern kosten Turm-Gold |
| gleich, Synergie Reichweite 80 → 120 | – | Mauer 188 / Mauer+LB 236 LP | Mauer 3/5 / Mauer+LB 4/5 | Auftrag |
| `turtleBot` mit / ohne Feuerfallen | 5/5 / 5/5 | 5/5 / 4/5 | – | Fallen nur bei Druck spürbar |
| Nachtlänge (1×, Seed 7, Nacht 1/5/10) | 20 / 144 / 294 s | – | – | Nacht 7–10: 50–93 s nur 1 Gegner (QA-Auftrag offen) |
| Steinkrone, alle Abwehr-Bots | Burg-LP min. 200–260 | – | – | wenig Abwehrdruck, Ziel ist der Burgbau |
