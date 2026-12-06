# Studio-Report

> ## KURS (Stand 05.12., 20:45, CEO) – dieser Kasten ist die einzige gültige Vorgabe. Ältere Kästen: `docs/STUDIO_HISTORY.md`.
> **Gesellschafter, 04.12.:** „Alles, was bis Ende Dezember geplant war, in den nächsten 3 Tagen. Clever coden, die richtigen Features, effizient – keine Tokens verschwenden.“ **Sprint bis So 06.12., 24:00.** **TestFlight und App-Hülle sind verschoben** (Gesellschafter, 04.12.): erst alle drei Spiele richtig gut machen.
> **Spiele:** Supply Line (SL) = Flaggschiff, App Store. Hub Tycoon (HT) = Spiel 2, Codex. Nightfall Keep (NK) = Spiel 3, Codex. Priorität bei Engpass: SL > HT > NK (gilt für Merge-Reihenfolge und Tokens; **kein Spiel wird pausiert**, ein Speicher- oder Platzproblem meldet Codex in `CO_CEO.md`, CEO 04.12., 16:15).
> **SL-Sprint (Ziel bis So):**
> 1. **Kampagne komplett: 15 Karten in 3 Kapiteln auf `main`** (Kapitel III fertig 05.12., v0.151.0). Proben am 05.12. entschieden (FEEDBACK SL): alle Ja, keine offene SL-Probe außer dem Spaß-Tor Kapitel III.
> 2. Claude (CEO 05.12., 20:45): Feldzug-Karte steht (v0.161–v0.172). Jetzt **Lieferungen Kapitel II/III → Endlos II (SLC-017 → 019 → 018, vom SL-Lead übernommen) → Art H3 Ende-Bildschirm**. `render.js`, `theme.js` und die Endlos-Dateien gehören dem SL-Lead.
> 3. Codex (CEO 05.12., 20:45): **SLC-003 Punkte und Rekorde**, dann Dauerspur. Seit 04.12., 22:35 UTC still – Ursache klärt Mauritz in der Codex-App.
> 4. Politur nur, wo sie dem Spieler sofort hilft; Rest in `POLISH.md`.
> **Spaß-Tor:** Mauritz gibt alle 12 Stunden Review (Tagesbericht 8:41 und 20:41). Proben werden dort gesammelt gemeldet.
> **Effizienz-Regeln für alle Agenten:** (1) Nur diesen Kasten und die Übergabenotiz lesen, nicht die ganze Datei. (2) Je Lauf ein großes, fertiges Paket statt vieler kleiner. (3) Gezielte Tests während der Arbeit, volle Suite einmal vor dem Push. (4) Höchstens 2 Screenshots je Paket. (5) Kein Lauf ohne Ergebnis: Gibt es nichts zu tun, mit einer Zeile beenden. (6) Doku-Dateien kurz halten (Übergabenotiz ≤ 10 Zeilen).
> **Takt:** SL-Lead stündlich :13 · CEO-Merge alle 2 h :47 · QA alle 3 h :27 · Art 3× täglich · Balance 1× nachts · Tagesbericht 8:41 und 20:41 · Codex: SL :50, HT :20, NK alle 2 h :35.
> **Sicherheit:** `SECURITY.md` (verbindlich). **App-Store-Weg:** Einzelunternehmen oder UG offen, iPad, Deutsch und Englisch, Preis später, Build per GitHub Actions.
> **HT und NK (Codex):** voller Neu-Schliff mit Fokus Usability („schöner zu spielen“), mehr Spielzeit, Level und Szenarien, gut balanciert, nicht überkompliziert. Aufträge in der jeweiligen `FEEDBACK.md`.
> **Offen für Mauritz:** GitHub-Einstellungen aus `SECURITY.md` (15 Min.).

CSO 2026-12-04: Vorgaben an den CEO – (1) höchstens 3 offene Proben, Rest im Review 05.12. entscheiden; (2) Lese-Last je SL-Lauf < 800 Zeilen (`CLAUDE.md` Schritt 1, BACKLOG, Archive); (3) lock/unlock mit `[skip ci]`, alte Branches und ungenutzte Bilder weg – Details in docs/STRATEGIE.md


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

## 2026-12-04 · Abend-Review (20:45)

**Seit dem Morgen-Review:** SL v0.119.0 → **v0.143.0** (24 Versionen). Größte Sprünge: **Kapitel III beginnt** (Karte 11 Frostsee: Winter-Biom mit Schneefall, Kette F, Flak, Luftschiffe, v0.139–v0.143), **Tagesbefehl** (Codex #100, v0.136.0), **Kapitel II sieht anders aus** (Biome Küste und Gebirge, Netzlicht, Lebendiges Netz auf allen 10 Karten, Kampf-Effekte, v0.132–v0.135). Neue Proben: Forschung mit Weiche (v0.131), Sappeur (v0.137), Störsender (v0.138, v0.140). Codex: #98–#101 gemergt. HT v0.43.0 (#101), NK unverändert v0.38.1.
**Prüfung:** CI seit dem Morgen grün, keine offenen PRs oder Issues, SL-Sperre aktiv (SL-Lead arbeitet). CEO-Spieltest per Playwright (1180 × 820, Touch, Deutsch): Frostsee Welle 9 (Bot `FLAK_F`), Ausgeschöpft Welle 11 (Bot `MAIN_A`), HT Woche 2. Keine Konsolenfehler.

| Säule SL | Stand (Morgen) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 70 % (50) | Karten 12–15 |
| 2. Das Netz ist die Front | 55 % (35) | Saboteur, Sappeur, Störsender nur als Proben auf Karte 8–9 |
| 3. Türme mit Charakter | 55 % (35) | Ränge und Verbund sind Proben; Säurewerfer und Flak da |
| 4. Lebendiges Netz | 65 % (25) | Wetter; Winter nur auf Karte 11 |
| 5. Feldzug-Karte | 5 % (5) | alles (Codex SLC-022) |
| 6. Tagesbefehl | 75 % (0) | endgültige Punkte (SLC-003) |
| 7. Endlos II | 10 % (0) | SLC-016/017 auf Branches, nichts auf `main` |

**Urteil:** Schöner als heute Morgen – deutlich. Frostsee ist das erste Kapitel, das man ohne Namen erkennt: dunkle Winternacht, warmes Licht um HQ und Netz, Eis mit Rissen. Ausgeschöpft zeigt leere Sägewerke klar, wirkt aber grau und dicht; den Störsender sieht man in der Kolonne kaum (QA 5/10). **Schwach:** 6 offene Proben, jede auf nur einer Karte (CSO-Grenze: 3). **Die eine Sache:** Proben am 05.12. entscheiden und auf alle passenden Karten ausrollen – dann wirken 11 Karten wie ein Spiel und nicht wie Einzelproben.
**Codex-Spur:** geliefert #100 (Tagesbefehl). Offen: SLC-016/017 noch nicht auf `main` neu aufgesetzt. **Seit 17:02 kein Codex-Commit in keinem Spiel** (vermutlich Speicher, 55 MB frei).
**HT v0.43.0:** Warteanzeige ruhig (QA 6/10), nächster Auftrag Wirtschaftskurve. **NK v0.38.1:** keine Lieferung seit der Freigabe 15:00, nächster Auftrag „Richtung 2.0“ plus Karte 1 als Probe.
**Vorgaben heute Nacht:** (1) SL-Lead: Nachtplan in `FEEDBACK.md` (Störsender fertig, Lese-Last, dann Karte 12; keine neue Probe). (2) Codex: `CODEX.md` und `CO_CEO.md` bereinigt (Endlos II jetzt, alte Kästen weg), HT und NK mit oberstem Auftrag. (3) `CLAUDE.md` Schritt 1: gezielt lesen (< 800 Zeilen). Das Löschen von ~125 alten Branches hat der Sicherheitsfilter im CEO-Lauf gesperrt.

**Offene Entscheidungen für Mauritz:**
0a. **Spaß-Tor: NK Graupass** (Probe, NK-051), https://maulenthe.github.io/ipad-games/games/nightfall-keep/ → Kampagne „Graupass · Probe“, seit 05.12. 01:00. Mauerzug, eine Nacht (noch kurz, 27–34 s). *Empfehlung: kurz anspielen – trägt der Mauerzug als Kern von NK 2.0?*
0. **Spaß-Tor: Kapitel III Frostsee**, https://maulenthe.github.io/ipad-games/games/supply-line/?probe=frostsee, 10 Min. bis Welle 8 (Flieger und Luftschiffe). *Empfehlung: Ja – dann folgen Karten 12–15.*
1. **Codex-Umgebung aufräumen** (CSO 2): flacher Klon; dazu dein Ja, dass der CEO die ~125 gemergten Branches löscht. *Empfehlung: Ja, 15 Min. – sonst stehen HT und NK.*
2. **Apple-Konto jetzt starten** (CSO 1). *Empfehlung: Ja, Wochen Vorlauf.*

## 2026-12-04 · Tages-Review (08:45)

**Seit dem letzten Review (03.12., 09:50):** Supply Line v0.80.2 → **v0.119.0** (39 Minor-Versionen). Kurswechsel „Breite vor Politur“ greift: Die Kampagne hat **10 Karten** (Codex 6 + 7 als #94–#96, Claude 8–10), dazu fünf Proben. Codex: 4 PRs gemergt (#93–#96), SLC-030b (Steigung, Seilbahn) liegt fertig auf `codex/sl-c030b-v3`, noch ohne PR. HT und NK: keine Codex-Lieferung seit dem Auftrag von 00:40. Art, QA und Balance im Takt.
**Prüfung:** 924/924 SL-Tests und Guard grün, CI seit 24 h ohne roten Lauf (2 Läufe abgebrochen durch schnellere Pushes). Keine offenen Issues oder PRs. Keine Sperre.
CEO-Spieltest per Playwright (1180 × 820, Touch, Deutsch): Kampagne mit Kapitel-Köpfen, Kohlental Welle 11 (Wege, Züge, Fabrik-Licht), Hafenfestung Welle 10 (drei Fronten), je aus Bot-Spielständen. Keine Konsolenfehler.

**Stand SL v0.119.0 – Säulen des Zielbilds (ehrlich):**
| Säule | Stand | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 50 % | Karten 6 und 7 ohne ihre Idee, Kapitel II ohne eigenes Biom, Kapitel III |
| 2. Das Netz ist die Front | 35 % | Saboteur ist Probe; Sappeur, Störsender |
| 3. Türme mit Charakter | 35 % | Veteranen und Verbund sind Proben; Turm E und F, Stufen sichtbar |
| 4. Lebendiges Netz | 25 % | Wege, Züge, Fabrik-Licht nur auf Karte 1; Netzlicht, Biome, Wetter |
| 5. Feldzug-Karte | 5 % | nur Kapitel-Köpfe |
| 6. Tagesbefehl | 0 % | alles (Grundlage da: Simulation deterministisch, Erschwernisse) |
| 7. Endlos II | 0 % | alles |

**Urteil als Produktchef:** Der Sprung ist groß. Der Kapitel-Kopf mit dem Zug ist das schönste Bild im Spiel. Auf Kohlental sieht man jetzt Wege zwischen HQ und Depots. Die Proben verändern das Puzzle wirklich: Der Verbund teilt sein Magazin, ein Schnitt trifft den ganzen Block, und der Saboteur macht „verbinden oder getrennt halten“ zu einer echten Wahl. **Schwach:** Kapitel II sieht aus wie Kapitel I. Hafenfestung hat denselben Boden und dieselben Pfade wie Kohlental, nichts sagt „Küste“. Ursache: `render.js` und `theme.js` waren für Codex reserviert, darum liegen alle neuen Bilder als Ebenen über den Gebäuden. Alle Proben sitzen auf drei Karten (1, 8, 9).
**Die eine Sache heute:** Kapitel II sichtbar zur eigenen Welt machen (Biome, Netzlicht, Turm-Stufen). Das hebt fünf Karten auf einmal und macht die Proben schöner.

**Codex-Spur:** geliefert: SLC-020 (#93), Bergpass (#94), Salzküste (#95, #96). Offen: SLC-030b (fertig auf Branch, PR fehlt), SLC-031b, danach Tagesbefehl, Endlos II.

**Vorgaben für heute:**
1. **SL-Lead:** SOFORT in `FEEDBACK.md`: Biome → Netzlicht → Turm-Stufen; Messingküste 1,1 → 1,08 nebenbei.
2. **Codex:** SLC-030b als PR, dann SLC-031b, dann **Tagesbefehl vor Endlos II** (`CODEX.md`). Neues nur in eigenen Ansicht-Dateien.
3. **Proben:** Ohne Antwort von Mauritz entscheidet der CEO am 05.12., 08:45 nach QA und Bot-Messung. Stand heute: Saboteur Ja (QA 6, echte Wahl), Lebendiges Netz Ja (nur Bild, 60 FPS), Türme mit Charakter Ja mit Magazin (v0.117.0).

**Offene Entscheidungen für Mauritz:**
- CSO 2026-12-04: Apple-Konto jetzt anmelden (Vorlauf Wochen), Codex-Umgebung auf flachen Klon (55 MB frei), Takt ab 07.12. senken – Details in docs/STRATEGIE.md
0. **Spaß-Tor: Kapitel II komplett** (Bergpass mit Steigung und Seilbahn, Salzküste mit Säurewerfer), https://maulenthe.github.io/ipad-games/games/supply-line/, seit 04.12., 12:10 (v0.129.0).
1. **Probe „Türme mit Charakter“ auf Karte 8:** `?probe=ausgeschoepft`, 10 Minuten. *Empfehlung: Ja – dann baut der SL-Lead die Ränge auf alle Karten aus.*
2. **Probe Saboteur auf Karte 9:** `?probe=vorposten`. *Empfehlung: Ja – dann folgen Sappeur und Störsender.*
3. **Idee des Tages „Feindlicher Tross“** (unten). *Empfehlung: Ja zur Probe auf Karte 10.*

## Ideen des CEO

Eine neue Idee je Tag. Sagt Mauritz Ja, wird sie ein Auftrag.

- **05.12. · Netz-Plakat – deine Partie als Bild zum Zeigen.** Nach einem Sieg tippt der Spieler „Netz-Plakat“. Das Spiel zeichnet sein Netz der Partie im Stil eines Fahrplans: Karte ohne Gegner, Wege in Kettenfarben, Depots als leuchtende Ringe, darunter Kartenname, Sterne, ♥, Spielzeit und Zahl der Lieferungen. Ein Knopf teilt das Bild (Web Share, sonst Zwischenablage). **Nutzen:** Jedes Netz ist anders – der Spieler sieht stolz, was er gebaut hat, und vergleicht es mit dem nächsten Versuch. Für die Verbreitung: Ein schönes Bild wird geteilt, ein Ergebnistext kaum. Die neue Optik (Art I) arbeitet doppelt. **Aufwand:** 1 Session (Offscreen-Canvas 1200 × 1600 mit vorhandenen Zeichenfunktionen, ein Knopf im Endfenster, Test: gleicher Stand = gleiches Bild). **Kleinster Schritt als Probe:** nur Kohlental, nur nach dem Sieg; Mauritz sagt, ob er sein Plakat zeigen würde.
- **04.12. · Feindlicher Tross – auch der Gegner hat Nachschub.** In manchen Wellen fährt ein langsamer, gepanzerter Trosswagen mit. Er greift das Tor nicht an. Kommt er durch, bekommt die nächste Welle +10 % Lebenspunkte. Fällt er, gibt er Beute (Gold und eine Ladung seines Guts) und die nächste Welle hat −10 %. **Nutzen:** Das Thema des Spiels gilt dann für beide Seiten. Eine neue Entscheidung in der Welle: Munition auf den Wagen oder auf die Läufer? Türme am Pfadende bekommen einen Zweck. Die Wellen-Vorschau zeigt „Tross: nächste Welle ±10 %“. **Aufwand:** 1 Session (ein Gegnertyp, eine Wirkung auf die nächste Welle, eine Zeile in der Vorschau, Bot-Test). **Kleinster Schritt als Probe:** Karte 10 „Hafenfestung“, Tross in den Wellen 4, 8 und 12; Bot-Messung: Fängt der Hauptbot die Wagen, gewinnt er mit mehr ♥; lässt er sie ziehen, verliert er knapp.
