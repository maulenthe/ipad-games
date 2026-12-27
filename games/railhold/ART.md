# Railhold – Art Direction (verbindlich)

Stand 25.12.2026 (CEO). Abgeleitet aus den Skills `frontend-design` und `unslop` (Referenz „Visuals“). Mauritz will es „super schön, modern, künstlerisch“ und **gemalt**; die alte Supply Line wirkt ihm im Spiel „sehr rudimentär“.

## Leitbild: „Gleise in der Landschaft“ (seit v0.2, vorher „Linienplan“)
Die Landschaft ist ein Gemälde: Gouache, weiches Morgenlicht, große ruhige Farbflächen. Das Netz ist kein Plan darüber, sondern eine kleine Eisenbahn darin: Damm, Schotter, Schwellen, Holzbrücken, Loks mit sichtbarer Ladung. Nur die Schienen tragen die kräftige Farbe der Ware.

## Regeln
1. **Ein helles Element:** das Netz. Landschaft gedämpft (geringe Sättigung, enge Helligkeit), Linien und Waren kräftig. Die Oberfläche ist fast unsichtbar.
2. **Form und Farbe gehören zusammen:** Bolzen = Kreis, Safran `#E9A820`. Granaten = Quadrat, Zinnober `#D9482B`. Strom = Dreieck, Petrol `#1F7A8C`. Der Feind ist Tintenschwarz `#1D1B26` mit violettem Rand; keine Ware nutzt das.
3. **Grund:** Salbei `#A9B79B`, Heu `#D8CBA0`, Nebel `#E9E4D4`, Schatten `#6E7F78`. Text Tinte `#2A2B2E` auf Papier `#F6F1E4`.
4. **Gleise:** Damm-Schatten, Schotter hell `#E2D5AE`, Schwellen `#5E452D`, zwei Schienen in der Farbe der Ware. Über Wasser eine Holzbrücke auf Pfeilern. Lok von oben mit Führerhaus, Kessel und Schornstein; je Wagen vier Plätze: Kisten in Form der Ware, Säcke für Gold.
   **Gold ist immer ein Leinensack** `#F0DDB0`, nie eine runde Münze (Kreis gehört den Bolzen). Ertragsorte stehen auf einem ovalen Hof, wartende Säcke liegen davor. Kaputt = grau mit Feuer und Lok-Zeichen.
5. **Türme und Depots** sind gemalte kleine Bauwerke auf einem klaren Sockel in der Form ihrer Ware. Der Vorrat füllt den Sockel wie Wasser ein Glas.
6. **Licht erzählt die Akte:** Dorf = Morgen, Tal = Mittag, Belagerung = Abendrot. Nur eine Farb-Ebene über dem Bild, keine neuen Bilder.
7. **Schrift:** Systemschriften, `"Avenir Next"` für Text, Zahlen groß und ruhig. Keine Versalien-Labels, keine Emojis, keine Schatten-Kästen, keine Pillen-Flut.
8. **Bewegung:** Linie rastet mit kleinem Nachfedern ein, Züge gleiten, Dampf und Vögel sparsam. Nichts pulsiert ohne Grund.

## Bilder (Bild-KI, höchstens 8 je Lauf, Mauritz zahlt je Bild)
Reihenfolge: 1. Karte „Tal“ als ein großes Hintergrundbild ohne Wege, Gebäude und Text (Platz für das Netz). 2. Ein Blatt mit 3 Türmen. 3. Ein Blatt mit 3 Depots und Tor. 4. Titelbild. 5. (v0.2) `yards`: Mühle, Sägewerk, Mine. 6. (v0.2) `terrain`: Hügel, Wald, Teich. Feind und Züge zeichnet der Code. Das Talbild liegt fest auf der Welt (`PIC` in `paint.js`), damit gemalter Wald und gesperrter Boden zusammenpassen. `assets/style.txt` hält den Stil. Bis ein Bild da ist, malt der Code eine ruhige Fläche in den Farben oben; das Spiel muss auch so gut aussehen.

## Prüfliste
Sieht das Standbild wie ein gemaltes Plakat aus? Sieht es nach Eisenbahn im Tal aus, nicht nach U-Bahn-Plan? Erkenne ich in einer Sekunde, welcher Turm leer läuft und wo Gold wartet? Höchstens eine sprechende Zeile, immer oben in der Mitte?

## Seit v0.3
App-Icon: ein Ausschnitt aus dem Spiel selbst (Turm auf dem Hügel, Gleis, Zug), gezeichnet vom Renderer (`scenes.mjs` Szene `icon`). Die Bilder in „So spielst du“ entstehen genauso (`src/manual.js`). Blätter (Titel, Pause, Ende) liegen links auf Papier über dem Tal; Meldungen stehen in einer Zeile oben, Gründe für Fehlversuche in Tinte.
