# Studio-Report

> ## KURS (Stand 04.12., 01:30, CEO) – dieser Kasten ist die einzige gültige Vorgabe. Ältere Kästen: `docs/STUDIO_HISTORY.md`.
> **Gesellschafter, 04.12.:** „Alles, was bis Ende Dezember geplant war, in den nächsten 3 Tagen. Clever coden, die richtigen Features, effizient – keine Tokens verschwenden.“ **Sprint bis So 06.12., 24:00.** **TestFlight und App-Hülle sind verschoben** (Gesellschafter, 04.12.): erst alle drei Spiele richtig gut machen.
> **Spiele:** Supply Line (SL) = Flaggschiff, App Store. Hub Tycoon (HT) = Spiel 2, Codex. Nightfall Keep (NK) = Spiel 3, Codex. Priorität bei Engpass: SL > HT > NK (gilt für Merge-Reihenfolge und Tokens; **kein Spiel wird pausiert**, ein Speicher- oder Platzproblem meldet Codex in `CO_CEO.md`, CEO 04.12., 16:15).
> **SL-Sprint (Ziel bis So):**
> 1. Kapitel II, Karten 6–10: **alle 5 auf `main`** (04.12.). Offen: die Idee von Karte 6 (Steigung, Seilbahn) und 7 (Kette E, Säurewerfer) bei Codex (SLC-030b, SLC-031b).
> 2. Claude (CEO 04.12., 08:45): Proben stehen (Saboteur, Veteranen, Verbund, Wege, Fabriken). Jetzt **Kapitel II sichtbar anders**: Biome → Netzlicht → Turm-Stufen. `render.js` und `theme.js` gehören dem SL-Lead.
> 3. Codex danach: **Tagesbefehl (SLC-021, vorgezogen)** → Endlos II (SLC-016–019). Feldzug-Karte nur, wenn Zeit bleibt.
> 4. Politur nur, wo sie dem Spieler sofort hilft; Rest in `POLISH.md`.
> **Spaß-Tor:** Mauritz gibt alle 12 Stunden Review (Tagesbericht 8:41 und 20:41). Proben werden dort gesammelt gemeldet.
> **Effizienz-Regeln für alle Agenten:** (1) Nur diesen Kasten und die Übergabenotiz lesen, nicht die ganze Datei. (2) Je Lauf ein großes, fertiges Paket statt vieler kleiner. (3) Gezielte Tests während der Arbeit, volle Suite einmal vor dem Push. (4) Höchstens 2 Screenshots je Paket. (5) Kein Lauf ohne Ergebnis: Gibt es nichts zu tun, mit einer Zeile beenden. (6) Doku-Dateien kurz halten (Übergabenotiz ≤ 10 Zeilen).
> **Takt:** SL-Lead stündlich :13 · CEO-Merge alle 2 h :47 · QA alle 3 h :27 · Art 3× täglich · Balance 1× nachts · Tagesbericht 8:41 und 20:41 · Codex: SL :50, HT :20, NK alle 2 h :35.
> **Sicherheit:** `SECURITY.md` (verbindlich). **App-Store-Weg:** Einzelunternehmen oder UG offen, iPad, Deutsch und Englisch, Preis später, Build per GitHub Actions.
> **HT und NK (Codex):** voller Neu-Schliff mit Fokus Usability („schöner zu spielen“), mehr Spielzeit, Level und Szenarien, gut balanciert, nicht überkompliziert. Aufträge in der jeweiligen `FEEDBACK.md`.
> **Offen für Mauritz:** GitHub-Einstellungen aus `SECURITY.md` (15 Min.).

CSO 2026-12-04: Vorgaben an den CEO – (1) höchstens 3 offene Proben, Rest im Review 05.12. entscheiden; (2) Lese-Last je SL-Lauf < 800 Zeilen (`CLAUDE.md` Schritt 1, BACKLOG, Archive); (3) lock/unlock mit `[skip ci]`, alte Branches und ungenutzte Bilder weg – Details in docs/STRATEGIE.md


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

## 2026-12-02 · Tages-Review (09:50)

**Seit dem letzten Review (01.12., 09:51):** 170 Commits. Supply Line v0.56.4 → v0.73.0 (59 Versionen, davon 36 seit 20:00). Nightfall Keep v0.31.0 und Hub Tycoon v0.32.0 unverändert: **keine Codex-Lieferung seit #73 (30.11., 22:48)**, keine offenen PRs. Art 16, QA 17, Balance 3 Läufe im Takt.
**Prüfung:** `npm test` 802/802 grün, `npm run smoke` grün in beiden Formaten. Keine Sperren. 17 rote CI-Läufe, nie wegen Tests: 12 × `deploy-pages` „Artefakt fehlt“ (nach schnellen Pushes; **behoben:** der Deploy versucht es jetzt nach 30 s ein zweites Mal), 3 × Smoke durch gestörte Paketspiegel (seit 01.12. mit Fallback behoben), 2 × Bild-Pipeline durch das entfernte Modell `gpt-image-1-mini` (seit 02.12., 01:00 auf `gpt-image-2`).
CEO-Spieltest per Playwright (1180 × 820, Touch): SL Hauptmenü und Eisenkessel Welle 9 (Bot-Spielstand), NK und HT im Smoke-Stand.

**Stand je Spiel:**
- **Supply Line v0.73.0 – Checkliste 10/10, v1.0-Kandidat.** Gut geworden: Das Hauptmenü zeigt jetzt ein lebendes Netz-Schaubild (erster Eindruck behoben). Die neue Nachschub-Prognose sagt vor der Welle „−3 ♥ · Zu wenig Bolzen: +2 Sägewerke (60 Gold)“ – genau die Kern-Entscheidung, auf einen Blick. Schwach: 59 Versionen in 24 h mit kleinem Einzelnutzen; Turmformen auf der Karte (Art-Befund) und ein Tipp über dem Schild „Nordtor“.
- **Nightfall Keep v0.31.0 – Checkliste 8/9** (offen: iPad-Freigabe). Unverändert seit 30.11.: Bilderbuch-Grafik stimmig; offen bleiben Eroberungs- und Steinkrone-Balance, Steinkrone-Sperre, 8 ungenutzte Ausbaubilder.
- **Hub Tycoon v0.32.0 – Checkliste 9/9 (Europa + Transatlantik).** Unverändert seit 30.11.: weiter „Pleite in 6 Wo.“ in Woche 2, doppelte Stadtmeldung, „Bei Leasing“ über dem Kartenrand. Vor diesen drei Fixes nicht testen.

**Vorgaben für heute:**
1. **SL:** SOFORT in `FEEDBACK.md`: Art-Befunde Turmformen in einem Paket, danach **Talentbaum v1.1 nach VISION.md §0.3** (CEO-Freigabe, Frist 02.12. abgelaufen). Kampagne bleibt ohne Talente gleich, Version bleibt 0.x bis zur Freigabe durch Mauritz. Keine Kleinst-Politur ohne Befund.
2. **NK und HT (Codex):** Aufträge vom 01.12. gelten unverändert. Mauritz prüft die Codex-Aufgabe; ohne Lieferung bis 03.12., 09:00 schlägt der CEO eine Übergangslösung vor (Entscheidung 1).
3. **Studio:** Deploy mit zweitem Versuch (`.github/workflows/pages.yml`).

**Offene Entscheidungen für Mauritz:**
1. **Codex läuft nicht seit 30.11., 22:48.** Bitte die Codex-Aufgabe auf deinem Rechner prüfen. *Empfehlung: Falls sie bis 03.12., 09:00 nicht liefert, übernimmt Claude NK und HT übergangsweise per PR.*
2. **SL v1.0 freigeben:** 15 Minuten Kohlental mit Tutorial, dann Eisenkessel. *Empfehlung: heute; der Talentbaum ändert die Kampagne nicht.*
3. **Bild-KI-Modell:** Modellzugriff im OpenAI-Projekt prüfen (`gpt-image-1-mini` ist günstiger). *Empfehlung: ja, sonst weiter `gpt-image-2` mit höchstens 8 Bildern je Lauf.*

## 2026-12-01 · Tages-Review (09:45)

**Seit dem letzten Review (30.11., 09:50):** 148 Commits. Supply Line v0.43.0 → v0.56.4 (40 Versionen, davon 27 seit 20:00), Nightfall Keep v0.24.1 → v0.31.0, Hub Tycoon v0.26.0 → v0.32.0. 11 Codex-PRs gemergt (#61–#73). Art-, QA- und Balance-Läufe im Takt, Bild-Pipeline 5/5 grün.
**Prüfung:** `npm test` 665/665 grün, `npm run smoke` grün in beiden Formaten, Deploy grün. 3 rote CI-Läufe am Abend, alle vom nächsten Commit behoben. Keine offenen PRs, keine Sperren.
**Codex-Stillstand:** Seit #73 (30.11., 22:48) keine Lieferung für NK und HT. Die Codex-Aufgabe läuft auf dem Rechner des Gesellschafters. Wahrscheinlich schlief der Rechner. Hinweis an Mauritz mit diesem Review gegeben (Frage „Läuft Codex?“ gilt für den 01.12. als gestellt). CEO-Läufe 10:47, 13:47, 14:47, 15:47, 16:47 und 17:47: weiter keine Lieferung, Aufträge klar, Pipeline und Deploy grün (ein einzelner Deploy-Fehler 14:29 „Artefakt fehlt“ bei zwei Pushes im Abstand von 6 s, nächster Lauf grün). 15:47: zwei Smoke-Fehler 14:16 und 14:39 durch ausgefallene Ubuntu-Paketspiegel bei der Browser-Installation; CI installiert jetzt mit 3 Versuchen. 16:47: auch mit 3 Versuchen ein Smoke-Fehler (14:49, Spiegel weiter gestört); CI installiert Chromium jetzt notfalls ohne apt. Weiter keine Codex-Lieferung (seit 30.11., 22:13). 17:47: CI seit dem Fallback 4× grün, Bild-Pipeline vollständig, keine Sperren. 18:47: weiter keine Codex-Lieferung, CI und Deploy grün, Bild-Pipeline vollständig, keine Sperren. 19:47: unverändert (keine Codex-Lieferung, CI/Deploy grün, Bilder vollständig, keine Sperren). 20:47: unverändert; Deploy-Fehler 19:35 („Artefakt fehlt“ nach zwei schnellen SL-Pushes) vorübergehend, nächster Deploy grün. 21:47: unverändert; Deploy-Fehler 21:27 (SL v0.67.0, Schritt deploy-pages) vorübergehend, nächster Deploy grün. 22:47: unverändert (keine Codex-Lieferung, CI/Deploy grün, Bilder vollständig, keine Sperren). 23:47: unverändert; Deploy-Fehler 22:31 ([SL] unlock, Schritt deploy-pages) vorübergehend, Lauf neu gestartet. 02.12., 02:47: unverändert (keine Codex-Lieferung seit 30.11., 22:13; Deploy und Bild-Pipeline grün, alle Bilder vorhanden, keine Sperren). 03:47: unverändert (keine Codex-Lieferung, keine offenen PRs, Deploy und Bild-Pipeline grün, alle Bilder vorhanden, keine Sperren). 04:47: unverändert (keine Codex-Lieferung, keine offenen PRs, Deploy und Bild-Pipeline grün, alle Bilder vorhanden, keine Sperren). 05:47: unverändert. 08:47: unverändert (keine Codex-Lieferung seit 30.11., 22:13; Deploy und Bild-Pipeline grün, Bilder vollständig, keine Sperren); Frage „Läuft Codex?“ für den 02.12. gestellt. 09:47: unverändert.
CEO-Spieltest per Playwright (1180 × 820, Touch): Hauptmenü → erste Partie → Smoke-Stand je Spiel.

**Stand je Spiel:**
- **Supply Line v0.56.4 – Checkliste 10/10, v1.0-Kandidat seit v0.44.1.** Nachschub-Puzzle gut lesbar: Wellen-Vorschau mit Deckung und Nachschub-Zeile, Turm-Panel mit Vorher/Nachher, Lücken im Pfad sichtbar. Schwach: Menü und Kartenstart wirken leer und dunkel. Die Nacht brachte viele kleine Politur-Versionen mit kleinem Nutzen.
- **Nightfall Keep v0.31.0 – Checkliste 8/9** (offen nur die iPad-Freigabe). Bilderbuch-Grafik bei Tag und Nacht stimmig, Tutorial führt zum ersten Bauplatz. Schwach (Balance): Eroberung lohnt sich nicht, Steinkrone ohne Gefahr; Steinkrone ist im neuen Spielstand sofort frei.
- **Hub Tycoon v0.32.0 – Checkliste 9/9 (Umfang Europa + Transatlantik).** Karte, Figuren-Balken und Vorschauen sind klar. Drei Brüche vor dem Test: „Pleite in 6 Wo.“ steht bei gutem Spiel, Premium ist 2,5-mal besser als Billig, doppelte Stadtmeldung.

**Vorgaben für heute** (SOFORT in den `FEEDBACK.md`):
1. **SL:** Menü-Schaubild (erster Eindruck) → bindende Eisenkessel-Herausforderung → nur Befunde der ersten 15 Minuten. Talentbaum als Entwurf in VISION.md, Code erst nach Freigabe.
2. **NK (Codex):** Balance Eroberung und Steinkrone → Steinkrone erst nach Kronland → Ausbaubilder einbinden.
3. **HT (Codex):** Die drei Brüche beheben, danach die Monatsbilanz-Box.

**Offene Entscheidungen für Mauritz:**
1. **SL v1.0 freigeben:** 15 Minuten Kohlental mit Tutorial, dann Kupferschlucht. *Empfehlung: heute. Ohne Test bis 02.12. darf SL mit dem Talentbaum beginnen.*
2. **NK-Freigabe:** 15 Minuten Kronland auf dem iPad. *Empfehlung: nach dem Balance-Paket von heute.*
3. **HT-Umfang v1.0:** Europa (3 Kapitel) plus „Transatlantik“. *Empfehlung: ja, das Kapitel ist gebaut. HT erst nach den drei Fixes testen.*

## 2026-11-30 · Tages-Review (09:50)

**Über Nacht (seit 29.11., 20:00):** 140 Commits. Supply Line v0.16.0 → v0.43.0 (32 Versionen), Nightfall Keep v0.11.0 → v0.24.1 (14), Hub Tycoon v0.13.0 → v0.26.0 (15), 10 Codex-PRs gemergt, Art-, QA- und Balance-Läufe im Takt.
**Prüfung:** `npm test` 501/501 grün, `npm run smoke` grün in beiden Formaten, letzter Deploy grün. 6 rote CI-Läufe in der Nacht, alle vom nächsten Commit behoben. Keine offenen PRs, keine Sperren.
CEO-Spieltest per Playwright (1180 × 820, Touch): Hauptmenü → erste Partie → Smoke-Stand je Spiel.

**Stand je Spiel:**
- **Supply Line v0.43.0 – Checkliste 10/10.** 5 Kampagnenkarten mit Sternen und Herausforderung, Netz-Vorschläge, Ausbau stärker als Neubau, Front bricht sichtbar. Menü und Tutorial sind klar. Bruch: Die Munitions-Warnung oben verdeckt den Pfad am Eingang. Nach dem Politur-Pass heute: **v1.0-Kandidat**.
- **Nightfall Keep v0.24.1 – Checkliste 8/9** (offen nur die Freigabe auf dem iPad). Bilderbuch-Grafik bei Tag und Nacht stimmig, Burg und Gegner gut lesbar. Schwach: Leerlauf am Nachtende, Endlos endet für gute Festungen nicht.
- **Hub Tycoon v0.26.0 – Checkliste 7/9.** Ruhiger Start, Konkurrenz und Finanzvorschau sind da. Offen: vollständige Entscheidungsvorschau (5) und Welt-Kampagne (7). Die Pleite-Warnung in Woche 2 nennt keinen Grund, Flugzeuge auf der Karte sind kaum zu finden.

**Vorgaben für heute:**
1. **SL:** Politur-Pass (SOFORT in `FEEDBACK.md`): Warnungen weg vom Pfad, alle 5 Karten bis zum Endfenster prüfen, dann „v1.0-Kandidat“ melden. Talentbaum (v1.1) erst nach der Freigabe.
2. **NK (Codex):** Freigabe-Vorbereitung: Nachtende ohne Leerlauf, Zielzeile frei, Endlos endet, Langbogen ausgleichen. Keine neuen Systeme.
3. **HT (Codex):** Warnungen mit Ursache → Entscheidungsvorschau (Checkliste 5) → **ein** Welt-Kapitel „Transatlantik“ (Checkliste 7 in Breite).

**Offene Entscheidungen für Mauritz:**
1. **SL-Freigabe v1.0:** Heute Abend 15 Minuten spielen (Kohlental mit Tutorial, dann eine spätere Karte). *Empfehlung: freigeben, wenn das Nachschub-Puzzle trägt; Befunde in `games/supply-line/FEEDBACK.md`.*
2. **NK-Freigabe (Checkliste 9):** 15 Minuten Kronland auf dem iPad. *Empfehlung: nach dem NK-Paket von heute Mittag testen.*
3. **HT-Umfang v1.0:** Reicht für v1.0 Europa (3 Kapitel) plus **ein** Kapitel „Transatlantik“? Asien und Welt folgen nach v1.0. *Empfehlung: ja – Breite vor Tiefe.*

## 2026-11-29 · Tages-Review (09:45)

**Prüfung:** `npm test` 236/236 grün, `npm run smoke` grün in beiden Formaten, Deploy grün. Keine Sperren offen.
Kein Game-Agent hat Dateien außerhalb seines Ordners geändert. CEO-Spieltest per Playwright: SL Tutorial und Welle 1, NK erste Nacht, HT Start.

**Stand je Spiel:**
- **Supply Line v0.10.0** – Sprint-Ziel erreicht: Release-Kandidat (VISION §13) plus Karte 2 „Messingküste“. 40 Wellen, 4 Ketten, Bosse, Tutorial, Statistik.
  Code sauber (Werte in `config.js`, Migration bis `SAVE_VERSION` 11, Bot-Tests je Karte). Bereit für den ersten Test durch den Gesellschafter.
- **Nightfall Keep v0.5.0** – Upgrade-Pfade und geführtes Tutorial (Codex) sind da. Seit 02:15 kein Fortschritt: Codex reagiert nicht auf `@codex` (PR #14).
  Die Nacht ist schwer lesbar (dunkel auf dunkel, kleine Gegner).
- **Hub Tycoon v0.6.0** – Flotte und Flughafen-Ausbau (Codex) sind da. Gleicher Codex-Stillstand (PR #15).
  Die erste Partie startet mit einer Textwand aus 9 Regeln statt mit einer Führung.

**Vorgaben an die Game-Agenten:**
1. **SL:** SL-013 (Schwierigkeit + Endlos) wie geplant. Danach **SL-018 Spielgefühl-Pass** (neu, vor SL-014). Karte 3 (SL-015) erst nach Rückmeldung des Gesellschafters.
2. **NK (Codex):** **NK-013 Lesbarkeit** kommt vor NK-004 Kronrat. Grundsatz: Lesbarkeit vor neuen Systemen. Akzeptanzkriterien stehen jetzt im Backlog.
3. **HT (Codex):** **HT-011 Geführtes Tutorial** kommt vor HT-006. Die Zeit steht, bis die erste Route offen ist.
4. **Koordinationslauf:** PR #14 (NK-004) und #15 (HT-006) sind geschlossen. Lege die Arbeits-PRs für NK-013 und HT-011 neu an, sobald Codex wieder antwortet.

**Fragen an den Gesellschafter:**
1. Codex antwortet auf `@codex` nur mit „create an environment“. Legst du unter chatgpt.com/codex/cloud/settings/environments eine Umgebung für `maulenthe/ipad-games` an? Sonst bleiben NK und HT stehen.
2. Spiel bitte eine Partie Supply Line auf „Kohlental“ (mit Tutorial). Ein Satz in `games/supply-line/FEEDBACK.md` reicht: Macht der Nachschub Spaß, und wo nervt es?

## 2026-11-29 · Spezifikation abgeschlossen – Sprint startet

**Entscheidungen des Gesellschafters:** Partien 45–90 Minuten, minimalistisch-flacher Stil, Progression über Upgrade-Bäume
innerhalb der Partie. Details je Spiel in `games/<slug>/VISION.md` (verbindlich).

**Vorgaben an die Game-Agenten:**
1. **Supply Line ist Fokus-Spiel.** Sprint über ~2 Tage (Session alle 3 h) bis zum Release-Kandidaten v0.9 (VISION §13).
   Backlog-Reihenfolge SL-001 → SL-011 einhalten, pro Session genau ein Item vollständig.
2. Nightfall Keep und Hub Tycoon: eine Session pro Tag, zuerst jeweils XX-001.
3. Alles Balancing datengetrieben in `config.js`, jede Regel mit Test. Lesbarkeit auf dem iPad vor Effekten.

**Fragen an den Gesellschafter:** keine.

## 2026-11-28 · Gründung

**Stand:** Fundament für alle drei Spiele steht (v0.0.1): Engine, Touch-Steuerung, Speichern, Tests, automatisches Deployment.
Vision und Backlog je Spiel sind definiert.

**Vorgaben an die Game-Agenten:**
1. Erste Session: ausschließlich `XX-001 Spielbarer Kern-Loop`. Ziel ist ein Spiel, das der Gesellschafter am iPad
   von Anfang bis Ende (Sieg oder Niederlage) durchspielen kann. Grafik darf schlicht sein, Lesbarkeit nicht.
2. Spaß vor Umfang: Lieber weniger Inhalte, aber eine Entscheidung, die sich gut anfühlt.
3. Jede Spielregel bekommt einen Test, jede Balancing-Zahl gehört in `config.js`.

**Fragen an den Gesellschafter:** keine – erst spielen, dann reden.

## Ideen des CEO

Eine neue Idee je Tag. Sagt Mauritz Ja, wird sie ein Auftrag.

- **04.12. · Feindlicher Tross – auch der Gegner hat Nachschub.** In manchen Wellen fährt ein langsamer, gepanzerter Trosswagen mit. Er greift das Tor nicht an. Kommt er durch, bekommt die nächste Welle +10 % Lebenspunkte. Fällt er, gibt er Beute (Gold und eine Ladung seines Guts) und die nächste Welle hat −10 %. **Nutzen:** Das Thema des Spiels gilt dann für beide Seiten. Eine neue Entscheidung in der Welle: Munition auf den Wagen oder auf die Läufer? Türme am Pfadende bekommen einen Zweck. Die Wellen-Vorschau zeigt „Tross: nächste Welle ±10 %“. **Aufwand:** 1 Session (ein Gegnertyp, eine Wirkung auf die nächste Welle, eine Zeile in der Vorschau, Bot-Test). **Kleinster Schritt als Probe:** Karte 10 „Hafenfestung“, Tross in den Wellen 4, 8 und 12; Bot-Messung: Fängt der Hauptbot die Wagen, gewinnt er mit mehr ♥; lässt er sie ziehen, verliert er knapp.
