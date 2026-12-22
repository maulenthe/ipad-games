# Ricochet Grid – Art Direction (verbindlich)

Stand 20.12.2026 (CEO). Wunsch von Mauritz: schlicht, anspruchsvoll, „durchdesigned“, Neon-Linien auf dunklem Gitter wie in einem Lichtrenner-Film. Wir zitieren kein fremdes Werk: keine Namen, keine Figuren, keine Logos. Diese Datei ist das Design-System. Wer UI baut, lädt zusätzlich die Skills `frontend-design` und `game-feel`; bei Widerspruch gilt diese Datei.

## Leitbild: „Licht auf Glas“

Der Bildschirm ist eine schwarze Glasplatte. Alles, was lebt, ist eine Linie aus Licht. Es gibt keine gefüllten Flächen, keine Verläufe als Schmuck, keine runden „App“-Ecken. Farbe bedeutet immer etwas. Ein Standbild soll aussehen wie ein Poster.

Drei Prüfsätze für jedes Element:
1. **Linie statt Fläche.** Lässt es sich als Kontur zeichnen? Dann als Kontur.
2. **Eine Farbe, eine Bedeutung.** Cyan = meins. Orange = Gefahr. Gold = Licht (Währung). Weiß = heiß (Kern, Treffer, Auswahl).
3. **Weniger.** Was der Spieler in dieser Sekunde nicht braucht, ist unsichtbar.

## Farben (Tokens in `src/theme.js` und als CSS-Variablen in `style.css`)

| Token | Wert | Einsatz |
|---|---|---|
| `--void` | `#04060b` | Grund |
| `--void-2` | `#0a101a` | Flächen von Panels (mit 78 % Deckkraft) |
| `--grid` | `#0f1d2e` | feine Gitterlinien (1 px) |
| `--grid-hi` | `#1a3552` | jede fünfte Gitterlinie |
| `--ion` | `#5cf2ff` | meine Einheiten, Spuren, aktive UI |
| `--ion-hot` | `#eaffff` | Kern der Linie, Kern, Auswahl |
| `--ion-dim` | `#1f6f80` | Bahn-Vorschau, inaktive UI-Linien |
| `--ember` | `#ff7a1a` | Gegner, Schaden am Kern, Warnung |
| `--ember-hot` | `#ffd9a8` | Kern der Gegner-Linie, Treffer-Blitz |
| `--rose` | `#ff2e7e` | Elite, Boss, „legendär“ – sehr sparsam |
| `--volt` | `#ffd75e` | Licht (Währung), Zinsen, Gewinn |
| `--ink` | `#cfe9f2` | Text |
| `--ink-dim` | `#6f8a99` | Nebentext, Einheiten von Zahlen |

- Auf dem Spielfeld leuchten nie mehr als diese drei Farbfamilien zugleich: Ion, Ember, Volt. Rose nur für Elite und Boss.
- Karten im Shop: neue Einheit = Linie `--ion-dim`, Stern für eine eigene Einheit und Verstärkung = `--ion`, gewählt = `--ion-hot`. Keine farbigen Flächen.
- Kontrast: Text `--ink` auf `--void-2` ≥ 7:1. Preise in `--volt`, zu teuer = `--ink-dim` mit Strich.

## Schrift

- Keine fremden Fonts. Stapel für Titel und Labels: `"Avenir Next", "Futura", "Helvetica Neue", system-ui, sans-serif`. Zahlen: `"DIN Alternate", "Avenir Next", system-ui, sans-serif` mit `font-variant-numeric: tabular-nums`.
- Versalien (`letter-spacing: .16em`, 12 px, `--ink-dim`) nur für das kleine Label über einer großen Zahl (HUD, Wellen-Banner, Endbild) und für den Titel „RICOCHET GRID“. Alles andere – Knöpfe, Kartennamen, Überschriften, Ast-Namen – in normaler Schreibweise, Gewicht 500, Zeichenabstand nahe 0 (v0.13, Unslop-Audit).
- Große Zahlen (Licht, Welle, Integrität): Gewicht 300, 28–44 px. Die Zahl ist das Bild; das Label steht klein darüber.
- Fließtext höchstens zwei Zeilen je Karte, 15 px, Gewicht 400, normaler Zeichenabstand.

## Formen der Oberfläche

- **Panels:** `--void-2` mit 78 % Deckkraft und `backdrop-filter: blur(10px)`, Haarlinie 1 px in `--ion` mit 35 % Deckkraft. **Abgeschrägte Ecken** (10 px Fase über `clip-path`) statt Rundungen. Oben links eine 24 px lange helle Akzentlinie (`--ion`), sonst kein Schmuck.
- **Knöpfe:** Kontur 1 px `--ion`, Text `--ion`, Fase 6 px. Gedrückt: gefüllt `--ion`, Text `--void`. Hauptknopf („Welle starten“): gefüllt `--ion-hot`, Text `--void`, leiser Puls der Kontur (2 s).
- **Karten im Shop:** hochkant, oben ein Mini-Feld (48 px hoch), in dem die Einheit auf ihrer Bahn läuft (★★ größer und heller; Verstärkung: ihr Zeichen), darunter Name, ein Satz Wirkung, unten Preis. Keine Marken. Vorher → Nachher (Sterne, Zahl) erst nach Tipp, in der Leiste über der Werkstatt.
- **Icons:** nur Linien, 2 px Strich, runde Enden, aus 24 px-Raster. Jede Einheit hat ein **Zeichen** (Glyph), das im Feld und im Shop gleich aussieht: Läufer = spitzes Dreieck, Spurleger = Dreieck mit Doppelstrich, Schütze = Raute mit Punkt, Orbiter = Ring, Pulsar = Doppelring, Pendler = Doppelpfeil, Weber = liegende Acht, Anker = Quadrat auf der Spitze. Sterne ★★–★★★★: in der Werkstatt als Zeichen „★“ unter dem Platz, im Feld 1–3 kurze Striche unter dem Zeichen.
- **Abstände:** 8-px-Raster. Panels 16 px innen, Karten 12 px, Abstand zwischen Karten 12 px. Viel Luft: Ein Bildschirm ist höchstens zu zwei Dritteln gefüllt.

## Spielfeld

- **Grund:** `--void`. Gitter 40 px in `--grid`, jede fünfte Linie `--grid-hi`. Um den Kern ein weicher Lichthof (radial, `--ion` 10 % → 0 %), zum Rand eine leichte Vignette. Das Gitter wird einmal in ein Offscreen-Canvas gezeichnet.
- **Rahmen:** Der Bildschirmrand ist eine feine Lichtlinie (`--ion-dim`). **Wo eine Einheit abprallt, leuchtet der Rahmen dort auf** und eine kleine Welle läuft 120 px weit nach beiden Seiten den Rand entlang (200 ms). Das ist das Markenzeichen.
- **Kern:** Sechseck-Kontur in `--ion-hot`, innen ein ruhiger Puls (Atem, 3 s). Integrität als Ring aus Segmenten um den Kern. Schaden: Segment springt auf `--ember`, zerbricht in Splitter.
- **Einheiten:** Zeichen als Kontur in `--ion`, heller Kern-Strich `--ion-hot`, Größe 22–28 px. Dahinter eine **Spur**: Linie, die über 0,6 s von 60 % auf 0 % Deckkraft fällt. Spurleger: Spur bleibt als stehende Lichtwand (2 px, flackert in den letzten 20 % ihrer Dauer).
- **Gegner:** Konturen in `--ember`: Läufer = kleines Dreieck, Brocken = dickes Sechseck, Schwarm = Ring aus kleinen Punkten, verbunden zu einer weichen Schleife (ein Verband, eine Form), Teiler = zwei verbundene Rauten, Schildträger = Bogen vor einem Punkt, Löscher = Kreis mit Strich. Sie drehen sich langsam oder „atmen“; sie stehen nie starr. **Gefahr nach Nähe (v0.15):** am Rand leise (42 % Deckkraft), nahe am Kern voll; Rose (Elite, Boss) immer voll. Zähe Arten zeigen nach dem ersten Treffer ihr Rest-Leben als Bogen; ein Boss zusätzlich als rosa Linie unten. Unter der Kern-Zahl kein Gegner in voller Stärke.
- **Licht-Splitter:** kleine Rauten in `--volt`, funkeln, fliegen beim Einsammeln in einer Kurve zur Einheit und dann als Zahl zum Zähler.
- **Bahn-Vorschau (Werkstatt):** gestrichelte Linie in `--ion-dim`, die ersten 3 Abpraller, an jedem Abprall ein kleiner Punkt.

## Glühen ohne teure Filter (Pflicht)

- Kein `shadowBlur`, kein `ctx.filter` in der Bild-Schleife.
- Glühen = dieselbe Linie dreimal: breit (8 px, 8 % Deckkraft), mittel (4 px, 22 %), scharf (1,5 px, 100 %) mit `globalCompositeOperation = 'lighter'`. Für Punkte und Zeichen: vorgerenderte Sprite-Kacheln je Farbe (einmal beim Start mit `shadowBlur` erzeugt).
- Optional und nur wenn die Bildzeit es erlaubt: weiches Bloom über einen Puffer in Viertel-Auflösung, der vergrößert mit `lighter` darübergelegt wird.

## Bewegung und Rückmeldung (mit Skill `game-feel`)

- UI: nur `transform` und `opacity`. Einblenden 180 ms `cubic-bezier(.2,.8,.2,1)`, Ausblenden 120 ms. Shop-Karten kommen versetzt (40 ms). Alles ist unterbrechbar.
- Kauf: Karte fliegt in 220 ms zu ihrem Platz, der Platz blitzt weiß. Verschmelzen: zwei Zeichen ziehen ineinander, ein Ring läuft nach außen, die Stufen-Striche zählen hoch.
- Treffer: 60 ms weißer Blitz am Gegner. Tod: 6–10 Linien-Splitter fliegen in Laufrichtung der Einheit weg (300 ms).
- Kern getroffen: Rahmen blitzt `--ember`, Bild ruckt höchstens 6 px für 120 ms. Boss stirbt: 90 ms Stillstand, dann eine Gitter-Welle vom Boss aus.
- Wellen-Start: Ein Lichtring läuft vom Kern über das Gitter (500 ms), die Zahl der Welle steht 1 s groß und dünn in der Mitte.
- Grenze: nie mehr als 400 Partikel. Bei 2× Tempo halbe Partikelzahl.

## Titelbild und Icon

- Titel: das Spielfeld selbst als ruhige Schau-Partie im Hintergrund, davor „RICOCHET GRID“ in dünnen Versalien mit weitem Zeichenabstand, darunter ein einziger Knopf „Spielen“. Der Kern-Wähler ist eine Reihe von sechs Kontur-Karten.
- App-Icon (`icon-180.png`, `icon-512.png`): schwarzer Grund, Sechseck-Kern in `--ion-hot`, eine Cyan-Bahn mit einem Abprall an der Kante. Mit Playwright aus einem Canvas erzeugen, keine Bild-KI nötig.
- Bild-KI höchstens für ein Store-Bild (max. 2 Bilder), nicht für Spielgrafik.

## Prüfliste vor jedem Push mit sichtbarer Änderung

1. Screenshot 1180 × 820: Sieht das Standbild wie ein Poster aus? Gibt es eine gefüllte Fläche oder eine Rundung, die nicht hierher gehört?
2. Zähle Farben im Feld: Ion, Ember, Volt (+ Rose nur bei Elite/Boss).
3. Zähle Wörter im Bild: Welle höchstens 12, Werkstatt höchstens 60.
4. Jedes Tap-Ziel ≥ 44 px. Jede Wahl zeigt Preis und Vorher → Nachher.
