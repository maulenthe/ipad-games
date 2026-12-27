# Sonnenhof 0.3.0

Starte über `npm run serve` im Studio und öffne `/games/sonnenhof/`. Der Hof ist ein freies Spiel. Alle 18 Meilensteine sind von Anfang an aktiv und geben einmalig Geld. Es gibt kein Zeitlimit für den Hof. Die Spielzeit steht im Hauptmenü, in Bestätigungsfenstern, bei Pause und im Hintergrund still.

## Erste Runde

1. Starte am Kirchacker die Arbeitsfolge mit dem Favorit. Alternativ findest du unter der Prognose die Einzelschritte. Pflug und Sämaschine gehören zum Startpaket. Der Drescher ist anfangs gemietet.
2. Unter Hofbuch → Finanzen stehen die Feldkosten und der Erlös. Der Saldo enthält keine Prämien, Fixkosten oder Bestandsbewertung. Der Marktpreis kann sich zwischen Planung und Ernte ändern.
3. Probiere Raps nach Weizen. Wiederholung kostet 1 t/ha, ein Wechsel bringt 2 t/ha und eine besonders passende Vorfrucht 3 t/ha. Die Bodenpunkte ändern sich pro Parzelle. Bei mindestens 85 Punkten gibt es eine weitere Tonne, unter 50 fehlt eine.
4. Kaufe den Mühlrain oder starte im Menü mit dem Szenario „Flurbereinigung“. Verbinde brachliegende Nachbarn zu einem Rechteck. Die Grenze kann später kostenlos zurückkehren. Die Bodenhistorie bleibt erhalten.
5. Baue ein Silo und aktiviere auf dem Feld „Ernte lagern“. Ohne freie Kapazität verkauft der Hof den Überschuss. Die Mühle verarbeitet 2 t Weizen zu 2 t Mehl, die Bäckerei macht daraus Brot. Die vereinfachten Mengen sind Spielwerte. Fertigwaren haben ein eigenes Lager.
6. Unter Handel kannst du frei verkaufen oder einen Festpreis sichern. Für die Wechselprämie muss nach Vertragsabschluss eine passende Ernte mit Fruchtwechsel stattfinden. Reserviere die Ware selbst und liefere bis Ende der angezeigten Woche.

## Fuhrpark und Zeit

Der Plan reserviert den Traktor bis zum letzten Schritt, auch während des Wachstums. Noch nicht begonnene Schritte lassen sich stornieren. Geld und verwendetes Dieselguthaben fließen dafür zurück. Wer die Maschine während des Wachstums auf ein anderes Feld schicken möchte, kann einzeln säen und später ernten. Ab 100 % Verschleiß braucht der Traktor vor dem nächsten Auftrag eine Wartung.

Alle Gerätebreiten sind Pakete für mehrere Arbeitsschritte. Die tatsächliche Breite hängt vom gekauften Paket und der Leistung ab. Der eigene Mähdrescher spart Miete und kann jeweils nur ein Feld bedienen. Die Modellzeichnungen sind stilisiert. Technische Werte und Preise dienen der Spielbalance.

Eine Spielwoche dauert 75 aktive Sekunden bei Normaltempo. Dann ändern sich Preise und es werden Gehälter, Leasing und Zinsen abgebucht. Jahreszeiten sind Orientierung. Es gibt keine Wetterverluste oder Offline-Zeit. Bei Kassenknappheit helfen Nachbarschaftsaufträge und unter 500 € die Aushilfe im Hofbuch.

## Speicher und Tests

Der Browser hält den Hof unter `sonnenhof-v3` und einen Vorgängerstand unter `sonnenhof-v3.backup`. Die Übernahme liest auf derselben Website zuerst `sonnenhof-v2`, dann `land-v1`. Bereits bezahlte Arbeit läuft weiter. Frühere Zählerprämien werden durch freie Meilensteine ersetzt. Der erste Erntebonus wird nicht erneut ausgezahlt. Alte Stände bleiben unverändert.

Prüfen mit `node --test "games/sonnenhof/tests/*.test.js"`, `npm run guard` und `npm run smoke -- sonnenhof`.
