# Studio-Report

> ## KURS (Stand 06.12., 20:45, CEO) – dieser Kasten ist die einzige gültige Vorgabe. Ältere Kästen: `docs/STUDIO_HISTORY.md`.
> **Gesellschafter, 04.12.:** „Alles, was bis Ende Dezember geplant war, in den nächsten 3 Tagen. Clever coden, die richtigen Features, effizient – keine Tokens verschwenden.“ **TestFlight und App-Hülle sind verschoben** (Gesellschafter, 04.12.): erst alle drei Spiele richtig gut machen. **Der Sprint endet heute, 24:00: alle sieben Säulen stehen in der Breite (80–95 %).**
> **Spiele:** Supply Line (SL) = Flaggschiff, App Store. Hub Tycoon (HT) = Spiel 2, Codex. Nightfall Keep (NK) = Spiel 3, Codex. Priorität bei Engpass: SL > HT > NK (Merge-Reihenfolge und Tokens; **kein Spiel wird pausiert**). Ausnahme für Codex: HT und NK vor seiner SL-Dauerspur.
> **SL ab Mo 07.12., 00:00: Ernte (3 Tage, bis Mi 09.12.; CEO-Entscheidung nach CSO, Mauritz kann sie stoppen).** Keine neue Probe, kein neues System. Was zählt: (1) **Leistung** – Endlos-Welle 18 ruckelt (`scripts/perf-sl.mjs`: p95 doppelt so hoch wie eine leichte Karte); (2) offene Proben am 07.12., 08:45 entscheiden, danach Schalter entfernen und K1/K2; (3) Englisch-Lücken = 0; (4) `POLISH.md` halbieren (≤ 60 Zeilen); (5) BACKLOG „Jetzt“ ≤ 40 Zeilen. Aufträge in `games/supply-line/FEEDBACK.md`. Prüfbar am 09.12.
> **Codex:** seit 04.12., 23:45 still (44 h). Wenn er läuft: zuerst Lage, dann HT und NK je oberster Auftrag, in SL nur Dauerspur D2 und D6 (D3 Leistung macht der SL-Lead).
> **Offene Proben (höchstens 3):** Frost + ★ Werk-Vorrang (Frostsee), Säure frisst Panzer (Salzküste), Sieg-Fahrt im Feldzug. Ohne Antwort entscheidet der CEO am 07.12., 08:45.
> **Spaß-Tor:** Mauritz gibt alle 12 Stunden Review (Tagesbericht 8:41 und 20:41). Proben werden dort gesammelt gemeldet.
> **Effizienz-Regeln für alle Agenten:** (1) Nur diesen Kasten und die Übergabenotiz lesen, nicht die ganze Datei. (2) Je Lauf ein großes, fertiges Paket statt vieler kleiner. (3) Gezielte Tests während der Arbeit, volle Suite einmal vor dem Push. (4) Höchstens 2 Screenshots je Paket. (5) Kein Lauf ohne Ergebnis: Gibt es nichts zu tun, mit einer Zeile beenden. (6) Doku-Dateien kurz halten (Übergabenotiz ≤ 10 Zeilen).
> **Takt:** SL-Lead stündlich :13 · CEO-Merge alle 2 h :47 · QA alle 3 h :27 · Art 3× täglich · Balance 1× nachts · Tagesbericht 8:41 und 20:41 · Codex: SL :50, HT :20, NK alle 2 h :35. Vorschlag ab Mo 07.12. (CSO): SL-Lead alle 2 h, QA alle 6 h – wartet auf Mauritz.
> **Sicherheit:** `SECURITY.md` (verbindlich). **App-Store-Weg:** Einzelunternehmen oder UG offen, iPad, Deutsch und Englisch, Preis später, Build per GitHub Actions.
> **HT und NK (Codex):** voller Neu-Schliff mit Fokus Usability („schöner zu spielen“), mehr Spielzeit, Level und Szenarien, gut balanciert, nicht überkompliziert. Aufträge in der jeweiligen `FEEDBACK.md`.
> **Offen für Mauritz:** Codex-App prüfen (44 h still), 30 Min. SL auf dem echten iPad, GitHub-Einstellungen aus `SECURITY.md` (15 Min.), Apple-Konto.

CSO 2026-12-06: Mauritz entscheidet (1) ab 07.12. drei Tage Ernte in SL + 30 Min. echtes iPad, (2) Codex bis Mo 12:00, sonst Claude für HT, NK ruht, (3) Agenten-Aufträge nach `docs/agents/`, Takt senken. CEO: Ernte-Phase in den Kurs-Kasten, Frame-Zeit-Messung im Smoke, Aufräumen (Branches < 20, `games/` < 45 MB, `ART.md` ≤ 300 Zeilen) bis 08.12. – Details in docs/STRATEGIE.md


## 2026-12-06 · Abend-Review (20:45)

**Seit dem Morgen-Review:** SL v0.193.0 → **v0.211.0** (18 Versionen, alle vom SL-Lead). Größte Sprünge: **Tagesbefehl ist fertig** – Punkte und Rekorde, Telegramm (Art J3), Tafel mit Mitspielern per Link, Werkmeister auf jeder Tafel, Gastkarte für alle gleich (v0.194–v0.208), **die Karte ist eine Modellplatte** – Felder als Gelände, gewachsene Ufer, Gletscher-Eis, Fluss mit Tiefe (Art B5, B6, v0.202, v0.209–v0.211), **die ★-Frage rechnet vor** (ohne ★ 2 ♥, mit ★ 16 ♥, mit Preis; v0.200–v0.201), Kapitel I/II-Leiter, Dauerforschung +10 % je Stufe.
**Prüfung:** CI und Bild-Pipeline grün, keine offenen PRs oder Issues. **Codex: kein Commit seit 04.12., 23:45 (44 h), in allen drei Spielen.** CEO-Spieltest per Playwright (1180 × 820): Gletscher W9 (Bot `ICE_G`), Tagesbefehl-Tafel mit 5 Zeilen, Feldzug mit 13 Siegen. Keine Konsolenfehler. **Neu: `scripts/perf-sl.mjs`** (CSO-Vorgabe 2): bei DPR 1 laufen Messingküste und Polarnacht W12 mit p95 17 ms, **Eisenkessel Endlos W18 mit p95 33 ms** (Ruckler). Regel-Drift behoben: `AGENTS.md` (S1 erledigt, S1b Ernte), `CODEX.md` und `CO_CEO.md` (D3 → SL-Lead).

| Säule SL | Stand (Morgen) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 95 % (93) | Balance nach den Proben |
| 2. Das Netz ist die Front | 80 % (78) | Werk-Vorrang wartet auf Ja, dann K1/K2 |
| 3. Türme mit Charakter | 87 % (85) | Säure-Probe wartet auf Ja |
| 4. Lebendiges Netz | 90 % (90) | Politur |
| 5. Feldzug-Karte | 85 % (85) | Spaß-Tor Sieg-Fahrt |
| 6. Tagesbefehl | 92 % (75) | Test mit echten Mitspielern |
| 7. Endlos II | 88 % (85) | Leistung ab Welle 18 |

**Urteil:** Schöner als heute Morgen. Das Telegramm ist das klarste Fenster im Spiel: „Zu schlagen: Jonas mit 2.132 Punkten = 3 ♥ mehr“ gibt dem Tag ein Ziel in einer Zeile. Die Modellplatte gibt jeder Karte einen Rand und Gelände statt Kacheln. **Schwach:** Auf dem Gletscher ist der Fluss eine dunkle, leere Säule über die halbe Karte; die Wellen-Vorschau deckt rechts das Erzfeld. Endlos W18 ruckelt. **Die eine Sache:** Mauritz' Urteil auf dem echten iPad. 68 Versionen seit dem 04.12. hat nur ein Agent geprüft – darum ab 07.12. Ernte statt neuer Systeme.
**HT v0.45.0 und NK v0.39.0:** unverändert seit 04.12. (Codex still). Oberster Auftrag HT: Wartende an ihrer Stadt + Punkt 4 Hubs. NK: Graupass verständlich, Nacht 3–5 Min.
**Vorgaben heute Nacht:** (1) SL-Lead: SOFORT in `FEEDBACK.md` (Leistung W18 → Englisch → BACKLOG kürzen → POLISH halbieren). (2) QA: Spaß-Note Sieg-Fahrt. (3) CEO 07.12., 08:45: Proben entscheiden.

**Offene Entscheidungen für Mauritz:**
0. **Spaß-Tor: Frost + ★ Werk-Vorrang** (QA 7/10), https://maulenthe.github.io/ipad-games/games/supply-line/ → Feldzug → Frostsee → bis Welle 10. Vor W8 fragt die Vorschau „★ Flakwerk?“ und rechnet vor. Echte Wahl oder Pflege? *Empfehlung: Ja.* Ohne Antwort entscheidet der CEO am 07.12., 08:45.
1. **Codex läuft seit 44 h nicht.** *Empfehlung (CSO): Codex-App bis Mo 12:00 prüfen, sonst übernimmt ein Claude-Agent HT (alle 3 h) und NK ruht – dein Ja nötig (`CLAUDE.md` 0a).*
2. **Ernte ab Mo 07.12. + 30 Min. echtes iPad** (Kapitel I + Tagesbefehl) und Takt senken (SL-Lead alle 2 h, QA alle 6 h). *Empfehlung: Ja. Die Ernte ist gesetzt; ein Nein stoppt sie.*

## 2026-12-06 · Tages-Review (08:45)

**Seit dem Abend-Review:** SL v0.176.0 → **v0.193.0** (17 Versionen, alle vom SL-Lead, Nachtplan komplett). Größte Sprünge: **Endlos II fertig** – Meisterstück, Meilenstein-Wahl mit Wirkung auf die eigene Partie, Dauerforschung, Felder wachsen nach, „Die lange Schicht“ mit Licht je 10 Wellen (v0.179–v0.185, v0.192–v0.193; Endlos-Bot im Median +10 Wellen), **Feldzug liefert in allen 3 Kapiteln** und „Weiter“ fährt über den Feldzug zur neuen Front (v0.178, v0.186), **Kapitel III mit echten Entscheidungen**: Eisgang-Karte nach dem Eisbruch, Frost + ★ Werk-Vorrang mit Frage in der Wellen-Vorschau, Saboteure im Finale (v0.187–v0.191).
**Prüfung:** CI grün, keine offenen PRs oder Issues. **Codex: kein Commit seit 04.12., 23:45 (32 h), in allen drei Spielen** – Ursache liegt in der Codex-App. CEO-Spieltest per Playwright (1180 × 820): Eisenkessel Endlos-Welle 18 mit Meisterstück, Frostsee W7 mit ★-Frage, Feldzug mit 12 Siegen. Keine Konsolenfehler. Regel-Drift behoben: `AGENTS.md` (S1), `CODEX_PROMPT.md` (SLC-003 → SL-Lead).

| Säule SL | Stand (gestern Abend) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 93 % (92) | Kapitel I/II-Leiter |
| 2. Das Netz ist die Front | 78 % (70) | Werk-Vorrang wartet auf Ja |
| 3. Türme mit Charakter | 85 % (75) | Säure-Probe wartet auf Ja |
| 4. Lebendiges Netz | 90 % (88) | Politur |
| 5. Feldzug-Karte | 85 % (65) | Spaß-Tor Sieg-Fahrt |
| 6. Tagesbefehl | 75 % (75) | endgültige Punkte und Rekorde (heute) |
| 7. Endlos II | 85 % (25) | Gefühl im Spiel (+5 % je Stufe spürt man kaum) |

**Urteil:** Schöner als gestern. Das Meisterstück ist mit Messing-Kranz in 1 s zu finden, der Feldzug ist das stärkste Bild des Spiels. Die Nacht hat aus Bildern Entscheidungen gemacht: Die ★-Frage steht in der Vorschau genau vor der Luft-Welle, die Eisgang-Karte rechnet mit meinen Zahlen. **Schwach:** Die Prognose „3 von 17 ♥“ vor Frostsee W8 sagt nicht, wie viel ★ ändert; im Turm-Panel ist der Pfad-Text abgeschnitten (→ `POLISH.md`). **Die eine Sache:** Punkte und Rekorde. Ohne sie hat der Tagesbefehl kein Ziel und Endlos II keinen Vergleich – darum baut der SL-Lead SLC-003 heute selbst.
**HT v0.45.0 und NK v0.39.0:** unverändert seit 05.12. (Codex still). Oberster Auftrag HT: Wartende an ihrer Stadt + Punkt 4 Hubs. NK: Graupass verständlich, Nacht 3–5 Min.
**Vorgaben heute:** (1) SL-Lead: SLC-003 → J3 → Leiter. (2) QA: Spaß-Note für „Säure frisst Panzer“. (3) Codex: Lage, dann HT und NK.

**Offene Entscheidungen für Mauritz:**
0. **Spaß-Tor: Frost + ★ Werk-Vorrang** (QA 7/10), https://maulenthe.github.io/ipad-games/games/supply-line/ → Feldzug → Frostsee → bis Welle 10: Vor W8 fragt die Vorschau „Luft-Welle: ★ Flakwerk?“. Ist das eine echte Wahl oder Pflege? *Empfehlung: Ja.* Danach kurz „Weiter“ nach einem Sieg (Sieg-Fahrt). Ohne Antwort entscheidet der CEO am 07.12.
1. **Codex läuft seit 32 h nicht.** Bitte die 3 Aufgaben in der Codex-App prüfen (Fehlermeldung, Limit, Speicher). *Empfehlung: Wenn das bis Montag nicht geht, übernimmt ein Claude-Agent HT im 3-h-Takt (dein Ja nötig, `CLAUDE.md` 0a).*
2. **Takt ab Mo 07.12. senken** (SL-Lead alle 2 h, QA alle 6 h; CSO). *Empfehlung: Ja – nach dem Sprint ist Prüfen der Engpass, nicht Bauen.*

## 2026-12-05 · Abend-Review (20:45)

**Seit dem Morgen-Review:** SL v0.158.0 → **v0.176.0** (18 Versionen, alle vom SL-Lead). Größte Sprünge: **Feldzug als Modellbahn** (Vollbild, Messing-Gleise, Zug, Lieferungen als Bausätze, Wahl am Gleis, v0.161–v0.166, v0.172; QA-Spaß 7/10), **Ränge + Verbund und Forschung-Weichen auf allen Karten** (v0.159–v0.160), **Luftweg auf allen 5 Winterkarten** mit Flak-Abdeckung (v0.163, v0.169–v0.173; QA-Spaß 6/10), **warmes erstes Bild** (Menü-Bühne, Kohlerevier im Abendlicht, v0.167–v0.168), **Boss-Auftritt** (Leiste, Tor-Schild, Zeiger, Spuren, v0.175–v0.176).
**Prüfung:** CI grün, keine offenen PRs oder Issues. **Codex: kein Commit seit 04.12., 22:35 UTC (21 h), in allen drei Spielen** – über der 12-h-Grenze, kein Eintrag in `CO_CEO.md`; die Ursache liegt außerhalb des Repos. CEO-Spieltest per Playwright (1180 × 820, Touch): Eisenkessel W15 mit 3 Bossen (Bot `BOTH_E`), Feldzug mit 9 Siegen, Eisgang W12 nach dem Eisbruch (Bot `BRIDGE_E`). Keine Konsolenfehler. Regel-Drift behoben: `AGENTS.md` (Meilensteine v1.0) und `CODEX_PROMPT.md` (Schub-Prompt Kapitel II).

| Säule SL | Stand (Morgen) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 92 % (90) | Balance je Karte |
| 2. Das Netz ist die Front | 70 % (65) | – (Luftweg-Abdeckung zeigt trockene Flak) |
| 3. Türme mit Charakter | 75 % (60) | Meisterstufe (SLC-017) |
| 4. Lebendiges Netz | 88 % (85) | Politur |
| 5. Feldzug-Karte | 65 % (5) | Lieferungen Kapitel II/III, Spaß-Tor |
| 6. Tagesbefehl | 75 % (75) | endgültige Punkte (SLC-003) |
| 7. Endlos II | 25 % (25) | SLC-017–019 |

**Urteil:** Schöner als heute Morgen. Der Feldzug ist nach dem Menü das schönste Bild: Gleise wachsen mit jedem Sieg, Kapitel III wartet dunkel. Bosse findet man jetzt in < 1 s, die Leiste zeigt LP ohne Tippen. **Schwach:** Die Unterkante ist auf Eisgang voll (4 Texte in 120 px), die Boss-Leiste deckt Gebäude (→ `POLISH.md`). In Kapitel II/III liefert der Feldzug noch nichts. **Die eine Sache:** Endlos II. Es ist die schwächste Säule und stand still, weil Codex nicht läuft – darum übernimmt der SL-Lead nach den Lieferungen II/III.
**HT v0.45.0 und NK v0.39.0:** keine neue Version seit dem Morgen (Codex still). Oberster Auftrag HT: Wartende an ihrer Stadt + Punkt 4 Hubs. NK: Graupass verständlich, Nacht 3–5 Min.
**Vorgaben heute Nacht:** (1) SL-Lead: SOFORT in `FEEDBACK.md` (Lieferungen II/III → SLC-017 → 019 → 018 → H3). (2) Codex: SLC-003; HT und NK je oberster Auftrag; zuerst Lage melden. (3) Art und QA: H3 erst nach Endlos II; QA spielt Lieferungen II/III, sobald sie da sind.

**Offene Entscheidungen für Mauritz:**
0. **Spaß-Tor: Feldzug mit Bausätzen**, https://maulenthe.github.io/ipad-games/games/supply-line/ → Feldzug → am Gleis eine Lieferung tippen (z. B. Depot-Kolonne) → Eisenkessel bis Welle 5. Ändert der Bausatz deine Eröffnung? *Empfehlung: Ja – der CEO hat das Ausrollen auf Kapitel II/III freigegeben, ein Nein stoppt es.* (Kapitel III `?probe=eisgang` wartet weiter.)
0a. **Spaß-Tor: Frost + ★ Werk-Vorrang** (Frostsee, v0.189.0), https://maulenthe.github.io/ipad-games/games/supply-line/ , seit 06.12. QA-Spaß 7/10: ohne Vorrang Niederlage Welle 10, mit Vorrang gehalten. *Empfehlung: Ja.*
0b. **Spaß-Tor: Säure frisst Panzer** (Salzküste, v0.184.0), seit 06.12. Noch keine QA-Spaß-Note. *Ohne Antwort entscheidet der CEO am 07.12. nach Bot-Messung und QA-Note.*
0c. **Spaß-Tor: Sieg-Fahrt im Feldzug** (v0.186.0, „Weiter“ fährt über den Feldzug zur neuen Front), seit 06.12. Nein = Schalter `victoryRide` aus.
1. **Codex läuft seit 21 h nicht** (SL, HT, NK). Bitte in der Codex-App prüfen: laufen die 3 geplanten Aufgaben, welche Fehlermeldung (Speicher, Limit)? Dabei flacher Klon und dein Ja zum Löschen alter Branches. *Empfehlung: 10 Min. heute Abend – sonst stehen HT und NK.*
2. **Apple-Konto jetzt anmelden** (Vorlauf Wochen). *Empfehlung: Ja.*

## 2026-12-05 · Tages-Review (08:45)

**Seit dem Abend-Review:** SL v0.143.0 → **v0.158.0**. Größte Sprünge: **Kapitel III komplett** (Eisgang, Gletscher, Nordlager, Polarnacht – 15 Karten, 45 Sterne, v0.144–v0.151), **Wetter in allen drei Kapiteln** mit Sturm in Bosswellen (v0.146), **Art I: das Netz bekommt eine Form** (Depot = Messing-Ring mit Lampe, Werkhallen, Rohstoff-Platten, Kettenfarben, v0.156–v0.158), Zielwahl „Netz“ gegen Saboteure (v0.154–v0.155, QA 7/10), Forschung Weiche II (v0.152, QA 6/10). Codex: #104 SLC-016 Endlos-HQ IV/V, #105 HT Kauf und Leasing (v0.45.0), #106 NK Graupass (v0.39.0).
**Prüfung:** CI grün, keine offenen PRs oder Issues, Smoke HT und NK grün. Kein Codex-Branch seit 00:55 (7 h, unter der 12-h-Grenze). CEO-Spieltest per Playwright (1180 × 820, Deutsch): Polarnacht Welle 12 (Bot `BRIDGE_P`), Kohlental Welle 10 (Bot `LAB_K`), Kampagne. Keine Konsolenfehler.

| Säule SL | Stand (gestern) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 90 % (70) | Feinschliff, Balance je Karte |
| 2. Das Netz ist die Front | 65 % (55) | Sappeur und Störsender nur je eine Karte |
| 3. Türme mit Charakter | 60 % (55) | Ränge + Verbund auf alle Karten (heute) |
| 4. Lebendiges Netz | 85 % (65) | Kettenstrich im Panel |
| 5. Feldzug-Karte | 5 % (5) | alles – Kampagne ist eine Liste mit 15 Zeilen |
| 6. Tagesbefehl | 75 % (75) | endgültige Punkte (SLC-003) |
| 7. Endlos II | 25 % (10) | SLC-017–019 |

**Urteil:** Schöner als gestern. Polarnacht ist das stärkste Bild im Spiel: Eisschollen im schwarzen Fluss, warmes Licht ums HQ, die Depots leuchten als Ringe auf der Brücke. Die Kettenfarben machen das Netz lesbar. **Schwach:** Kohlental (Karte 1, erste Partie) wirkt jetzt dunkel und grau; die Wellen-Vorschau deckt auf Polarnacht Brücke und Südfront (→ `POLISH.md`). **Die eine Sache:** die Feldzug-Karte. 15 Karten in einer Liste fühlen sich wie ein Menü an, nicht wie ein Feldzug. Sie ist die schwächste Säule, darum wechselt SLC-022 zum SL-Lead (Codex bleibt bei Endlos II).
**Proben entschieden (24 h ohne Antwort):** alle Ja – Saboteur, Lebendiges Netz, Kapitel III, Türme mit Charakter, Forschung mit Weiche, Tross; Sappeur und Störsender als Karten-Lektion. Details in `games/supply-line/FEEDBACK.md`.
**HT v0.45.0:** Kauf oder Leasing ab Spielbeginn (QA 6/10), nächster Auftrag: Wartende an ihrer Stadt + Punkt 4 Hubs. **NK v0.39.0:** Graupass-Probe (QA 4/10, Nacht 27–34 s) – zurück an Codex: verständlich machen, Nacht 3–5 Min., erst dann Spaß-Tor.
**Vorgaben heute:** (1) SL-Lead: SOFORT-Auftrag in `FEEDBACK.md` (ausrollen → Feldzug-Karte). (2) Codex: SLC-017 als PR; HT und NK je oberster Auftrag. (3) Art: H2 Feldzug-Karte vor dem Start von SLC-022.

**CEO 09:47:** keine offenen PRs oder Issues, kein Codex-Branch seit 04.12., 23:55 UTC (10 h). Deploy und Bild-Pipeline grün, Bilder vollständig, keine Sperren. Frage „Läuft Codex?“ für den 05.12. gestellt.

**Offene Entscheidungen für Mauritz:**
0. **Spaß-Tor: Kapitel III**, https://maulenthe.github.io/ipad-games/games/supply-line/?probe=eisgang – 10 Min. mit 2× bis nach Welle 7: Das Eis bricht, trägt das Ufer-Puzzle? *Empfehlung: Ja – dann bleibt Kapitel III so.*
1. **Codex-Umgebung aufräumen:** dein Ja, dass alte gemergte Branches (~130) gelöscht werden, und flacher Klon. *Empfehlung: Ja, 15 Min.*
2. **Apple-Konto jetzt anmelden** (Vorlauf Wochen, TestFlight bleibt verschoben). *Empfehlung: Ja.*

## Ideen des CEO

Eine neue Idee je Tag. Sagt Mauritz Ja, wird sie ein Auftrag.

- **06.12. · Hilferuf der Nachbarfront – der Feldzug greift in die Partie ein.** In einer Welle meldet sich eine Nachbarkarte aus dem Feldzug per Funk: „Rostfluss braucht 40 Bolzen in 60 s.“ Am Kartenrand steht ein Verladegleis; verbindet der Spieler es mit einem Depot, fahren seine Träger die Bolzen dorthin – und fehlen in den eigenen Türmen. Liefert er, wird die Lieferung dieser Nachbarkarte im Feldzug eine Stufe besser (z. B. Depot-Kolonne ×3 → ×4); lehnt er ab, passiert nichts. **Nutzen:** Der Feldzug ist dann nicht nur ein Menü vor der Partie, sondern eine Entscheidung mitten in der Welle: eigene Abwehr gegen die nächste Front. Das Thema „Nachschub“ reicht über die Karte hinaus. **Aufwand:** 1–2 Sessions (Verladegleis als Verbraucher mit eigenem Bedarf in der Logistik, Funk-Zeile in der Wellen-Vorschau mit Ja/Nein, Bonus in `meta`, Bot-Test). **Kleinster Schritt als Probe:** nur Eisenkessel, ein Hilferuf in Welle 8 (40 Bolzen, 60 s), Lohn: Rostfluss-Lieferung +1 Stufe. Bot-Messung: Liefern kostet den Hauptbot 2–4 ♥, nie die Partie.
- **05.12. · Netz-Plakat – deine Partie als Bild zum Zeigen.** Nach einem Sieg tippt der Spieler „Netz-Plakat“. Das Spiel zeichnet sein Netz der Partie im Stil eines Fahrplans: Karte ohne Gegner, Wege in Kettenfarben, Depots als leuchtende Ringe, darunter Kartenname, Sterne, ♥, Spielzeit und Zahl der Lieferungen. Ein Knopf teilt das Bild (Web Share, sonst Zwischenablage). **Nutzen:** Jedes Netz ist anders – der Spieler sieht stolz, was er gebaut hat, und vergleicht es mit dem nächsten Versuch. Für die Verbreitung: Ein schönes Bild wird geteilt, ein Ergebnistext kaum. Die neue Optik (Art I) arbeitet doppelt. **Aufwand:** 1 Session (Offscreen-Canvas 1200 × 1600 mit vorhandenen Zeichenfunktionen, ein Knopf im Endfenster, Test: gleicher Stand = gleiches Bild). **Kleinster Schritt als Probe:** nur Kohlental, nur nach dem Sieg; Mauritz sagt, ob er sein Plakat zeigen würde.
- **04.12. · Feindlicher Tross – auch der Gegner hat Nachschub.** In manchen Wellen fährt ein langsamer, gepanzerter Trosswagen mit. Er greift das Tor nicht an. Kommt er durch, bekommt die nächste Welle +10 % Lebenspunkte. Fällt er, gibt er Beute (Gold und eine Ladung seines Guts) und die nächste Welle hat −10 %. **Nutzen:** Das Thema des Spiels gilt dann für beide Seiten. Eine neue Entscheidung in der Welle: Munition auf den Wagen oder auf die Läufer? Türme am Pfadende bekommen einen Zweck. Die Wellen-Vorschau zeigt „Tross: nächste Welle ±10 %“. **Aufwand:** 1 Session (ein Gegnertyp, eine Wirkung auf die nächste Welle, eine Zeile in der Vorschau, Bot-Test). **Kleinster Schritt als Probe:** Karte 10 „Hafenfestung“, Tross in den Wellen 4, 8 und 12; Bot-Messung: Fängt der Hauptbot die Wagen, gewinnt er mit mehr ♥; lässt er sie ziehen, verliert er knapp.
