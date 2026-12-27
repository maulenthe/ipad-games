# Ricochet Grid – Art Direction (verbindlich)

Stand 27.12.2026 (v0.18: Gegenprobe 1; v0.17: testreif; v0.16: Farbe und Form je Typ). Wunsch von Mauritz: schlicht, anspruchsvoll, „durchdesigned“, Neon-Linien auf dunklem Gitter wie in einem Lichtrenner-Film. Wir zitieren kein fremdes Werk: keine Namen, keine Figuren, keine Logos. Diese Datei ist das Design-System. Wer UI baut, lädt zusätzlich die Skills `frontend-design` und `game-feel`; bei Widerspruch gilt diese Datei.

## Leitbild: „Licht auf Glas“

Der Bildschirm ist eine schwarze Glasplatte. Alles, was lebt, ist eine Linie aus Licht. Es gibt keine gefüllten Flächen, keine Verläufe als Schmuck, keine runden „App“-Ecken. Farbe bedeutet immer etwas. Ein Standbild soll aussehen wie ein Poster.

Drei Prüfsätze für jedes Element:
1. **Linie statt Fläche.** Lässt es sich als Kontur zeichnen? Dann als Kontur.
2. **Eine Farbe, eine Bedeutung.** Orange = Gefahr. Gold = Licht (Währung). Weiß-Cyan = du (Kern, Auswahl, UI). Kalte Neonfarben = deine Einheiten, je Typ eine.
3. **Weniger.** Was der Spieler in dieser Sekunde nicht braucht, ist unsichtbar.

## Farben (Tokens in `src/theme.js` und als CSS-Variablen in `style.css`)

| Token | Wert | Einsatz |
|---|---|---|
| `--void` | `#04060b` | Grund |
| `--void-2` | `#0a101a` | Flächen von Panels (mit 78 % Deckkraft) |
| `--grid` | `#0f1d2e` | feine Gitterlinien (1 px) |
| `--grid-hi` | `#1a3552` | jede fünfte Gitterlinie |
| `--ion` | `#5cf2ff` | Kern, Lebensring, aktive UI |
| `--u-<typ>` | siehe unten | Einheiten: Zeichen, Spur, Name und Linie der Karte |
| `--ion-hot` | `#eaffff` | Kern der Linie, Kern, Auswahl |
| `--ion-dim` | `#1f6f80` | Bahn-Vorschau, inaktive UI-Linien |
| `--ember` | `#ff7a1a` | Gegner, Schaden am Kern, Warnung |
| `--ember-hot` | `#ffd9a8` | Kern der Gegner-Linie, Treffer-Blitz |
| `--rose` | `#ff2e7e` | Elite, Boss, „legendär“ – sehr sparsam |
| `--volt` | `#ffd75e` | Licht (Währung), Zinsen, Gewinn |
| `--ink` | `#cfe9f2` | Text |
| `--ink-dim` | `#7d98a7` | Nebentext, Einheiten von Zahlen |

- **Einheiten-Farben** (`THEME.unit` = `--u-…`): Läufer `#35e2ff`, Orbiter `#4dff88`, Schütze `#5b8cff`, Pendler `#9dff2e`, Spurleger `#a865ff`, Pulsar `#f58bff`, Weber `#f1f6ff`, Anker `#16cfa6`. Nie Orange, Rot, Rosa oder Gold: Ein Test misst den Abstand.
- Rose nur für Elite und Boss.
- Karten im Shop: Name und Linie unter der Vorschau in der Farbe der Einheit, gewählt = `--ion-hot`. Gegenstände in `--ink` mit Cyan-Zeichen. In der Werte-Liste: besser = `--ion`, schlechter = `--ember`.
- Kontrast: Jede Textfarbe steht mindestens 4,5:1 auf Glas und auf einer gewählten Karte (Test). Preise in `--volt` mit dem Licht-Zeichen (kleine Raute) davor, zu teuer = `--ink-dim`; der Kauf-Knopf nennt, wie viel fehlt. Alte Werte treten über die Farbe zurück, nie über Deckkraft.

## Schrift

- Keine fremden Fonts. Stapel für Titel und Labels: `"Avenir Next", "Futura", "Helvetica Neue", system-ui, sans-serif`. Zahlen: `"DIN Alternate", "Avenir Next", system-ui, sans-serif` mit `font-variant-numeric: tabular-nums`.
- **Nichts unter 13 px.** Fließtext 15 px, Zahlen im HUD ab 17 px (Test und Smoke-Test prüfen jede Größe).
- Versalien (`letter-spacing: .14em`, 13 px, `--ink-dim`) nur für das kleine Label über einer großen Zahl (HUD, Wellen-Banner, Endbild) und für den Titel „RICOCHET GRID“. Alles andere – Knöpfe, Kartennamen, Überschriften, Ast-Namen – in normaler Schreibweise, Gewicht 500, Zeichenabstand nahe 0 (v0.13, Unslop-Audit).
- Große Zahlen (Licht, Welle, Integrität): Gewicht 300, 28–44 px. Die Zahl ist das Bild; das Label steht klein darüber.
- Fließtext höchstens zwei Zeilen je Karte, 15 px, Gewicht 400, normaler Zeichenabstand.

## Formen der Oberfläche

- **Panels:** `--void-2` mit 78 % Deckkraft und `backdrop-filter: blur(10px)`, Haarlinie 1 px in `--ion` mit 35 % Deckkraft. **Abgeschrägte Ecken** (10 px Fase über `clip-path`) statt Rundungen. Oben links eine 24 px lange helle Akzentlinie (`--ion`), sonst kein Schmuck.
- **Knöpfe:** Kontur 1 px `--ion`, Text `--ion`, Fase 6 px. Gedrückt: gefüllt `--ion`, Text `--void`. Hauptknopf („Welle starten“): gefüllt `--ion-hot`, Text `--void`, leiser Puls der Kontur (2 s).
- **Karten im Shop:** hochkant, oben ein Mini-Feld, in dem die Einheit am Kern gegen Gegner arbeitet (Gegenstand: großes Zeichen), darunter Name mit Sternen, ein Satz, eine Zahl, Preis. Gewählt: Der Preis wird zum Kauf-Knopf. Keine Marken.
- **Icons:** nur Linien, 2 px Strich, runde Enden, aus 24 px-Raster. Jede Einheit hat ein **Zeichen** (Glyph), das im Feld und im Shop gleich aussieht: Läufer = Pfeilspitze mit Kerbe, Orbiter = Sägeblatt, Schütze = Geschütz mit Rohr, Pendler = Doppelpfeil, Spurleger = breiter Winkel, Pulsar = Doppelring, Weber = liegende Acht, Anker = Raute mit Kreuz. Der Körper ist dunkel mit einem Hauch der Farbe, damit die Silhouette vor Spuren steht. Sterne: 1–3 kurze Striche unter dem Zeichen.
- **Abstände:** 8-px-Raster. Panels 16 px innen, Karten 12 px, Abstand zwischen Karten 12 px. Viel Luft: Ein Bildschirm ist höchstens zu zwei Dritteln gefüllt.

## Spielfeld

- **Grund:** `--void`. Gitter 40 px in `--grid`, jede fünfte Linie `--grid-hi`. Der weiche Lichthof wandert mit dem Kern, zum Rand eine leichte Vignette. Das Gitter wird einmal in ein Offscreen-Canvas gezeichnet.
- **Rahmen:** Der Bildschirmrand ist eine feine Lichtlinie (`--ion-dim`). **Wo eine Einheit abprallt, leuchtet der Rahmen dort auf** und eine kleine Welle läuft 120 px weit nach beiden Seiten den Rand entlang (200 ms). Das ist das Markenzeichen.
- **Kern (du):** gefülltes Sechseck in `--ion-hot`, neigt sich in die Laufrichtung, kurzer weißer Schweif, kleiner Winkel zeigt die Richtung. Leben als Ring (unter 30 % `--ember`). Gestrichelter Goldkreis = Sammelradius. Treffer: Aufblitzen in `--ember`, Stoßring, danach Blinken, solange er unverwundbar ist. Licht nimmt er mit kurzem Gold-Blitz auf.
- **Einheiten:** Zeichen in ihrer Farbe, liegen immer oben und addieren sich nicht auf. Spur je Typ: Läufer langes Band, Orbiter kurzer Bogen, Pendler zwei Schienen, Spurleger stehende Wand, Pulsar Punkte, Weber Faden zum Kern, Schütze Schüsse, Anker Kreis.
- **Gegner:** Konturen in `--ember` mit dunklem Körper: Jäger = Dreieck, Schwarm = kleine Ringe, Brocken = dickes Sechseck, Teiler = zwei Rauten, Stürmer = Pfeil mit Balken, Werfer = offener Ring mit Kugel. **Ankündigung:** Kreuz mit Ring, der sich schließt. Stürmer und Rammbock zeigen ihre Bahn als Band, das sich füllt. Werfer und Elite schwellen vor dem Wurf an. Kugeln: weiß-heiße Punkte mit kurzem Schweif (kein Ring: Ringe sind der Schwarm). Ferne Gegner sind etwas leiser (78 %). Zähe Gegner und Bosse tragen ihr Leben als Bogen um sich (Boss: dick, rosa); kein Balken liegt auf dem Feld. **Treffer am Kern:** die Zahl in `--ember-hot` mit dunklem Rand am Kern („−9“), daneben klein das Zeichen des Verursachers, 1,1 Sekunden; der Stoßring ist `--ember`.
- **Licht:** kleine Rauten in `--volt`, liegen ruhig. In den letzten 2,5 Sekunden schrumpfen und verblassen sie (kein Blinken). Licht ab 3 Wert ist größer und trägt seine Zahl. Am Wellenende fliegt der Rest zum Kern. Einmal bekommt blasses Licht einen Ring und einen Satz.
- **Stick:** dünner Ring und Punkt unter dem Finger, nur solange er liegt. Liegt der Finger auf dem Kern, zeigt ein heller Ring, wo er ist.
- **Einführung:** Ein gezeichneter Finger (Kontur, helles Cyan) zeigt am Ding selbst, was gemeint ist: im Feld auf dem Canvas (Ziehen neben dem Kern, Pfeil am Kern), im Shop als Tipp auf Karte, Kauf-Knopf und „Welle starten“. Ringe markieren Kern, Licht, Kreuze; Uhr und Leben bekommen einen Rahmen. Ein Satz, auf den die Welle wartet, steht groß auf einer Platte unter der Kopfleiste (im ersten Shop an Stelle der Überschrift). In der laufenden Welle steht jeder Satz in der Kopfleiste zwischen Uhr und Licht, mit einem feinen Strich davor: Er verdeckt nichts. Liegt ein Blatt über dem Spiel (Menü, Anleitung), ist er unsichtbar. Die Platte trägt höchstens einen hellen Knopf („Weiter“, „Los“).
- **Lesbarkeit im Gedränge:** Spuren der eigenen Einheiten sind kurz und leise (Läufer 24 Ticks, 60 % Deckkraft), brennende Spuren eine dünne Linie mit wenig Glühen. Kein Ring um den Kern außer Lebensring, Sammelkreis, Schutz-Bogen und dem kurzen Stoßring eines Treffers.
- **Kopfleiste:** Leben, Uhr und Licht stehen auf dunklem Glas (50 %) und bleiben immer voll sichtbar. Die Kopfleiste ist glattes dunkles Glas ohne Gitter; der Rahmen des Feldes beginnt an ihrem unteren Rand. Alles, was zum Feld gehört (auch Spuren, Bahnen, Glühen, eigene Einheiten), wird nur darunter gezeichnet. Am iPhone stehen Leben, Uhr und Licht in einer flachen Zeile (Leben und Uhr links, Licht rechts), dazwischen der Satz des Spiels.
- **Sterne und Leistung am Platz:** Sterne sind gezeichnete Formen. Über dem Zeichen steht der Schaden der letzten Welle, am unteren Rand ein Balken in der Farbe der Einheit.

## Glühen ohne teure Filter (Pflicht)

- Kein `shadowBlur`, kein `ctx.filter` in der Bild-Schleife.
- Glühen = dieselbe Linie dreimal: breit (8 px, 8 % Deckkraft), mittel (4 px, 22 %), scharf (1,5 px, 100 %) mit `globalCompositeOperation = 'lighter'`. Für Punkte und Zeichen: vorgerenderte Sprite-Kacheln je Farbe (einmal beim Start mit `shadowBlur` erzeugt).
- Optional und nur wenn die Bildzeit es erlaubt: weiches Bloom über einen Puffer in Viertel-Auflösung, der vergrößert mit `lighter` darübergelegt wird.

## Bewegung und Rückmeldung (mit Skill `game-feel`)

- UI: nur `transform` und `opacity`. Einblenden 180 ms `cubic-bezier(.2,.8,.2,1)`, Ausblenden 120 ms. Shop-Karten kommen versetzt (40 ms). Alles ist unterbrechbar.
- Kauf: Karte fliegt in 220 ms zu ihrem Platz, der Platz blitzt weiß. 
- Treffer: 60 ms weißer Blitz am Gegner. Tod: 6–10 Linien-Splitter fliegen in Laufrichtung der Einheit weg (300 ms).
- Kern getroffen: Rahmen blitzt `--ember`, Bild ruckt höchstens 6 px für 120 ms. Boss stirbt: 90 ms Stillstand, dann eine Gitter-Welle vom Boss aus.
- Wellen-Start: Ein Lichtring läuft vom Kern über das Gitter (500 ms), die Zahl der Welle steht 1 s groß und dünn in der Mitte.
- Kein Stillstand und kein Ruck durch eigene Treffer, während der Spieler läuft (nur wenn ein Boss fällt).
- **Kein schnelles Blitzen:** Nichts blinkt öfter als 3-mal je Sekunde (Test). Der geschützte Kern ist blass mit ablaufendem Ring statt zu blinken; verlöschende Spuren werden blasser statt zu flackern.
- **„Bewegung reduzieren“:** kein Ruck, nichts pulsiert, Karten und Platten erscheinen ohne Bewegung, die Bilder der Anleitung stehen still.
- Grenze: nie mehr als 400 Partikel.

## Titelbild und Icon

- Titel: das Spielfeld selbst als ruhige Schau-Partie im Hintergrund, davor „RICOCHET GRID“ in dünnen Versalien mit weitem Zeichenabstand, darunter ein einziger Knopf „Spielen“. Der Kern-Wähler ist eine Reihe von sechs Kontur-Karten.
- App-Icon (`icon-1024.png`, `icon-512.png`, `icon-180.png`, ohne Transparenz): schwarzer Grund, Sechseck-Kern im Lebensring, eine Cyan-Bahn mit einem Abprall an der Kante. Gezeichnet von `drawAppIcon` in `render.js`, erzeugt mit `node scripts/shots.mjs ricochet-grid icon`.
- Bild-KI höchstens für ein Store-Bild (max. 2 Bilder), nicht für Spielgrafik.

## Prüfliste vor jedem Push mit sichtbarer Änderung

1. Screenshot 1180 × 820: Sieht das Standbild wie ein Poster aus? Gibt es eine gefüllte Fläche oder eine Rundung, die nicht hierher gehört?
2. Decke die Namen ab: Erkennst du jede Einheit an Farbe und Form? Ist alles Orange ein Gegner?
3. Zähle Wörter im Bild: Welle höchstens 12, Shop höchstens 40.
4. Jedes Tap-Ziel ≥ 44 px, 8 px Abstand. Jede Wahl zeigt Preis und Vorher → Nachher.
5. Sichere Ränder: Die Oberfläche hält die `safe-area-inset`-Ränder frei, das Feld füllt das Glas.
