# Balance-Messungen

Der Balance-Agent misst per Bot-Simulation (Skripte außerhalb des Repos). Neueste Messung oben. Datei unter 120 Zeilen halten.

## 2026-12-20 – v0.153.0, „Schwerer“ (Gesellschafter: zu viel Gold, zu wenig Gefahr), Normal, Seeds 1–4, alle Karten

Hebel: `economy.castleIncome` 30 → 26 · `nights.keepDamage` 1,3 (neu: Schaden an der Burg) · `campaigns.<karte>.pressure` (neu: Gegner je Gruppe) · `difficulty.hard.enemies` 1,25 → 1,12.
Wert je Karte: tiefste Burg-LP in % je Seed / verlorene Gebäude. „ohne Mauer“ = `noWallBot` (gleiches Dorf, keine Straßenmauer).

| Karte | Druck | vorher gut (v0.152) | gut (`siegeBot`, Steinkrone `citadelBot`) | ohne Mauer | passiv fällt |
|---|---|---|---|---|---|
| Kronland | 1,4 | 100 % / 0 | 4/4 · 100, 80, 100, 100 / 0–6 | 4/4 · 100 % | N1 |
| Graupass | 1,05 | 100 % / 2–6 | 4/4 · 70, 88, 37, 67 / 7–14 | 3/4 (fällt N7) · 50–86 | N1 |
| Steinkrone | 1,8 | 98–100 / 5–6 | 4/4 · 76–81 / 4 | 4/4 · 100 % (Türme reichen) | N4 |
| Weidenfurt | 1,15 | 100 % / 0–3 | 4/4 · 19, 80, 68, 68 / 9–11 | 1/4 (N8–11) | N1 |
| Nebelmoor | 1,0 | 89–100 / 7–12 | 4/4 · 100, 86, 90, 90 / 9–14 | 1/4 (N5–6) | N1 |
| Frostmark | 1,05 | 100 % / 3–6 | 4/4 · 100, 100, 91, 97 / 1–11 | 4/4 · 21–67 | N1 |
| Rabenhöhe | 1,05 | 97–100 / 0–1 | 4/4 · 96–100 / 1–5 | 4/4 · 68–71 | N1 |
| Klippenwacht | 0,95 | 98–100 / 4–15 | 4/4 · 94–100 / 7–15 | 4/4 · 69–100 | N1–3 |
| Dornwald | 0,85 | 3/4 · 2–71 | 4/4 · 84, 68, 80, 25 / 2–6 | 4/4 · 92–100 / 8–11 | N1–3 |
| Nachtzinne | 1,2 | 65–100 / 1–12 | 4/4 · 100, 54, 100, 76 / 5–15 | 2/4 (N4, N12) | N1 |

Befund: Das gute Dorf gewinnt 40/40, die Burg wird auf jeder Karte getroffen. Der Mauerfehler kostet auf 7 Karten (4 Karten mit Niederlagen, 3 mit deutlich tieferer Burg). **Offen (NK-191):** Steinkrone, Dornwald und Kronland bestrafen ein Dorf ohne Mauern nicht; Frostmark, Rabenhöhe und Klippenwacht sind für das gute Dorf noch nicht „knapp“ (Burg ≥ 91 %). Die Karten kippen steil: Graupass 1,05 → 1,15 = 0/4 Siege; mehr Druck nur mit Messung. `keepBot` (früher Burgbau) fällt in 5 von 20 Partien (Graupass 2, Furt, Klippe, Nachtzinne): früher Burgbau ist ein Risiko. Furt „Anspruchsvoll“: `siegeBot` 1 von 5.

## 2026-12-16 – v0.147.0, NK-187 Felsfelder (NK-Lead), Normal, Seeds 1–4, alle Karten

Vorher (v0.146.0) und nachher gleich: passiv 0/4 auf jeder Karte; `siegeBot` 4/4 überall, Dornwald 3/4. Die Felsfläche wird kleiner (nie über den alten Kreis), Wege und Steinmetz-Plätze ändern sich kaum.

## 2026-12-16 – v0.145.0, NK-185 Hügel als Höhenzüge (NK-Lead), Weidenfurt „Anspruchsvoll“, Seeds 1–12

`siegeBot` gewonnen: vorher 8/12 (Seeds 1–5: 3/5). Grat ohne Ausrichtung, im alten Kreis: 5/12 (Hügelplatz an der Straße 7–18 px weiter weg). Sporn zur Straße mit `grow` 1,15: 10/12 (zu leicht). Gewählt `grow` 1,05 (Sporn ≈ alter Kreis): 8/12, Seeds 1–5: 3/5. Fläche je Hügel 0,7–1,0 × alter Kreis. Ringwahl: Dornwald Seed 1 bietet jetzt nur einen Ring (der billige schützt alles); der Test nutzt Nachtzinne.

## 2026-12-15 – v0.130.2, NK-167 Bot hält den Mauerplatz frei (NK-Lead), Anspruchsvoll, Seeds 1–3

Fehler: `towers()` stellte den ersten Bogenturm bis 58 px an `front(path)`; danach scheiterte `wallRoads` („Hier steht schon etwas an der Straße“), die Straße blieb ohne Mauer. Fix: Ohne Palisade hält der Turm `CONFIG.placement.spacing` Abstand. `siegeBot` vorher → nachher (Nacht des Falls): Nebelmoor 1/8/5 → 9/9/5 · Frostmark, Weidenfurt, Graupass gleich. Normal: alle Bot-Grenzen in `maps.test.js` halten; Frostmark Seed 11 hält die Vorhut jetzt an der Mauer (tiefste Burg-LP 212 statt unter 195), der Test prüft den Schaden an Seed 6.
Anspruchsvoll, Seeds 1–5, gewonnen `siegeBot` / `fortressBot`: Nebelmoor 1/5 / 2/5 (Seed 3 fällt in Nacht 5) · Rabenhöhe 4/5 / 4/5 · Klippenwacht 0/5 / 3/5. **Entscheidung:** keine Änderung – schwer, aber mit Festung gewinnbar; auf der Klippenwacht entscheidet der Ring.

## 2026-12-15 – v0.128.0, NK-161 Entscheidet die Festung eine Partie? (NK-Lead), Seeds 1–3 (Anspruchsvoll 1–5)

Tiefste Burg-LP `siegeBot` → `fortressBot`, Normal: Dornwald 104/196/180 → 228/204/180 · Frostmark 212/254/232 → 260/254/260 · Klippenwacht 260/260/246 → gleich · übrige Karten 260 (beide). Anspruchsvoll gewonnen `siegeBot` → `fortressBot`: Weidenfurt 1/3 → 3/3 · Klippenwacht 0/3 → 1/3 · Frostmark 3/3 → 1/3 (Ring ab Nacht 3 kostet die Türme, Nacht 5–6). Anspruchsvoll `troopBot`: Nebelmoor 5/5 (98–100 %), Dornwald 5/5 (72–100 %), dort `siegeBot` 2/5 bzw. 0/5. Nebelmoor „Anspruchsvoll“ Seed 1 fällt in Nacht 1: Bot-Fehler (`towers()` setzt den Turm auf den Mauerplatz, die Mauer passt nicht mehr).
Versuch verworfen: Plünderer plündern in der Belagerung (wie die Vorhut). Sie verlassen die Straße, der Druck auf die Burg sinkt (Dornwald `siegeBot` tiefste LP 104 → 180, Seed 7: 180 → 236); geplündert 0–134 Gold je Partie. **Entscheidung:** keine Änderung. Der Ring zählt, wo Druck ist; ob Normal in der zweiten Hälfte härter wird, entscheidet Mauritz.

## 2026-12-15 – v0.127.2, Weidenfurt „Anspruchsvoll“ (NK-Lead), Seeds 1–5

`CONFIG.campaigns.ford.startingGoldBonus` 40 → 80 (Vorschlag Balance). `siegeBot` „Anspruchsvoll“: Seeds 1, 4, 5 gewinnen, 2 und 3 fallen in Nacht 8 (vorher 0 von 5). Normal: 5 von 5 gewonnen, voll LP. Passiv fällt auf beiden Stufen in Nacht 1. Test in `maps.test.js`.

## 2026-12-15 – v0.126.1, NK-155 Plan für den Ring (NK-Lead), Normal, Seeds 1–4

`fortressBot` auf allen Karten. Festung geschlossen ab Nacht (vorher → jetzt): Furt 7/7/–/7 → 7/7/7/7 · Moor 8/–/–/– → 8/8/7/8 · Frostmark 7/–/–/– → 7/12/9/9 · Heide 10/10/10/10 → 8/8/8/8 · Nachtzinne –/9/7/– → 8/7/7/8 · Klippenwacht 7/6/4/4 (gleich) · Endlos –/10/10/9 → 10/10/10/9. Nächte ohne Plan: 89 → 1 (Nachtzinne Seed 1, Nacht 3: Lücke 16 px zwischen Mauerende und Haus, keine Mauer passt). Alle Kampagnen-Partien gewonnen.

## 2026-12-14 – v0.126.0, Lohnt sich der Ring? (NK-Lead), Normal, Seeds 1/3/7/11

`siegeBot` gegen `fortressBot` (= `villageBot`, ab Nacht 3 die Mauern aus `planRing`, solange das Gold reicht, dann der Rest von `siegeBot`). Wert: Ergebnis · tiefste Burg-LP · Festung geschlossen ab Nacht · Pfeile der Wachen (ganze Partie).

| Karte | `siegeBot` (tiefste LP) | `fortressBot` |
|---|---|---|
| Graupass | 260 / 260 / 260 / 260 | 260 / 260 / 260 / 260 · ab N6–8 · 100–177 Pfeile |
| Dornwald | 104 / 180 / 180 / 260 | 228 / 180 / 228 / 260 · ab N7–8 · 273–415 |
| Frostmark | 212 / 232 / 232 / 226 | 260 / 260 / 260 / 232 · nur Seed 1 geschlossen (N7) |
| Klippenwacht | 260 / 246 / 246 / 260 | 260 / 246 / 246 / 260 · ab N4–10 · 346–517 |
| Nachtzinne | 260 / 32 / 260 / 260 | 260 / 32 / 260 / 260 · 3 von 4 ab N7–10 · 260–366 |
| Kronland, Steinkrone, Heide, Furt, Moor | alle gewonnen | alle gewonnen, gleich oder besser; Kronland/Steinkrone kaum Pfeile (Türme töten vorher) |

Befund: Vorher (v0.125) hat kein Bot einen Ring geschlossen; der Ring wirkte nur gegen Wölfe (Umwege). Jetzt verliert `fortressBot` nie und hält die Burg gleich gut oder besser (Dornwald, Frostmark deutlich). Der Ring kostet 50–100 Gold, also 2–4 Türme. Offen: `planRing` findet in 5 von 40 Partien keinen Weg (Häuser dicht am Ring, Straße quer zum Bogen) – dann zieht der Spieler die Lücke von Hand.

## 2026-12-14 – v0.114.0, NK-137b Klippenwacht und Nachtzinne (NK-Lead), Normal, Seeds 1–3, ab Nacht 8

| Karte | Bot | Ergebnis | Burg tiefste LP | Gebäude verloren ab N8 | Gold am Ende |
|---|---|---|---|---|---|
| Klippenwacht | `siegeBot` / `troopBot` / `keepBot` | alle gewonnen | 100 % | 8–32 / 26–27 / 3–46 | 35–140 / 766–768 / 18–336 |
| Nachtzinne | `siegeBot` / `troopBot` / `keepBot` | alle gewonnen | 100 % (einmal 98 %) | 8–15 / 37–39 / 15–22 | 15–291 / 885–966 / 338–493 |

Versuch: späte Fledermausschwärme (Klippenwacht ab N12, Nachtzinne ab N13, 3 + 0,5 je Nacht) ändern fast nichts (Burg 100 %, einmal 89 %). **Entscheidung NK-137b:** keine Änderung. Der Druck der zweiten Hälfte liegt bei den Gebäuden (2–3 fallen je Nacht und müssen neu gebaut werden), nicht bei der Burg. Das Gold des `troopBot` ist eine Grenze des Bots (er baut höchstens 9 Kasernen und 12 Häuser), kein Beleg für zu sichere Truppen. Neu prüfen, wenn QA oder Mauritz die zweite Hälfte langweilig finden.

## 2026-12-13 – v0.106.0, NK-126 Burgstufen lohnen sich (NK-Lead), Normal, Seeds 1–3, alle zehn Karten

- **Vorher (v0.105.1):** `siegeBot` und `ringBot` gewinnen 8 von 10 Karten mit dem Holzturm (Stufe 0). Nur Steinkrone und Nachtzinne zwingen den Burgbau.
- **Neu:** `CONFIG.castle.stageIncome/stageDamage/stageRange` je Stufe. `keepBot` (Steinmetz ab Nacht 3, Burgbau mit 40 Gold Rest): 29 von 30 Partien gewonnen, Festung in Nacht 4–8. Einzige Niederlage: Frostmark Seed 3, Nacht 5 (zu früh zu viel in die Burg).
- Mit Steinmetz ab Nacht 2 und 30 Gold Rest: 18 von 20 gewonnen (Furt und Heide Seed 2 fallen in Nacht 4–5). Der frühe Burgbau ist ein Risiko, kein Automatismus.
- **v0.106.1 (NK-127):** `stageIncome` [0, 6, 14, 24] → [0, 4, 12, 22]. Der Steinmetz (30 Gold) zahlt sich über sein Gold erst nach 7,5 Nächten zurück (vorher 5). `keepBot`-Tests in `maps.test.js` und alle Bot-Tests bleiben grün.
- `siegeBot` unverändert (alle Karten gewonnen), passiv fällt unverändert. Endlos: `keepBot` fällt in Nacht 52–55, `siegeBot` in Nacht 51–52.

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

Ältere Messungen (v0.31–v0.76, vor 09.12.): Git-Verlauf dieser Datei.
