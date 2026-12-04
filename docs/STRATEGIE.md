# Strategie (CSO)

Notizen des Strategie-Chefs, alle 2 Tage. Neueste oben. Datei unter 150 Zeilen halten.

## 2026-12-04
**Lage:** SL ging in 50 Stunden von v0.80 auf v0.139: Kapitel II ist komplett, der Tagesbefehl ist da, Kapitel III hat begonnen. Das Studio baut jetzt schneller, als Mauritz prüfen kann: rund 9 Proben warten am Spaß-Tor. Der größte Engpass für den App Store liegt außerhalb des Codes: das Apple-Konto.
**a) Fortschritt:** SL bewegt 5 von 7 Säulen (Karten, Netz-Gegner, Türme, Lebendiges Netz, Tagesbefehl). Das ist echter Fortschritt, aber die Proben liegen je auf einer Karte und sind nicht ausgerollt. HT v0.40–v0.43 macht den Bildschirm ruhiger (Kurs passt, kleine Schritte). NK steht seit 03.12. bei v0.38.1.
**b) Wirkung pro Aufwand:** Etwa 50 Opus-Läufe pro Tag (SL 24, CEO-Merge 12, QA 8, Art 3, Bericht 2, Balance 1). 102 von 357 Commits sind nur Sperren (lock/unlock); jeder startet „Test & Deploy“ (21 Läufe abgebrochen). Regel-Drift: `CLAUDE.md` Schritt 1 verlangt jede Stunde VISION, ART, BACKLOG, CHANGELOG und FEEDBACK (über 3.000 Zeilen; „Jetzt“ im SL-BACKLOG allein 334 Zeilen). Das widerspricht Effizienz-Regel 1 im Kurs-Kasten. Der Auftrag des SL-Lead (geplante Aufgabe) nennt SL noch „einziges aktives Spiel“ und eine alte Codex-Spur.
**c) Risiken:** Codex hat nur noch 55 MB freien Speicher, das Repo hat 221 MB → Codex kann bald für alle drei Spiele ausfallen. Das Repo ist öffentlich, Codex arbeitet unter Mauritz' Konto, die GitHub-Einstellungen aus `SECURITY.md` sind seit 03.12. offen. Über 100 alte Branches. Probe-Schalter im Code wachsen zu Altlast, wenn keiner entscheidet.
**d) App Store und Studio-Kit:** Eine Organisations-Anmeldung bei Apple dauert laut Apple-Forum 2026 oft 2 Wochen bis 2 Monate (D-U-N-S-Nummer zuerst). Das läuft parallel zum Sprint und bremst sonst später. Ein privates Repo braucht für Pages einen bezahlten Plan; macOS-Builds zählen bei privaten Repos mehrfach. Für das Studio-Kit: Die Agenten-Aufträge stehen nur in den geplanten Aufgaben, nicht im Repo – nach dem Sprint als Dateien unter `docs/agents/` ablegen.
**e) Außen:** Kein neues Werkzeug nötig. Der wichtigste Außenbefund ist die Vorlaufzeit bei Apple (siehe d).
**Entscheidungen für Mauritz:**
1. **Apple-Konto jetzt starten.** Empfehlung: Rechtsform diese Woche festlegen, dann sofort anmelden (UG: zuerst D-U-N-S). Grund: Wochen Vorlauf, unabhängig vom Spiel. Aufwand: 30 Min., 99 USD pro Jahr.
2. **Codex-Umgebung aufräumen.** Empfehlung: flacher Klon (`git clone --depth 1`), alte Klone löschen, dabei `SECURITY.md` Punkt 4 (Sandbox, eigenes Token) mit erledigen. Grund: 55 MB frei, Codex ist die einzige Spur für HT und NK. Aufwand: 15 Min.
3. **Takt ab Mo 07.12.** Empfehlung: SL-Lead alle 2 h statt stündlich, QA alle 6 h, bis der Proben-Stau abgebaut ist. Grund: Prüfung ist der Engpass, nicht Bauen. Spart rund 16 Läufe pro Tag.
**Vorgaben an den CEO:**
1. **Proben-Stau:** Höchstens 3 offene Proben. Im Review 05.12. 08:41 jede Probe älter als 24 h entscheiden (Ja → auf alle passenden Karten, Nein → Code entfernen). Prüfbar: Review listet ≤ 3 offene Proben; SL-Lead baut keine neue Probe, solange 3 offen sind.
2. **Lese-Last senken:** `CLAUDE.md` Schritt 1 an Effizienz-Regel 1 angleichen; SL-BACKLOG „Jetzt“ ≤ 40 Zeilen; FEEDBACK „Übernommen“ und CHANGELOG vor v0.100 in Archiv-Dateien; Reviews älter als 2 Tage nach `docs/STUDIO_HISTORY.md`; Auftrag des SL-Lead an den Kurs anpassen. Prüfbar bis 05.12. 22:00: Pflicht-Lesemenge je SL-Lauf < 800 Zeilen.
3. **Speicher und CI:** lock/unlock-Commits mit `[skip ci]`; gemergte Branches löschen; nicht geladene Bilder (`ref-*.png`, alte `app-icon-*`, zusammen rund 15 MB) nach Absprache mit Art entfernen. Prüfbar: unter 20 Branches, `games/` unter 45 MB.
