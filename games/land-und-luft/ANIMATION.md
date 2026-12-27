# Bewegte Spielwelten

Stand der Recherche und Umsetzung

Die Hofkarte und der Flughafen bestehen aus einer gemalten Kulisse und einzeln bewegten Objekten. Auf dem Hof fahren die Maschinen über die Felder, während sich Menschen, ein Hund, ein Vogel und Schornsteinrauch bewegen. Die Bodenspuren gehören zum Arbeitsfortschritt. Am Flughafen fahren ein Vorfeldfahrzeug und Figuren über das Gelände. Ein Regionalflugzeug rollt beim laufenden Flugtag auf die Bahn und hebt ab. Ausgebaute Gebäude erscheinen auf dem Gelände. Animationen halten bei Pause an und berücksichtigen die Einstellung für reduzierte Bewegung.

Die Landschaft selbst bleibt ein statisches Bild. Die automatisch erzeugten Fahrzeugbilder sind flache Einzelbilder. Räder des gezeichneten Ersatztraktors drehen sich, während die bemalte Pflugmaschine als Ganzes bewegt wird. Die Fluganimation zeigt den laufenden Flugtag und ist keine einzelne Flugzeugsimulation.

## Werkzeuge für die nächste Ausbaustufe

| Werkzeug | Eignung | Abwägung |
| --- | --- | --- |
| [PixiJS](https://pixijs.com/) | 2D-Spielwelt mit vielen unabhängig bewegten Objekten, Kamerafahrt und Zoomen | MIT. Gute Option, sobald viele einzeln steuerbare Figuren oder eine große, zoombare Karte gebraucht werden. Migration und iPad-Messung nötig. |
| [Phaser](https://phaser.io/) | HTML5-Spielrahmen mit Szenen, Eingaben und 2D-Darstellung | MIT. Umfangreicher als ein reiner Renderer. Lohnt sich, wenn mehrere der mitgelieferten Systeme tatsächlich gebraucht werden. |
| [Rive](https://rive.app/) | Gestaltete, interaktive Figuren und Zustandsanimationen | Die untersuchte Canvas-Laufzeit ist MIT. Die Produktionsbedingungen für Autorentool und Dateien sind separat zu prüfen. Nützlich für sauber animierte Figuren und Maschinen mit getrennten Teilen. |
| [Lottie](https://github.com/airbnb/lottie-web) | Kleine, aus Designwerkzeugen exportierte Animationen für Hinweise und Oberfläche | MIT. Für die Spielfläche mit vielen Figuren und Interaktionen weniger naheliegend als eine Spiele- oder Grafikbibliothek. |
| Figma-Plugin | Gemeinsames Erarbeiten von Oberflächen und Designsystemen mit zugänglichen Figma-Dateien | Im Plugin-Verzeichnis verfügbar, nicht installiert. Hilft bei Abstimmung und Übergabe, animiert den laufenden Spielzustand nicht automatisch. |
| Playwright | Automatisierte Touch-Abläufe, Bildschirmgrößen und Screenshots | Im Workspace vorhanden. Ergänzend auf echten iPads mit Safari testen. |

Die Angaben zu den vier Laufzeitpaketen stammen aus ihren npm-Paketmetadaten, abgerufen bei dieser Änderung. Dort standen PixiJS 8.24.0, Phaser 4.3.0, Rive Canvas 2.61.0 und Lottie 5.13.0 jeweils mit MIT als Paketlizenz. Die Bedingungen anderer Teile eines Produkts sind damit nicht geprüft.

Das Repo arbeitet derzeit ohne zusätzliche Abhängigkeiten und ohne Build-Schritt. Diese Änderung benötigt keine neue Laufzeitbibliothek. Vor einer späteren Umstellung zuerst einen kleinen Prototyp mit zoombarer Karte und einer mehrteilig animierten Maschine auf einem echten iPad messen. Zu prüfen sind Bildrate, Arbeitsspeicher, Ladezeit, Barrierefreiheit, Offline-Verhalten und die Bedingungen für die Veröffentlichung.
