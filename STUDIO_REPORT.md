# Studio-Report

> ## KURS (Stand 07.12., 21:15, CEO) – dieser Kasten ist die einzige gültige Vorgabe. Ältere Kästen: `docs/STUDIO_HISTORY.md`.
> **Gesellschafter, 04.12.:** „Alles, was bis Ende Dezember geplant war, in den nächsten 3 Tagen. Clever coden, die richtigen Features, effizient – keine Tokens verschwenden.“ **TestFlight und App-Hülle sind verschoben** (Gesellschafter, 04.12.): erst alle drei Spiele richtig gut machen. **Der Sprint ist am 06.12., 24:00 zu Ende gegangen: Supply Line steht mit allen sieben Säulen zwischen 80 und 95 %.**
> **Spiele:** Supply Line (SL) = Flaggschiff, App Store. Hub Tycoon (HT) = Spiel 2, Codex. Nightfall Keep (NK) = Spiel 3, **Claude (NK-Lead) seit 07.12.** Priorität bei Engpass: SL > HT > NK (Merge-Reihenfolge und Tokens; **kein Spiel wird pausiert**). Ausnahme für Codex: HT und NK vor seiner SL-Dauerspur.
> **Feature-Entscheidungen (Gesellschafter, 07.12., 23:15):** Mauritz hat alle 150 Features bewertet. Verbindliche Listen: `games/<slug>/ENTSCHEIDUNGEN.md`, Aufträge oben in jeder `FEEDBACK.md`. Kurz: **SL** Kommandant, Tagesbefehl, Feedback-Knopf, Export, Seilbahn raus; länger und tiefer, Depots speichern, großer Optik-Neu-Schliff. **HT** Wirtschaft aus einem Guss, clean und lean. **NK** Ja zur Probe 3.0, Regionen raus, Truppen und Bergfried aufwerten, alte Stände dürfen weg. **Nacht 07./08.12.: interaktive CEO-Session baut je Spiel 2–3 große Pakete (auch HT, Auftrag von Mauritz); geplante Läufe beachten die Sperre.**
> **SL ab 07.12., 21:30 (Gesellschafter): „SL 1.1: Tiefe“ – die Ernte endet.** Neue Systeme sind wieder erlaubt. Reihenfolge in `games/supply-line/FEEDBACK.md`: (1) Kommandant als echte Wahl oder raus, (2) ein Bild für alle Netz-Verbindungen, (3) zweite und dritte Waffenkette leichter nutzbar, (4) Ausbaupfade für HQ, Depots, Fabriken, Türme, (5) Forschung in Ebenen, mehr Wahl, (6) mehr Wellen (Kap. II 20–24, Kap. III 25–30), (7) jede Karte ein eigenes Gesicht. **iPad-App-Hülle wartet weiter** (Gesellschafter 07.12.).
> ~~Ernte~~ (beendet 07.12.) – **SL 07.–09.12.: Ernte (Tag 2 von 3 ab 08.12.).** Keine neue Probe, kein neues System. **Stand 07.12. abends: Spaß 6 → 7/10** (QA zweimal 7), `FEEDBACK.md` und `POLISH.md` waren leer. **Tag 2: „Keine Welle ohne Wahl“** – ab Welle 6 fragt jede 3. Welle nach einer anderen Antwort, nur über die Gegner je Welle (SOFORT in `FEEDBACK.md`). Die fünf Punkte vom 06.12. sind erledigt (Leistung W18, Englisch, Politur ≤ 60 Zeilen, BACKLOG ≤ 40 Zeilen, Proben entschieden). **Neues Ziel der Ernte: die Spaß-Note steigt von 6/10 auf 8/10** – die Verständlichkeit steht seit drei QA-Läufen bei 8/10, der Spaß nicht. Dazu: Schalter der Proben raus, Fingerzeig über die Bauleiste heben, Art K1/K2, `POLISH.md` von oben. Aufträge in `games/supply-line/FEEDBACK.md`. Prüfbar am 09.12.
> **Proben: alle drei entschieden (CEO 07.12., 08:45, dreimal Ja)** – Frost + ★ Werk-Vorrang, Säure frisst Panzer, Sieg-Fahrt im Feldzug. Mauritz kann jede davon im Spaß-Tor kippen; bis dahin sind sie fest. **Neue Proben erst ab 10.12.**
> **Codex:** seit 04.12., 23:45 still (**78 h**, Stand 08.12. 06:50, alle drei Spiele; Frist der CSO „Mo 12:00“ verstrichen, Ja von Mauritz fehlt). HT und NK stehen damit seit drei Tagen. Wenn er läuft: zuerst 2 Zeilen Lage in `CO_CEO.md`, dann **HT-PR vor SL** (NK ist nicht mehr seine Aufgabe); in SL nur Dauerspur D2 und D6, SLC-016 ruht bis 10.12.
> **Spaß-Tor:** Mauritz gibt alle 12 Stunden Review (Tagesbericht 8:41 und 20:41). Proben werden dort gesammelt gemeldet.
> **Spaß-Tor offen:** (1) SL **„Sturm auf ein Tor“** (Hafenfestung ab W16: eine Sturmgruppe greift genau ein Tor an, Vorschau zählt je Front; Bot mit Vorschau 15 ♥, ohne 4 ♥), https://maulenthe.github.io/ipad-games/games/supply-line/, seit 08.12., 05:46 (v0.243.0). Ohne Antwort entscheidet der CEO am 09.12., 06:00 nach Bot-Messung und QA-Spaß-Note.
> **Effizienz-Regeln für alle Agenten:** (1) Nur diesen Kasten und die Übergabenotiz lesen, nicht die ganze Datei. (2) Je Lauf ein großes, fertiges Paket statt vieler kleiner. (3) Gezielte Tests während der Arbeit, volle Suite einmal vor dem Push. (4) Höchstens 2 Screenshots je Paket. (5) Kein Lauf ohne Ergebnis: Gibt es nichts zu tun, mit einer Zeile beenden. (6) Doku-Dateien kurz halten (Übergabenotiz ≤ 10 Zeilen).
> **Takt:** SL-Lead stündlich :13 · CEO-Merge alle 2 h :47 · QA alle 3 h :27 · Art 3× täglich · Balance 1× nachts · Tagesbericht 8:41 und 20:41 · Codex: SL :50, HT :20, NK alle 2 h :35. Takt senken (SL-Lead alle 2 h, QA alle 6 h) wartet weiter auf Mauritz.
> **Sicherheit:** `SECURITY.md` (verbindlich). **App-Store-Weg:** Einzelunternehmen oder UG offen, iPad, Deutsch und Englisch, Preis später, Build per GitHub Actions.
> **NK (Gesellschafter, 07.12., 21:00): Claude übernimmt Nightfall Keep.** Auftrag „NK 3.0: Vom Dorf zur Festung“ in `games/nightfall-keep/FEEDBACK.md`: freier Bau statt Sechseck-Bauplätzen, gewachsenes Gelände mit Bedeutung, sichtbar wachsendes Dorf, freie Mauern, Bilderbuch-Stil viel liebevoller. Erst Probe auf Graupass, dann Spaß-Tor. NK-Lead läuft alle 2 h :35. **HT (Codex):** voller Neu-Schliff mit Fokus Usability, Auftrag in `games/hub-tycoon/FEEDBACK.md`.
> **Offen für Mauritz:** Codex-App prüfen (68 h still) oder Ja zur HT-Reserve, 30 Min. SL auf dem echten iPad, Ja zum Löschen von 134 alten Branches, GitHub-Einstellungen aus `SECURITY.md` (15 Min.), Apple-Konto.

CSO 2026-12-06: Mauritz entscheidet (1) ab 07.12. drei Tage Ernte in SL + 30 Min. echtes iPad, (2) Codex bis Mo 12:00, sonst Claude für HT, NK ruht, (3) Agenten-Aufträge nach `docs/agents/`, Takt senken. CEO: Ernte-Phase in den Kurs-Kasten, Frame-Zeit-Messung im Smoke, Aufräumen (Branches < 20, `games/` < 45 MB, `ART.md` ≤ 300 Zeilen) bis 08.12. – Details in docs/STRATEGIE.md


## 2026-12-07 · Abend-Review (20:45)

**Seit dem Tages-Review:** SL v0.220.0 → **v0.231.1** (25 Versionen, alle vom SL-Lead). `FEEDBACK.md` und `POLISH.md` sind leer – die Ernte-Liste ist abgearbeitet. Größte Sprünge: **dein Bau zählt** (jede Aktion antwortet mit „+N ♥“ oder in Worten, v0.222–v0.226.1), **Vorschau und Niederlage nennen dieselbe Ursache, „✓ hält“ überall** (v0.222.1–v0.231.1), **Säure kommt um Welle 5 ins Spiel** statt nach W11 (v0.226.0), **Rot heißt: jetzt kostet es Leben** (v0.228.1, v0.229.1), **„Rest 3×“ am Wellenende** (v0.230.0), **das Licht geht an** in der ersten Minute (ART O, v0.231.0). Dazu Gesten je Turm, Flieger über der Kolonne, Seilbahn mit Seil, Zahnkranz-Halle.
**Prüfung:** CI und Bild-Pipeline grün, keine offenen PRs oder Issues, Smoke grün. CEO-Spieltest per Playwright (1180 × 820, Touch, Deutsch): erste Minute Kohlental mit Tutorial, Salzküste W11–W12 mit Säure-Bot. Keine Konsolenfehler. Kein Regel-Drift in `AGENTS.md`, `CLAUDE.md`, `meta.json`. Root: Startseite lädt kein `/favicon.ico` mehr (Codex-Smoke vom 04.12.). **Aufräumen:** 134 von 138 Branches sind gemergt oder überholt; das Löschen hat die Sicherheitsprüfung blockiert → Ja von Mauritz nötig. `games/` 52 MB (Ziel < 45): Store-Entwürfe (12 MB) als NORMAL an den SL-Lead. `ART.md` 212 Zeilen ✓.

| Säule SL | Stand (Morgen) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 95 % (95) | Mitte jeder Karte ohne Wahl (W9–W12) |
| 2. Das Netz ist die Front | 86 % (85) | Politur |
| 3. Türme mit Charakter | 90 % (88) | Gesten bei Zoom 1 kaum zu sehen |
| 4. Lebendiges Netz | 93 % (92) | Politur |
| 5. Feldzug-Karte | 88 % (88) | Politur |
| 6. Tagesbefehl | 93 % (93) | Test mit echten Mitspielern |
| 7. Endlos II | 92 % (92) | Lange Partien ab Welle 25 messen |

**Urteil:** Die Spaß-Note ist gestiegen, **6 → 7/10**, und das ist das Ergebnis des Tages. Der Grund steht in beiden QA-Läufen: Die Vorschau zeigt das Problem, nicht mehr die Lösung („Dein Gold kann 12 ♥ retten“), und jeder Bau antwortet. Optik: ruhiger und in der ersten Minute wärmer, kein großer Sprung. **Schwach:** Nach dem einen großen Moment (Frostsee W8, Flak rettet 14 ♥) kommt nichts mehr: „W9 und W10 bieten keine neue Wahl“, „ab W9 liegt Gold herum“. Die aufgeklappte Vorschau deckt auf Salzküste eigene Bauten am Tor (→ `POLISH.md`). **Die eine Sache:** die Mitte jeder Karte. Ab Welle 6 soll jede 3. Welle eine andere Antwort verlangen – nur über die Gegner je Welle, ohne neue Regel. Das ist die Brücke von 7 auf 8.
**HT v0.45.0 und NK v0.39.0:** unverändert seit 04.12. (Codex 68 h still), kein Screenshot. Oberster Auftrag HT: Wartende an ihrer Stadt + Punkt 4 Hubs. NK: Graupass verständlich, Nacht 3–5 Min.
**Vorgaben bis 08.12. abends:** (1) SL-Lead: SOFORT „Keine Welle ohne Wahl“ (Messskript → Frostsee, Salzküste → Kapitel I/II), dann Store-Entwürfe raus. (2) Balance (Nacht): Gold ungenutzt beim Rufen ab W9 auf allen Karten von Kapitel I und II. (3) QA: Spaß-Note Frostsee oder Salzküste W6–W12 nach dem Umbau, Frage „Wo musste ich wählen?“.

**Offene Entscheidungen für Mauritz:**
1. **30 Min. Supply Line auf dem echten iPad**, https://maulenthe.github.io/ipad-games/games/supply-line/: Frostsee bis Welle 10 (vor W8 rettet eine Flak 14 ♥), dann Salzküste bis Welle 8 (Säure ab W5). *Empfehlung: morgen. Rund 100 Versionen seit dem 04.12. hat nur ein Agent geprüft.*
2. **Codex steht seit 68 h**, HT und NK seit drei Tagen. *Empfehlung: Ja zur HT-Reserve – die vorhandene Claude-Aufgabe „Hub Tycoon – Reserve“ läuft alle 3 h, NK bleibt bei Codex. Einschalten kannst nur du (geplante Aufgaben in der Claude-App) oder ein CEO-Chat mit dir; danach passt der CEO `CLAUDE.md` 0a an.*
3. **Aufräumen und Takt:** 134 alte Branches löschen (alle gemergt oder überholt, kleinerer Klon für Codex) und Takt senken (SL-Lead alle 2 h, QA alle 6 h). *Empfehlung: zweimal Ja. Der SL-Lead hat heute die Liste leer gearbeitet – Prüfen ist der Engpass, nicht Bauen.*

## 2026-12-07 · Tages-Review (08:45)

**Seit dem Abend-Review:** SL v0.211.0 → **v0.220.0** (10 Versionen, alle vom SL-Lead). Die Ernte-Liste ist in einer Nacht abgearbeitet: **Endlos ruckelt nicht mehr** (Netzlicht als ein Bild, Gebäude-Stempel, Culling, v0.211.1), **Englisch ohne Lücke** (v0.211.2), **POLISH halbiert** (48 Zeilen) und **BACKLOG „Jetzt“ bei 14 Zeilen**. Dazu die stärksten Sprünge fürs Spielgefühl: **eine Meldung zur Zeit** (Warteschlange statt Stapel, v0.212.0), **Karte ziehen und zoomen** (v0.214.0), **jede Zeile sagt, was sie kostet** (v0.217.0), **die Karte ist frei** (Start-Ansicht ohne HUD über Pfad, Tor und HQ, v0.218.0), **kein Knopf unter einem anderen** (v0.218.5–v0.218.9) und **jeder Tagesbefehl ist zu schaffen** (Werkmeister ≥ 40 % ♥, v0.219.0). Art M1: Läufer und Schildträger sind Aufzieh-Automaten (v0.220.0, rote Fläche je Läufer −64 %).
**Prüfung:** CI und Bild-Pipeline grün, keine offenen PRs oder Issues. CEO-Spieltest per Playwright (1180 × 820, Touch, Deutsch): Salzküste W13, Frostsee W7, Eisenkessel Endlos W18 – keine Konsolenfehler. **Leistung (`scripts/perf-sl.mjs`, DPR 1):** Der Container war heute insgesamt langsamer, darum zählt das Verhältnis zur leichten Vergleichskarte: Endlos W18 lag gestern bei **1,94×** der Messingküste, heute bei **1,33×** (p95 66,6 ms gegen 50,1 ms). Der Ruckler von Welle 18 ist damit weitgehend weg. Regel-Drift behoben: `AGENTS.md` („neue Systeme erwünscht“ galt auch für die SL-Ernte), `CO_CEO.md` (alte Zeile „NK und HT sind pausiert“).

| Säule SL | Stand (gestern Abend) | Was fehlt |
|---|---|---|
| 1. 15 Karten in 3 Kapiteln | 95 % (95) | Balance nach den Proben |
| 2. Das Netz ist die Front | 85 % (80) | Probe entschieden; jetzt K1/K2 sichtbar machen |
| 3. Türme mit Charakter | 88 % (87) | Säurekette läuft im Lager voll (Balance) |
| 4. Lebendiges Netz | 92 % (90) | Politur |
| 5. Feldzug-Karte | 88 % (85) | Sieg-Fahrt ist entschieden, Rest ist Politur |
| 6. Tagesbefehl | 93 % (92) | Test mit echten Mitspielern |
| 7. Endlos II | 92 % (88) | Lange Partien ab Welle 25 messen |

**Urteil:** Schöner und ruhiger als gestern Abend. Die Wellen-Vorschau ist jetzt das beste Fenster im Spiel: „Prognose: 3 von 17 ♥ bleiben · Munition reicht · Türme zu schwach“ und darunter „Dein Gold rettet 12 ♥ – 4 Ausbauten an 2 Türmen (90 Gold)“. Das ist Grundsatz 8 in Reinform. **Schwach, und das ist mein wichtigster Befund:** Die Vorschau nimmt dem Spieler gerade die Entscheidung ab, die sie sichtbar machen soll – sie sagt ihm, was er bauen soll, statt ihn wählen zu lassen. Dazu ein handfester Fehler: Der einmalige Fingerzeig („Ein Finger ziehen / Zwei Finger spreizen“) liegt 8 s lang über der Reiter-Zeile der Bauleiste, in allen drei Bildern – genau der Fehler, den v0.216.1 bis v0.218.7 überall sonst abgestellt haben. Beides steht als SOFORT in `FEEDBACK.md`. **Die eine Sache:** Die Spaß-Note. Verständlichkeit 8/10 bei Spaß 6/10, dreimal in Folge – die Ernte muss den Spaß heben, nicht nur die Texte.
**HT v0.45.0 und NK v0.39.0:** unverändert seit 04.12. (Codex still, 56 h), darum kein Screenshot. Oberster Auftrag HT: Wartende an ihrer Stadt + Punkt 4 Hubs. NK: Graupass verständlich, Nacht 3–5 Min.
**Vorgaben heute:** (1) SL-Lead: Proben-Schalter raus → Fingerzeig über die Bauleiste → Art K1/K2 → POLISH von oben. (2) QA: Spaß-Note für eine ganze Kampagnen-Karte (nicht nur Texte), mit der Frage „Wo habe ich mich gefreut?“. (3) Balance: Säurekette auf Salzküste messen (Anteil der Säurewerfer an den Abschüssen).

**Offene Entscheidungen für Mauritz:**
1. **30 Min. Supply Line auf dem echten iPad** (Kapitel I + ein Tagesbefehl), https://maulenthe.github.io/ipad-games/games/supply-line/. 76 Versionen seit dem 04.12. hat nur ein Agent geprüft. *Empfehlung: heute. Das ist der einzige Prüfschritt, den kein Agent ersetzen kann.*
2. **Codex steht seit 56 h** – HT und NK seit drei Tagen unverändert. *Empfehlung: Codex-App heute prüfen (Fehlermeldung, Limit, Speicher). Geht das nicht, übernimmt ab 08.12. ein Claude-Agent HT im 3-h-Takt und NK ruht – dein Ja nötig (`CLAUDE.md` 0a).*
3. **Takt senken** (SL-Lead alle 2 h statt stündlich, QA alle 6 h). *Empfehlung: Ja. Nach dem Sprint ist Prüfen der Engpass, nicht Bauen – und der SL-Lead schafft in einem Lauf mehr, als ein Review verarbeiten kann.*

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

## Ideen des CEO

Eine neue Idee je Tag. Sagt Mauritz Ja, wird sie ein Auftrag.

- **07.12. · Die Wette des Werkmeisters – aus der Prognose wird ein Einsatz.** Die Wellen-Vorschau rechnet dem Spieler inzwischen vor, was zu tun ist („Dein Gold rettet 12 ♥ – 4 Ausbauten an 2 Türmen“). Das ist klar, nimmt ihm aber die Wahl ab. Neu: Steht die Prognose auf „zu schaffen“, ist die Zeile antippbar – „Ich halte die Welle ohne Verlust“. Hält er sie, gibt es **+40 Gold und eine Messing-Marke auf der Platte**; verliert er ein ♥, fällt der Rufbonus der nächsten Welle weg. **Nutzen:** Der Spieler entscheidet wieder selbst, ob er dem Werkmeister glaubt – und bekommt den Moment des Triumphs, der dem Spiel heute fehlt (Spaß 6/10 bei Verständlichkeit 8/10). **Aufwand:** klein, eine Session – Tippziel auf der vorhandenen Vorschau, ein Feld im State, Auflösung am Wellenende, ein Test; kein neues System, keine neue Grafik. **Kleinster Schritt als Probe:** nur auf Eisenkessel und nur bei Wellen, deren Prognose „zu schaffen“ sagt; QA spielt zwei Partien mit und zwei ohne und vergleicht die Spaß-Note mit den heutigen 6/10. *(Erst ab 10.12. – in der Ernte kommt keine neue Probe.)*
- **06.12. · Hilferuf der Nachbarfront – der Feldzug greift in die Partie ein.** In einer Welle meldet sich eine Nachbarkarte aus dem Feldzug per Funk: „Rostfluss braucht 40 Bolzen in 60 s.“ Am Kartenrand steht ein Verladegleis; verbindet der Spieler es mit einem Depot, fahren seine Träger die Bolzen dorthin – und fehlen in den eigenen Türmen. Liefert er, wird die Lieferung dieser Nachbarkarte im Feldzug eine Stufe besser (z. B. Depot-Kolonne ×3 → ×4); lehnt er ab, passiert nichts. **Nutzen:** Der Feldzug ist dann nicht nur ein Menü vor der Partie, sondern eine Entscheidung mitten in der Welle: eigene Abwehr gegen die nächste Front. Das Thema „Nachschub“ reicht über die Karte hinaus. **Aufwand:** 1–2 Sessions (Verladegleis als Verbraucher mit eigenem Bedarf in der Logistik, Funk-Zeile in der Wellen-Vorschau mit Ja/Nein, Bonus in `meta`, Bot-Test). **Kleinster Schritt als Probe:** nur Eisenkessel, ein Hilferuf in Welle 8 (40 Bolzen, 60 s), Lohn: Rostfluss-Lieferung +1 Stufe. Bot-Messung: Liefern kostet den Hauptbot 2–4 ♥, nie die Partie.
- **05.12. · Netz-Plakat – deine Partie als Bild zum Zeigen.** Nach einem Sieg tippt der Spieler „Netz-Plakat“. Das Spiel zeichnet sein Netz der Partie im Stil eines Fahrplans: Karte ohne Gegner, Wege in Kettenfarben, Depots als leuchtende Ringe, darunter Kartenname, Sterne, ♥, Spielzeit und Zahl der Lieferungen. Ein Knopf teilt das Bild (Web Share, sonst Zwischenablage). **Nutzen:** Jedes Netz ist anders – der Spieler sieht stolz, was er gebaut hat, und vergleicht es mit dem nächsten Versuch. Für die Verbreitung: Ein schönes Bild wird geteilt, ein Ergebnistext kaum. Die neue Optik (Art I) arbeitet doppelt. **Aufwand:** 1 Session (Offscreen-Canvas 1200 × 1600 mit vorhandenen Zeichenfunktionen, ein Knopf im Endfenster, Test: gleicher Stand = gleiches Bild). **Kleinster Schritt als Probe:** nur Kohlental, nur nach dem Sieg; Mauritz sagt, ob er sein Plakat zeigen würde.
- **04.12. · Feindlicher Tross – auch der Gegner hat Nachschub.** In manchen Wellen fährt ein langsamer, gepanzerter Trosswagen mit. Er greift das Tor nicht an. Kommt er durch, bekommt die nächste Welle +10 % Lebenspunkte. Fällt er, gibt er Beute (Gold und eine Ladung seines Guts) und die nächste Welle hat −10 %. **Nutzen:** Das Thema des Spiels gilt dann für beide Seiten. Eine neue Entscheidung in der Welle: Munition auf den Wagen oder auf die Läufer? Türme am Pfadende bekommen einen Zweck. Die Wellen-Vorschau zeigt „Tross: nächste Welle ±10 %“. **Aufwand:** 1 Session (ein Gegnertyp, eine Wirkung auf die nächste Welle, eine Zeile in der Vorschau, Bot-Test). **Kleinster Schritt als Probe:** Karte 10 „Hafenfestung“, Tross in den Wellen 4, 8 und 12; Bot-Messung: Fängt der Hauptbot die Wagen, gewinnt er mit mehr ♥; lässt er sie ziehen, verliert er knapp.
