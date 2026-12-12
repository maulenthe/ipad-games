---
name: ui-review
description: Feste Prüfung von HUD, Panels und Menüs aus Spielersicht – 10 Heuristiken mit Punkten, Befunde nach Schwere P0–P3, drei Spieler-Typen, Grenzfall-Daten. Nutze ihn für QA-, Art- und CEO-Spieltests, für die Prüfung einer Probe (Spaß-Tor) und vor dem Abschluss eines UI-Pakets.
---

# UI-Review

Angepasst aus Impeccable `critique` (Paul Bakaus, Apache 2.0) und Emil Kowalskis `break-ui` (MIT); Herkunft in `.claude/skills/SOURCES.md`. Wir übernehmen nur das Prüfschema, keine Skripte.
Vorrang haben `STANDARDS.md` §4/§4a, `ART.md` und `docs/design/<slug>.md`. Schreibe nach `STANDARDS.md` §10.

## Ablauf

1. **Ansehen:** Spiel per Smoke oder Playwright bei 1180 × 820 (und, wenn das Layout es betrifft, 1366 × 1024) öffnen. Touch-Emulation an. Höchstens 2 Screenshots je Prüfung.
2. **Spielen:** Die Hauptaufgabe des Bildschirms einmal ausführen (z. B. „Turm bauen und Welle starten“), nicht nur ansehen.
3. **Punkte vergeben** (Tabelle unten), dann **Befunde** und **Spieler-Typen**.
4. **Grenzfälle** (unten) für jedes neue oder geänderte Panel.
5. **Bericht** im Format unten. Befunde mit P0/P1 werden Aufträge in der `FEEDBACK.md` des Spiels.

## 10 Heuristiken (je 0–4 Punkte)

4 = wirklich sehr gut, 3 = gut mit kleinen Lücken, 2 = spürbare Probleme, 1 = schwer, 0 = fehlt. Ehrlich werten: Die meisten Oberflächen liegen bei 20–32 von 40.

| # | Heuristik | Frage im Spiel |
|---|---|---|
| 1 | Zustand sichtbar | Sehe ich Gold, Leben, Welle, Munition und was gerade passiert, ohne zu suchen? |
| 2 | Sprache des Spielers | Begriffe aus `GLOSSAR.md`, Icons statt Fachwörter, Zahlen mit Einheit? |
| 3 | Kontrolle und Freiheit | Kann ich abbrechen, zurück, Bau abreißen, pausieren? |
| 4 | Einheitlich | Gleiche Knöpfe, Farben, Positionen für gleiche Dinge in allen Panels? |
| 5 | Fehler verhindern | Warnt das Spiel vor teuren oder endgültigen Aktionen und vor einer drohenden Niederlage? |
| 6 | Erkennen statt Erinnern | Steht Preis und Wirkung an der Wahl (Vorher/Nachher), oder muss ich mir Werte merken? |
| 7 | Flüssig für Geübte | Wenige Tipps für häufige Aktionen (Kettenplan, Serie bauen)? Keine Klickorgie? |
| 8 | Ruhig und klar | Nur was jetzt zählt ist sichtbar; kein Dauerblinken, keine Text-Wände (§4a)? |
| 9 | Aus Fehlern lernen | Sagt das Spiel nach Verlust oder Engpass, warum und was hilft? |
| 10 | Hilfe | Lernkarte, Tutorial, Info per Long-Press – kurz und im richtigen Moment? |

Bänder: 36–40 sehr gut · 28–35 gut · 20–27 brauchbar · 12–19 schwach · 0–11 kritisch.
Trifft eine Heuristik auf den Bildschirm nicht zu, `n/a` mit Grund und Maximum anpassen (z. B. 24/32).

## Schwere

- **P0** – Spieler kommt nicht weiter (Knopf fehlt, Panel verdeckt Ziel, Absturz).
- **P1** – Spieler ist verwirrt oder verliert ohne Grund. Vor der nächsten Probe beheben.
- **P2** – stört, aber es gibt einen Weg. Nächstes Paket.
- **P3** – Politur. Nach `POLISH.md` (SL) bzw. „Ideen“.

## Drei Spieler-Typen

Führe jeden Typ durch die Hauptaufgabe und nenne die genaue Stelle, an der er scheitert.

- **Mauritz am Abend:** kennt Strategiespiele, hat 20 Minuten, spielt auf dem Sofa mit einer Hand. Will sofort verstehen, warum er gewinnt oder verliert.
- **Erste Partie:** kennt das Spiel nicht, liest wenig, tippt auf das, was auffällt.
- **Planer:** spielt die 10. Partie, will schnell bauen, Werte vergleichen und optimieren.

## Grenzfälle (aus `break-ui`)

Prüfe jedes neue Panel mit schlimmsten Daten (im Test oder per Konsole, nie im echten Spielstand speichern):
- Lange deutsche Wörter („Munitionsnachschubdepot“) und die englische Fassung.
- Große Zahlen (Gold 123 456, Welle 99, Lager 9 999) und null (leeres Lager, kein Turm).
- Viele Einträge (alle Türme, alle Ketten) und ein einziger Eintrag.
- Beide Bildschirmgrößen, dazu Hochformat-Drehung (darf nichts zerstören).
Jeder Bruch (Überlauf, abgeschnitten, Zeile springt, Zahl zappelt ohne `tabular-nums`) ist ein Befund mit Fix.

## Bericht (max. 25 Zeilen)

```
UI-Review <Spiel> <Version> – <Bildschirm/Probe>, 1180×820
Punkte: 27/40 (brauchbar) · 1:3 2:3 3:2 4:3 5:2 6:2 7:3 8:3 9:2 10:4
Eigenes Gesicht: Wirkt der Bildschirm wie unser Spiel (ART.md) oder austauschbar? 1 Satz.
Trägt: 2–3 Punkte, konkret.
Befunde (max. 5, nach Schwere):
1. [P1] Was – Warum es stört – Fix (Datei/Element).
Spieler-Typen: je 1 Zeile, nur wenn einer scheitert.
Grenzfälle: was brach, oder „keine Brüche“.
```

Der QA-Spaß-Wert (Spaß x/10) bleibt daneben bestehen: Er misst, ob das Spiel Freude macht; dieser Skill misst, ob der Spieler es versteht.
