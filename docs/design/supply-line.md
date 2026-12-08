# Supply Line

**Lebendiges Netz – eine Modellbahn in Messing.** Supply Line ist ein Nachschub-Tower-Defense fürs iPad. Das Netz des Spielers ist der schönste und hellste Teil des Bildes: Wo es reicht, ist Licht (Nacht) bzw. Farbe (Tag). Alles andere tritt zurück.

Dieses Design-System ist die **eine Vorlage** für alle Agenten, die an Supply Line bauen. Quelle im Code: `games/supply-line/src/theme.js` (Farben, `applyTheme` schreibt sie als CSS-Variablen) und `games/supply-line/ART.md` (Art Bible). Weicht der Code ab, gilt nach dem Umbau dieses System; bis dahin steht der Abstand unter „Ist → Ziel“.

## Grundsätze

1. **Lesbarkeit vor Effekten.** Wie bei Mini Metro: Ein Blick zeigt, was passiert und warum. Jede Information steht genau einmal; ein Preis steht nur auf dem Knopf, der kauft.
2. **Helligkeit ordnet.** Von hell nach dunkel: Gegner und Warnungen › Träger und Güter › Gebäude und Türme › Netz-Wege › Gegner-Pfad › Boden im Netz › Boden außerhalb. Ein Effekt, der diese Reihenfolge bricht, ist falsch.
3. **Pfad ≠ Weg.** Der Gegner-Pfad ist ein breites, mattes Band (`map-path`). Netz-Wege sind schmale Metall-Linien (`brass`, `copper`).
4. **Bewegung = Information.** Nur was arbeitet, dreht, raucht oder leuchtet. Höchstens 40 bewegte Effekt-Teile je Bildschirm.
5. **Touch first.** Jedes Ziel ist mindestens `tap-min` (44 px). Kein Hover, keine Tastatur.
6. **Gleiche Dinge gleich bauen.** Panels haben immer dieselbe Reihenfolge: Kopf → Zustand → „Details“ → Ausbau. Zwei Karten nebeneinander haben dieselben Zeilen in derselben Höhe.

## Farbe

Zwei Themen: **Nacht** (das heutige Spiel) und **Tag** (Probe Q, Art Bible 08.12.). Die Oberfläche (Panels, Text, Messing, Signalfarben) ist in beiden gleich; nur die Karte wechselt.

| Rolle | Token | Regel |
|---|---|---|
| Marke, Hauptaktion | `brass` | Höchstens ein Messing-Knopf je Panel. Auswahl = Messing-Ring. |
| Netz, hält, besser | `patina` | Nachher-Werte, „✓ hält“, erforscht. |
| Gefahr | `signal-red` | Nur Gegner und die Stelle, an der man handeln muss. Ein leerer Turm hat genau ein rotes Zeichen. |
| Warnung | `amber` | Unter 5 % leer, Gebäude wartet. Kein Blinken. |
| Text | `ink`, `ink-muted` | Dampfweiß auf dunklem Panel; grau nur für zweitrangige Zeilen. |
| Güter | `good-*` | Jedes Gut hat genau eine Farbe, auf der Karte und in Panels gleich. |

Kontrast: Text ≥ 4,5 : 1 auf seinem Grund, Icons und Ränder ≥ 3 : 1. Farben, die man unterscheiden muss, unterscheiden sich auch in der Helligkeit (Farbsehschwäche).

## Schrift

Die Systemschrift des iPad (SF Pro) – wie es Apple für Apps empfiehlt: scharf, schnell, kein Laden von Dateien. **Sieben Stufen, keine weiteren:** `display` 28 · `title` 22 · `headline` 17 · `body` 15 · `value` 15 (fett, tabellarische Ziffern) · `label` 13 · `micro` 12 (nur Preise). Zahlen immer mit `font-variant-numeric: tabular-nums`, damit sie beim Zählen nicht springen.

## Raum und Form

- **8er-Raster:** Abstände nur aus `space-1` … `space-8` (4, 8, 12, 16, 24, 32 px).
- **Drei Radien:** `radius-s` 6 (Chips, Balken), `radius-m` 12 (Knöpfe, Karten), `radius-l` 16 (Panels). Runde Dinge `radius-round`.
- **Bildschirm:** iPad quer, Referenz 1180 × 820 und 1366 × 1024; HUD hält die Safe Area ein.
- **Schatten:** Keine weichen Schmuck-Schatten in der Oberfläche. Panels trennen sich durch `surface-panel` und `line-panel`. Auf der Karte trägt der Schlagschatten (`map-shadow`) die Tiefe.

## Icons und Bilder

- Icons sind Code (`src/icons.js`), ein Zeichen je Gut, Gebäude und Effekt; in Panels und auf der Karte dasselbe Zeichen.
- Alles auf der Karte zeichnet Canvas. Bild-Dateien nur für Titelbilder, Menü und App-Symbol (`assets/Logos`).
- Die Marke: Messing-Linie wie ein Metro-Plan, Kupfer-Zahnrad, drei Güter. Außerhalb des App-Symbols immer mit 22 % Eckradius.

## Bewegung

Dezent und mit Bedeutung: Bauen wächst in 250 ms aus dem Boden (0,85 → 1, ease-out); Nachschub kommt an = patinagrüner Ring „bereit“ (0,9 s); Wellenstart = Banner 1,5 s. Kein Bildschirm-Wackeln.

## Ist → Ziel (Messung 08.12., `style.css`)

| Bereich | Ist | Ziel |
|---|---|---|
| Schriftgrößen | 13 verschiedene (10–22 px) | 7 Stufen; 10/11 → `micro`, 14 → `label` oder `body`, 16 → `body` oder `headline`, 18–20 → `headline` oder `title` |
| Eckradien | 8 verschiedene (2–16 px) | 3 + rund |
| Abstände | frei gewählt | 8er-Raster |
| Farben | alle aus `theme.js` ✓ | bleibt so |

## Für Agenten

Neue Oberfläche nutzt nur diese Tokens (als CSS-Variablen über `applyTheme`). Keine neue Farbe, Größe oder Rundung ohne Eintrag hier. Vor UI-Arbeit den Skill `frontend-design` laden; `ART.md` geht bei Karten-Grafik vor.
