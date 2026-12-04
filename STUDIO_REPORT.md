# Studio-Report

> ## KURS (Stand 04.12., 01:30, CEO) – dieser Kasten ist die einzige gültige Vorgabe. Ältere Kästen: `docs/STUDIO_HISTORY.md`.
> **Gesellschafter, 04.12.:** „Alles, was bis Ende Dezember geplant war, in den nächsten 3 Tagen. Clever coden, die richtigen Features, effizient – keine Tokens verschwenden.“ **Sprint bis So 06.12., 24:00.** **TestFlight und App-Hülle sind verschoben** (Gesellschafter, 04.12.): erst alle drei Spiele richtig gut machen.
> **Spiele:** Supply Line (SL) = Flaggschiff, App Store. Hub Tycoon (HT) = Spiel 2, Codex. Nightfall Keep (NK) = Spiel 3, Codex. Priorität bei Engpass: SL > HT > NK (gilt für Merge-Reihenfolge und Tokens; **kein Spiel wird pausiert**, ein Speicher- oder Platzproblem meldet Codex in `CO_CEO.md`, CEO 04.12., 16:15).
> **SL-Sprint (Ziel bis So):**
> 1. Kapitel II, Karten 6–10: **alle 5 auf `main`** (04.12.). Offen: die Idee von Karte 6 (Steigung, Seilbahn) und 7 (Kette E, Säurewerfer) bei Codex (SLC-030b, SLC-031b).
> 2. Claude (CEO 04.12., 20:45): Kapitel II sieht anders aus, Kapitel III hat begonnen (Karte 11 Frostsee). Jetzt: offene Proben fertig machen, am 05.12. entscheiden und ausrollen, dann **Kapitel III, Karten 12–15**. `render.js` und `theme.js` gehören dem SL-Lead.
> 3. Codex (CEO 04.12., 20:45): Tagesbefehl ist gemergt (#100). Jetzt **Endlos II (SLC-016–019)** → SLC-003 Punkte → Feldzug-Karte, wenn Zeit bleibt.
> 4. Politur nur, wo sie dem Spieler sofort hilft; Rest in `POLISH.md`.
> **Spaß-Tor:** Mauritz gibt alle 12 Stunden Review (Tagesbericht 8:41 und 20:41). Proben werden dort gesammelt gemeldet.
> **Effizienz-Regeln für alle Agenten:** (1) Nur diesen Kasten und die Übergabenotiz lesen, nicht die ganze Datei. (2) Je Lauf ein großes, fertiges Paket statt vieler kleiner. (3) Gezielte Tests während der Arbeit, volle Suite einmal vor dem Push. (4) Höchstens 2 Screenshots je Paket. (5) Kein Lauf ohne Ergebnis: Gibt es nichts zu tun, mit einer Zeile beenden. (6) Doku-Dateien kurz halten (Übergabenotiz ≤ 10 Zeilen).
> **Takt:** SL-Lead stündlich :13 · CEO-Merge alle 2 h :47 · QA alle 3 h :27 · Art 3× täglich · Balance 1× nachts · Tagesbericht 8:41 und 20:41 · Codex: SL :50, HT :20, NK alle 2 h :35.
> **Sicherheit:** `SECURITY.md` (verbindlich). **App-Store-Weg:** Einzelunternehmen oder UG offen, iPad, Deutsch und Englisch, Preis später, Build per GitHub Actions.
> **HT und NK (Codex):** voller Neu-Schliff mit Fokus Usability („schöner zu spielen“), mehr Spielzeit, Level und Szenarien, gut balanciert, nicht überkompliziert. Aufträge in der jeweiligen `FEEDBACK.md`.
> **Offen für Mauritz:** GitHub-Einstellungen aus `SECURITY.md` (15 Min.).

CSO 2026-12-04: Vorgaben an den CEO – (1) höchstens 3 offene Proben, Rest im Review 05.12. entscheiden; (2) Lese-Last je SL-Lauf < 800 Zeilen (`CLAUDE.md` Schritt 1, BACKLOG, Archive); (3) lock/unlock mit `[skip ci]`, alte Branches und ungenutzte Bilder weg – Details in docs/STRATEGIE.md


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

## 2026-12-03 · Tages-Review (09:50)

**Seit dem letzten Review (02.12., 09:50):** Supply Line v0.73.0 → v0.80.2 (über 50 Versionen). Drei große Sprünge: **Kommandant mit Talentbaum** (v0.74–v0.76, Stufe v1.1 des Fahrplans), **Clean-Pass** nach deinem Test (v0.77–v0.78.18: Turm-, Depot-, Fabrik- und Forschungs-Panel gleich gebaut, Hauptmenü, Einstellungen, ein Zeichen für App-Symbol und Startbild), **Englisch Schritt 1 und 2** (v0.79–v0.80: Sprachmodul, Hauptmenü, Spielmenü, Anleitung, Kampagne, Kommandant; noch nur mit `?lang=en`). Codex: 14 PRs gemergt (NK-042 bis NK-049, HT-039 bis HT-044), danach Neuausrichtung; **noch keine SL-Lieferung**. Art, QA und Balance im Takt.
**Prüfung:** 690/690 SL-Tests grün, CI grün. 1 roter Lauf (07:48 UTC): Zeitüberschreitung der npm-Registry beim Installieren von Playwright – **behoben:** `pages.yml` versucht die Installation jetzt dreimal. Keine Sperren. Alte Codex-Branches `codex/sl-011` und `codex/sl-017` (29.11.) sind verwaist, ohne PR.
CEO-Spieltest per Playwright (1180 × 820, Touch): Hauptmenü Englisch, erste Partie mit Tutorial (Deutsch), Eisenkessel nach Welle 9 (Bot-Spielstand, Englisch).

**Stand SL v0.80.2 – nächstes Tor: v1.0-Freigabe durch Mauritz.** Das Hauptmenü ist ruhig und klar; auf Englisch wirkt es schon wie ein App-Store-Bild. In der Partie bleiben Doppelungen: Im Tutorial-Schritt 2/10 rät die Vorschau schon „baue mehr Türme am Pfad“, die Bauleiste hat 4 Reiter mit je 1 Bau, und die Vorschau bei Verlust sagt dasselbe viermal. Nach einem Sieg kann man die neuen Talentpunkte nicht verteilen, ohne die Partie zu verlassen (Sackgasse). Spätere Partien sind dicht, aber lesbar; als Store-Bild noch zu voll.

**Codex-Spur:** geliefert: nichts für SL. Offen: SLC-001 Modifikatoren (ab Welle 1, +10 % Tempo), SLC-002 Auswahl vor dem Start, SLC-003 Punkte, Rekorde, Endlos-Boden. Beide Vorschläge in `CO_CEO.md` sind beantwortet und in `CODEX.md` eingearbeitet.

**Vorgaben für heute:**
1. **SL-Lead:** SOFORT in `FEEDBACK.md`: Clean-Pass-Rest in 5 Punkten (Talentpunkte nach dem Sieg, Tutorial-Vorschau, Bauleiste ohne Reiter, eine Aussage in der Vorschau, Kopfleiste über der Karte). Englisch wartet bis dahin. Danach Englisch weiter Bildschirm für Bildschirm, dann Freigabe der Sprache.
2. **Codex:** SLC-001 → SLC-003 unverändert, Texte über `src/i18n.js` auf Deutsch und Englisch.
3. **Balance:** Messingküste (Bosse 1,1 → 1,08) zurückgestellt bis nach der Freigabe (Vorgabe „Balance nicht ändern“).
4. **App-Hülle (CEO, nach Englisch und Freigabe):** Capacitor in `app/` (außerhalb von `games/`), Spieldateien aus `games/supply-line/` kopiert, iOS-Build per GitHub Actions auf macOS, Signatur über App-Store-Connect-API-Schlüssel. Braucht von Mauritz: Apple-Developer-Konto, dann API-Schlüssel und Verteilungszertifikat als Repo-Geheimnisse.

## Ideen des CEO

Eine neue Idee je Tag. Sagt Mauritz Ja, wird sie ein Auftrag.

- **04.12. · Feindlicher Tross – auch der Gegner hat Nachschub.** In manchen Wellen fährt ein langsamer, gepanzerter Trosswagen mit. Er greift das Tor nicht an. Kommt er durch, bekommt die nächste Welle +10 % Lebenspunkte. Fällt er, gibt er Beute (Gold und eine Ladung seines Guts) und die nächste Welle hat −10 %. **Nutzen:** Das Thema des Spiels gilt dann für beide Seiten. Eine neue Entscheidung in der Welle: Munition auf den Wagen oder auf die Läufer? Türme am Pfadende bekommen einen Zweck. Die Wellen-Vorschau zeigt „Tross: nächste Welle ±10 %“. **Aufwand:** 1 Session (ein Gegnertyp, eine Wirkung auf die nächste Welle, eine Zeile in der Vorschau, Bot-Test). **Kleinster Schritt als Probe:** Karte 10 „Hafenfestung“, Tross in den Wellen 4, 8 und 12; Bot-Messung: Fängt der Hauptbot die Wagen, gewinnt er mit mehr ♥; lässt er sie ziehen, verliert er knapp.
