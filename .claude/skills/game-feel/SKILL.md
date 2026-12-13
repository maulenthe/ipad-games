---
name: game-feel
description: Bewegung und Touch-Gefühl für unsere iPad-Spiele – Animationen im DOM-HUD und auf dem Canvas, Gesten (Pan, Pinch, Long-Press, Ziehen), Unterbrechbarkeit, 60 FPS. Nutze ihn, wenn du etwas animierst, eine Geste baust oder änderst, wenn sich etwas träge, zappelig oder „ohne Wirkung“ anfühlt, oder wenn du Bewegung in einem Paket prüfst.
---

# Game-Feel

Gekürzt und angepasst aus den Skills von Emil Kowalski (`gestures`, `interrupt-ui`, `review-animations`, `find-animation-opportunities`, `animation-performance`; MIT, Herkunft in `.claude/skills/SOURCES.md`).
Unsere Lage: reines JS ohne Bibliotheken, Spielwelt auf dem Canvas, Panels als DOM darüber, Finger statt Maus. Vorrang haben `ART.md` des Spiels, `docs/design/<slug>.md` (Bewegungs-Werte) und `STANDARDS.md` §3/§4a.

## 1. Muss es sich bewegen?

Prüfe jede Bewegung mit vier Fragen. Fällt eine durch, baue keine Bewegung.

1. **Wie oft sieht der Spieler das?** Sehr oft (Tippen auf Karte, Panel-Wechsel, Bauen in Serie) → höchstens 100–160 ms, klein. Selten (Wellen-Sieg, neue Stufe, Kapitelende) → darf größer sein und Freude zeigen.
2. **Was sagt die Bewegung?** Erlaubt: Ursache und Wirkung zeigen (Bau wächst aus dem Boden, Nachschub kommt an), Zustand zeigen, Raum erklären (Panel kommt von dort, wo getippt wurde), harten Wechsel abfedern. „Sieht cool aus“ ist kein Grund.
3. **Stört sie die Ruhe im Bild?** (`STANDARDS.md` §4a) Keine Dauerbewegung im HUD, kein Bildschirm-Wackeln.
4. **Wartet der Spieler auf sie?** Dann ist sie zu lang oder falsch.

Lieber eine starke Bewegung an der richtigen Stelle als zehn kleine. Bei Zweifel: weglassen.

## 2. Werte

| Was | Dauer |
|---|---|
| Druck-Rückmeldung auf Knopf | 100–160 ms |
| Tooltip, kleines Popup | 125–200 ms |
| Panel, Leiste | 200–300 ms |
| Großes Fenster (Ende, Kapitel) | bis 500 ms |
| Banner, Wellenstart | darf länger stehen, aber Ein- und Ausblenden je ≤ 300 ms |

- **Kurven:** Rein und raus mit starkem ease-out: `cubic-bezier(0.23, 1, 0.32, 1)`. Bewegung auf dem Bildschirm von A nach B: `cubic-bezier(0.77, 0, 0.175, 1)`. Nie `ease-in` für UI (verzögert genau den Moment, auf den der Spieler schaut). Kurven als Token in `docs/design/<slug>.md` und CSS-Variable, nicht fünfmal von Hand.
- **Nichts kommt aus dem Nichts:** Start bei `scale(0.9–0.97)` + `opacity: 0`, nie `scale(0)`.
- **Herkunft:** Popup und Bau-Menü wachsen vom Tipp-Punkt oder Auslöser (`transform-origin`), nicht aus der Mitte. Große Fenster bleiben mittig.
- **Asymmetrie:** Bewusste Handlung (Halten zum Abreißen, Bestätigen) darf langsamer laufen; die Antwort des Spiels kommt sofort.
- **Gestaffelt:** Mehrere Elemente nacheinander mit 30–80 ms Abstand, nicht alle gleichzeitig.
- **Reduzierte Bewegung:** Unter `prefers-reduced-motion: reduce` Bewegung weglassen, Deckkraft und Farbe behalten.

## 3. Unterbrechbar

Der Spieler ändert seine Meinung mitten in der Animation. Das Spiel folgt sofort.

1. **Starte immer vom aktuellen Wert,** nie von dem Wert, an dem die letzte Animation enden sollte.
2. **Der Zustand ändert sich beim Tippen,** nicht am Ende der Animation. Die Animation zeigt den Zustand, sie entscheidet ihn nie.
3. **Kein Warten:** keine `isAnimating`-Sperre, kein deaktivierter Knopf während einer Animation, keine Warteschlange.
4. **CSS:** `transition` zwischen zwei Zuständen statt `@keyframes` für alles, was man öffnen und schließen kann. Keyframes nur für Einmaliges (Einstieg) oder Endloses (Ladekreis).
5. **Overlay** bekommt beim Schließen sofort `pointer-events: none`.
6. **Alte Timer** (`setTimeout`, `animationend`) bei jeder Änderung abbrechen; vor dem Entfernen den aktuellen Zustand prüfen.
7. **Canvas:** Animationswerte (z. B. `t` 0→1) im Render-Zustand halten und jedes Frame aus dem aktuellen Wert zum Ziel führen (`v += (ziel - v) * k`), dann kehrt eine Umkehr ohne Sprung um. Nie in den Sim-State schreiben (`render.js` ändert keinen State).

Prüfe: Panel öffnen und mitten im Öffnen schließen. Fünfmal in einer Sekunde tippen – das Ende entspricht dem letzten Tipp.

## 4. Gesten (Touch)

Grundsatz: **Solange der Finger liegt, ist das Element der Finger. Nach dem Loslassen übernimmt die Physik.**

- **Folgen 1:1:** Beim Ziehen und Pannen folgt die Kamera bzw. das Element dem Finger ohne Kurve, ohne Dauer, ohne Feder. Direkt `transform` bzw. Kamerawerte setzen; keine CSS-Variable am Eltern-Element pro Bewegung (löst Neuberechnung aller Kinder aus).
- **Loslassen mit Schwung:** Geschwindigkeit der letzten ~100 ms messen und auslaufen lassen (Reibung je Frame), statt hart zu stoppen. Ein Wisch muss genügen: Entscheide nach Strecke **oder** Geschwindigkeit (> ca. 0,11 px/ms).
- **Rand mit Widerstand:** Über die Kartengrenze hinaus nur noch ~20 % der Fingerstrecke bewegen, dann zurückfedern – kein harter Stopp.
- **Zurückschnappen ist schnell.** Langsames Zurück wirkt wie Widerspruch.
- **Abprallen nur nach einem Wurf** (Stärke 0,1–0,3), nie nach einem Knopfdruck.
- **Gekoppelte Werte** (z. B. Abdunklung zu Panel-Position) aus einem Wert ableiten, nicht getrennt animieren.
- **Long-Press** zeigt nach ~150 ms eine sichtbare Ladeanzeige am Finger, damit der Spieler weiß, dass Halten wirkt.
- Ziele ≥ 44 px, Rückmeldung beim Aufsetzen (nicht erst beim Loslassen).

## 5. 60 FPS

- Im DOM nur `transform` und `opacity` animieren. `width`, `height`, `top`, `left`, `margin` lösen Layout aus. Fortschrittsbalken: `transform: scaleX()` mit `transform-origin: left` statt `width`.
- Nie `transition: all`.
- `filter: blur()` sparsam (< 20 px, teuer in Safari).
- Canvas: keine Objekte, Arrays oder Strings pro Frame in heißen Schleifen; Verläufe und Pfade vorbereiten und wiederverwenden.
- Ein `requestAnimationFrame`-Takt für alles (`src/engine/loop.js`), keine eigenen Schleifen.

## 6. Ausgabe bei einer Prüfung

Eine Tabelle, eine Zeile je Befund, mit `datei:zeile`:

| Vorher | Nachher | Warum |
|---|---|---|
| `transition: width .3s ease-out` | `transform: scaleX()` 250 ms, Kurve `--ease-out` | Layout-Eigenschaft, kostet Frames |

Danach ein Urteil: **Blockieren** (träge Kurve, Animation auf sehr häufiger Aktion, Warten auf Animation, Layout-Animation mit einfacher Lösung) oder **Freigeben**.
Reihenfolge der Abhilfe: 1. löschen, 2. kürzer/kleiner, 3. Kurve, 4. Herkunft, 5. unterbrechbar, 6. nur `transform`/`opacity`.
Eigene Ideen für neue Bewegung (z. B. Schwung beim Pannen) gehören nach „Ideen“ im `BACKLOG.md` des Spiels – höchstens 5 je Lauf, nach Nutzen sortiert.
