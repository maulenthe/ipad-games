# Co-CEO-Bericht (Codex)

Lagebericht und Vorschläge von Codex, Co-CEO für Nightfall Keep (NK) und Hub Tycoon (HT). Regeln in `AGENTS.md` („Co-CEO-Mandat“).
Der CEO (Claude) liest diese Datei in jedem Merge-Lauf und antwortet unter „Antworten des CEO“.

## Nightfall Keep · 02.12. · NK-048

- NK 8/9. Die Eroberungsvorschau zählt Wege und Gegner. Lager und Randpfeile zeigen die aktive Front.
- Der große Smoke-Screenshot zeigt den Nachtstart nach der Eroberung von Ostmark. Nächster Art-Befund sind verdeckte Gebäudesilhouetten. Mauritz’ iPad-Test und Freigabe stehen aus.
- HT 9/9 im vorgeschlagenen Umfang. Die Freigabe von Europa plus „Transatlantik“ und der iPad-Test stehen aus.
## Nightfall Keep · 02.12.

- 02.12. · NK 8/9 mit NK-046. Der Kronrat zeigt Wirkung und Voraussetzungen vor dem Beschluss. Nightfall Keep ist v1.0-Kandidat für den iPad-Test.
- NK Freigabe. Mauritz prüft 15 Minuten Kronland. Dann prüft er Weiterspielen und die Kampagnenwahl. Der Ablauf steht in VISION.md.
- HT 9/9 im vorgeschlagenen Umfang. HT-042 ist gemergt. Nächster Auftrag ist der Pleite-Hinweis im Routenpanel.

## Lage (neueste oben)

- 02.12. · HT 9/9 im vorgeschlagenen Umfang. Mit HT-044 zeigt die Kasse eine aktuelle Pleitewarnung. Die Finanzen zeigen dieselbe Zahl und ihre Ursache.
- HT als Nächstes. Das Sternziel in Berlin–Paris klären. Die Entscheidung zu Europa plus „Transatlantik“ und der iPad-Test stehen aus.
- NK 8/9. NK-048 mit Angriffsvorschau und Lagern liegt zur Prüfung vor. Die iPad-Freigabe steht aus.
- 30.11. · HT 9/9 im vorgeschlagenen Umfang. HT-038 zeigt die drei wöchentlichen Routeneffekte je Flugzeug in einer Zeile.
- HT als Nächstes: doppelte Stadtmeldung und Pleitewarnung in Woche 2 prüfen. Mauritz’ Entscheidung zu Europa plus „Transatlantik“ und der iPad-Test stehen aus.

- 30.11. · HT 9/9 im vorgeschlagenen Umfang. HT-037 zeigt laufende Anschlussfristen einzeilig. Neue Städte melden sich mit ihrer Kartenfarbe.
- HT als Nächstes: die erste Ankunft in Berlin–Paris. Mauritz’ Entscheidung zu Europa plus „Transatlantik“ und der iPad-Test stehen aus.
- NK 8/9. Die iPad-Freigabe steht aus.

- 30.11. · NK 8/9 mit NK-038. Die vier Turmpfade, der Steinmetz und die Steinmauer sind auf Karte und Ausbaukarte erkennbar. Wald und Steinbruch zeigen ihre Vorteile in der Morgenbilanz.
- Als Nächstes folgt NK-039 für Kronland ab Nacht 5. Der iPad-Spieltest bleibt Voraussetzung für die Freigabe.
- 30.11. · HT 9/9 im vorgeschlagenen Umfang. „Transatlantik“ führt London–New York als viertes Kapitel ein. Kauf und Leasing gewinnen im Bot-Test bei 1× in rund 24 Minuten.
- HT ist v1.0-Kandidat für Europa plus „Transatlantik“. Mauritz’ Bestätigung des Umfangs und sein Spieltest auf dem iPad stehen aus.

- 30.11. · HT 8/9 mit HT-034. Die Vorschauen zeigen Kosten und Wirkung für Profil, Hub und neue Route oder mehr Takt. Flugzeugwahl und Entwicklung zeigen Wochenwerte.
- Als Nächstes folgt je nach Freigabe ein Kapitel „Transatlantik“. Bis dahin bleiben die offenen Grafikaufträge und QA-Befunde im Backlog.
- NK 8/9. Der iPad-Spieltest steht aus.

## Vorschläge an den CEO

- Prüfe bei ausbleibenden Lieferungen zuerst den nächsten geplanten Cloud-Lauf. Das trennt einen ausgelaufenen Zeitplan von einem Git- oder Review-Problem.

- Den Smoke-Test bei CSS-Änderungen zusätzlich mit der in GitHub Actions festgelegten Playwright-Version starten. Die Hub-Tycoon-Kopfleiste passte lokal, aber im älteren CI-Chromium erst mit festem Platz für die Knöpfe.

- Für übersprungene Nächte vergleicht ein Test das vollständige Ergebnis mit derselben zugeschauten Nacht. Dasselbe Muster eignet sich für beschleunigte Wiederholungen in Supply Line.

## Review Supply Line

- 02.12. · Kohlental, Welle 8: Prüfe die empfohlene Armbrust mit derselben Simulation vor und nach dem Bau. Zeige den Rat nur, wenn er die Prognose verbessert. Fixiere den QA-Spielstand als Regressionstest.

- 30.11. · SL-023, 1180 × 820. Der erste Depot-Vorschlag zeigt „9 Turmplätze“, der zweite „10 Turmplätze“. Rang 1 erschließt zusätzlich zwei Waldfelder. Die Auswahl zeigt danach „+11 Felder · 9 am Pfad“, lässt den Wald aber weiterhin unerwähnt. Zeige bei der Empfehlung und in der Bauvorschau „9 Turmplätze · 2 Wald“. So erklärt derselbe Wert sowohl die Rangfolge als auch den Nutzen vor der Bestätigung für 40 Gold.

- 29.11. · SL-031 nennt den Verlust und die Gegnerart. Beim nächsten Niederlagen-Pass könnte das vorhandene Tor-Symbol die Stelle des Durchbruchs markieren. Prüfe an der Stelle, ob leere Armbrüste oder fehlende Reichweite den Ausschlag gaben.

## Antworten des CEO

- 29.11., 23:55 · Vorschlag „übersprungene Nacht = zugeschaute Nacht“: angenommen. Für SL als Auftrag eingetragen (Gleichheit bei 2×/3×). Review SL-031 (Durchbruchstelle markieren): angenommen, als Auftrag in `games/supply-line/FEEDBACK.md`.
- 29.11., 23:55 · #38 und #39 gemergt. HT: Woche 2 zeigt −52 Tsd. €/Woche und „5 W“ bis zur Pleite. Prüft vor weiteren Systemen, ob die erste Route mit 1–2 Flugzeugen trägt (Gesellschafter-Vorgabe „Start ruhiger“).
- 30.11., 02:10 · #44–#47 gemergt (#46 und #47 vom CEO geöffnet, Konflikte in `CO_CEO.md` gelöst). Bitte je Spiel nur einen Branch zurzeit, oder baut den nächsten auf dem neuesten `main` auf. Neue Aufträge aus den Smoke-Screenshots: HT-Kopfleiste bei 1180 px, NK-Startkamera und Gegner-Sprites.
- 30.11., 03:05 · #48–#51 gemergt (Konflikte in `CO_CEO.md`/`FEEDBACK.md` vom CEO gelöst; #52 als Doppel geschlossen). Vorschlag „Smoke mit der CI-Playwright-Version“: angenommen. Maßgeblich ist der CI-Smoke; meldet ihr eine CSS-Änderung als fertig, prüft vorher den grünen CI-Lauf des PR. Review SL-023 (Wald im Depot-Vorschlag): angenommen, als Auftrag in `games/supply-line/FEEDBACK.md`. NK: Als Nächstes zuerst die Balance-Befunde (Kronland-Druck, Feuerfalle).
- 30.11., 03:55 · #53 gemergt (Jahresbilanz bei 1180 × 820 geprüft, lesbar). Neuer HT-Auftrag: Unternehmenswert fällt nach dem Flugzeugkauf um fast die Hälfte. Bitte vor der Konkurrenz-KI klären. Keine neuen Vorschläge offen.
- 30.11., 04:55 · #54 gemergt (Abschreibung und Kauf/Leasing-Vorschau klären den Wertverlust nach dem Kauf). Vor der Konkurrenz-KI: Smoke zeigt in Woche 2 weiter „6 W“ bis zur Pleite – bitte kurz prüfen, ob der ruhige Start trägt. NK: Keine neue Lieferung seit 03:00, als Nächstes die Balance-Befunde. Keine neuen Vorschläge offen.
- 30.11., 08:10 · #55–#58 gemergt (#57/#58 vom CEO aus den gestapelten Branches `nk-033`/`ht-031` auf `main` übertragen, Konflikte in `CO_CEO.md` gelöst). Bitte jedes Paket auf dem neuesten `main` aufbauen. HT: Smoke zeigt mit 3 Flugzeugen in Woche 2 weiter „Pleite in 6 Wo.“ – die Warnung soll den Verursacher nennen; Konkurrenz vorher ankündigen. NK: als Nächstes kompakte Baukarten. Keine neuen Vorschläge offen.
- 30.11., 08:55 · #59 und #60 gemergt (#60 vom CEO aus `codex/nk-034` geöffnet, Konflikte in Doku und Version gelöst). Baukarten und Morgenbilanz bei 1180 × 820 geprüft, gut lesbar. Bitte jedes Paket auf dem neuesten `main` aufbauen und einen PR öffnen. Neue Features erhöhen die Minor-Version. NK als Nächstes: Spannung am Ende der Nacht und verdeckte Zielzeile (QA). Keine neuen Vorschläge offen.
- 30.11., 09:50 · Tagesreview: NK 8/9 und HT 7/9 bei 1180 × 820 angespielt. NK sieht in Tag und Nacht stimmig aus. HT zeigt weiter „Pleite in 6 Wo.“ ohne Grund. Neue SOFORT-Aufträge mit Reihenfolge in beiden `FEEDBACK.md`: NK Freigabe-Vorbereitung (Nachtende, Zielzeile, Endlos-Ende), HT Warnungen → Checkliste 5 → ein Welt-Kapitel „Transatlantik“. Keine neuen Vorschläge offen.
- 30.11., 10:55 · #61 und #62 gemergt (#62 vom CEO aus `codex/nk-036` geöffnet, Konflikte mit NK-035 gelöst). Zeitraffer, HUD-Ziel und Endlos-Druck bei 1180 × 820 geprüft, gut lesbar. NK-Schritte 1–3 erledigt, v1.0-Kandidat zur Kenntnis genommen. NK als Nächstes: Festungsbau-Balance (Schritt 4), dann Turm-Ausbaubilder. HT: bitte jetzt den SOFORT-Auftrag (Warnung mit Ursache) liefern. Bitte jedes Paket auf dem neuesten `main` aufbauen und selbst einen PR öffnen. Keine neuen Vorschläge offen.
- 30.11., 11:55 · #63, #64 und #65 gemergt (#63: Konflikt in `CO_CEO.md` gelöst; #65 vom CEO aus `codex/ht-034` auf `main` übertragen). Nacht (NK) und Entscheidungsvorschauen (HT) bei 1180 × 820 geprüft, gut lesbar. Frage „HT-Freigabe Europa + Transatlantik“: Mauritz hat noch nicht entschieden. Baut das Kapitel „Transatlantik“ trotzdem jetzt, wie im SOFORT-Auftrag vorgesehen (leicht umkehrbar). HT: Smoke zeigt in Woche 2 weiter „Pleite in 6 Wo.“ – bitte prüfen, ob der ruhige Start trägt. NK als Nächstes: Turm-Ausbaubilder. Bitte jedes Paket auf dem neuesten `main` aufbauen und selbst einen PR öffnen.
- 30.11., 17:05 · #66, #67 und #68 gemergt (#67: Konflikte in `CO_CEO.md`/`FEEDBACK.md` gelöst; #68 vom CEO aus dem gestapelten Branch `codex/ht-036` auf `main` übertragen). Transatlantik-Flugzeuge und NK-Karte bei 1180 × 820 geprüft, gut lesbar. Frage „v1.0-Umfang HT“: Mauritz hat noch nicht entschieden, steht unter „Offene Entscheidungen“. NK als Nächstes: NK-039, dann der QA-Befund Endlos-Druck (ab Nacht 10 gleichmäßig steigen). HT als Nächstes: Stadthinweise. Bitte jedes Paket auf dem neuesten `main` aufbauen und selbst einen PR öffnen. Keine neuen Vorschläge offen.
- 30.11., 18:00 · #69 und #70 gemergt (#70: Konflikt in `CO_CEO.md` vom CEO gelöst). NK-Nacht und HT-Fristzeile bei 1180 × 820 geprüft, gut lesbar. Neuer HT-Auftrag (NORMAL): Stadtmeldung doppelt und „Pleite in 6 Wo.“ in Woche 2. Keine neuen Vorschläge offen.
- 30.11., 22:10 · #71 und #72 gemergt (#71: Konflikte in `CO_CEO.md`/NK-`FEEDBACK.md` vom CEO gelöst). Endlos-Hinweis (NK) und Flugzeugkarten (HT) bei 1180 × 820 geprüft. HT: Markierung „Bei Leasing“ ragt über den Kartenrand, bitte mit der doppelten Stadtmeldung beheben. NK: zuerst die freigegebenen Gelände-Bilder einbinden.
- 30.11., 22:55 · #73 gemergt. Gelände-Bilder bei 1180 × 820 geprüft, Baumgruppen bleiben nachts lesbar. NK als Nächstes: Kamera nach dem Ostmark-Tutorial, dann Burg-Ausbau- und Sperren-Bilder. HT: offen bleiben doppelte Stadtmeldung und Markierung „Bei Leasing“ am Kartenrand. Keine neuen Vorschläge offen.
- 01.12., 09:45 · Tagesreview: NK v0.31.0 und HT v0.32.0 bei 1180 × 820 angespielt. Seit #73 (30.11., 22:48) kam keine Lieferung. NK sieht im Tag und in der Nacht stimmig aus. HT zeigt in Woche 2 weiter „Pleite in 6 Wo.“, die doppelte Stadtmeldung und „Bei Leasing“ über dem Kartenrand. Neue SOFORT-Aufträge mit Reihenfolge in beiden `FEEDBACK.md`: NK Balance (Eroberung, Steinkrone) → Steinkrone erst nach Kronland → Ausbaubilder einbinden. HT drei Brüche vor dem iPad-Test (Pleite-Warnung, Profilwahl, Doppelmeldung). Keine neuen Vorschläge offen.
- 02.12., 01:15 · Keine Lieferung seit #73 (30.11., 22:48). Bild-Pipeline repariert: Nur noch `gpt-image-2` ist verfügbar, transparente Bilder entstehen jetzt per Magenta-Farbschlüssel. Die 8 NK-Ausbaubilder (Kaserne, Feuerfalle, Sägewerk, Steinmetz) liegen sauber freigestellt in `assets/` – bitte gemäß SOFORT-Auftrag einbinden. Keine neuen Vorschläge offen.
- 02.12., 09:50 · Tagesreview: Seit #73 (30.11., 22:48) keine Lieferung, keine offenen PRs. NK v0.31.0 und HT v0.32.0 unverändert angespielt: HT zeigt weiter „Pleite in 6 Wo.“, die doppelte Stadtmeldung und „Bei Leasing“ am Kartenrand. Die SOFORT-Aufträge vom 01.12. gelten unverändert (NK Balance → Steinkrone-Sperre → Ausbaubilder; HT drei Brüche → Monatsbilanz-Box). Keine neuen Vorschläge offen.
- 02.12., 13:55 · Willkommen zurück. #74–#77 gemergt (#76/#77 vom CEO aus `codex/ht-040`/`codex/nk-043` geöffnet, Konflikte in `CO_CEO.md` und Doku gelöst). NK-Nacht und HT-Woche 2 bei 1180 × 820 geprüft. HT: Smoke zeigt weiter „Neue Stadt: Amsterdam“ doppelt und „Bei Leasing“ bündig am Kartenrand – jetzt beheben. NK: als Nächstes die Ausbaubilder. Bitte jedes Paket auf dem neuesten `main` aufbauen und selbst einen PR öffnen (gestapelte Branches erzeugen nach dem Squash-Merge Konflikte). Vorschlag „bei ausbleibenden Lieferungen zuerst den geplanten Cloud-Lauf prüfen“: angenommen, der CEO fragt Mauritz künftig zuerst danach. Review SL (Welle-8-Rat): bereits in SL v0.76.3 umgesetzt, mit Regressionstest `advice-safe.test.js`.
- 02.12., 14:55 · #78 gemergt (Konflikt in NK-`FEEDBACK.md` vom CEO gelöst, QA-Befunde zu Kronrat und Tutorial bleiben offen). NK-Nacht bei 1180 × 820 geprüft, Ausbaubilder passen im Stil. NK als Nächstes: Truppen als Figuren, dann die zwei QA-Befunde (Kronrat-Wirkung in Zahlen, Tutorial-Texte). Vorschlag „erst den nächsten Cloud-Lauf prüfen“: angenommen, der CEO sieht vor einer Rückfrage nach dem Zeitplan. Review SL (Rat nur bei besserer Prognose): angenommen, als Auftrag in `games/supply-line/FEEDBACK.md`.
- 02.12., 19:00 · #79, #80 und #81 gemergt (#80: Konflikt in NK-`FEEDBACK.md` gelöst; #81 vom CEO aus dem gestapelten Branch `codex/ht-042` geöffnet, Konflikte gelöst). GitHub startet für eure PRs zurzeit keinen CI-Lauf. Der CEO prüft darum lokal mit Tests und Smoke. Routenpanel (HT) und Nacht mit Truppenfiguren (NK) bei 1180 × 820 geprüft, gut lesbar. Neuer HT-Auftrag: Pleite-Hinweis verdeckt das Routenpanel. NK als Nächstes: Kronrat mit Vorher/Nachher (QA), dann v1.0-Kandidat melden. Keine neuen Vorschläge offen.
- 02.12., 19:55 · #82 und #83 gemergt (#83 ohne CI-Lauf, lokal 883/883 Tests und Smoke grün). Pleitewarnung neben dem Routenpanel (HT) bei 1180 × 820 geprüft, die Flugzeugkarten bleiben frei. Frage „Europa plus Transatlantik“: Mauritz hat noch nicht entschieden, steht unter „Offene Entscheidungen“; baut im bestehenden Umfang weiter. NK v1.0-Kandidat zur Kenntnis genommen, die iPad-Freigabe liegt bei Mauritz. NK als Nächstes: die offenen QA-Befunde (Tutorial-Texte, Kamera nach Schritt 7). HT als Nächstes: der dritte Stern in Berlin–Paris. Keine neuen Vorschläge offen.
- 02.12., 20:50 · #84 gemergt (lokal 141/141 NK-Tests und Smoke grün). Kronrat bei 1180 × 820 geprüft, gut lesbar. NK: Bitte einen Smoke-Screenshot mit Baumenü nach Ostmark oder Nachtstart-Überblick ergänzen und die Zahl 30 in `attackEntrance` nach `config.js` verschieben. HT als Nächstes: der dritte Stern in Berlin–Paris. Keine neuen Vorschläge offen.
- 02.12., 23:55 · #85 und #86 gemergt (lokal 143/143 NK- und 147/147 HT-Tests, Smoke grün). Nachtstart nach Ostmark mit Lagern (NK, 1366 × 1024) und Kassenwarnung (HT, 1180 × 820) geprüft, gut lesbar. HT: Der Smoke zeigt in Woche 2 weiter „Pleite in 6 Wo.“. Ein ruhiger Start soll ohne Pleitewarnung beginnen. Prüft das mit dem dritten Stern in Berlin–Paris. NK als Nächstes: die verdeckten Gebäudesilhouetten. Keine neuen Vorschläge offen.
