# App-Store-Paket – Entwurf

`de.md` und `en.md` enthalten Name, Untertitel, Beschreibung, Stichwörter und Versionshinweis. `privacy.md` beschreibt den derzeitigen Spielcode und den freiwilligen GitHub-Feedbackweg. Die endgültige App-Hülle und Apples Datenschutzangaben müssen vor der Veröffentlichung geprüft werden.

## Motive

`screenshots/` entsteht erst beim Release und liegt nicht im Repo (CEO 07.12.: die alten Entwürfe zeigten ein altes Spiel). Je Sprache fünf Motive: Hauptmenü (`menu`), Kartenwahl (`campaign`), gebautes Netz (`build`), Forschung (`research`) und Sieg (`won`). Jeder Dateiname enthält Sprache und logische Fenstergröße. Die PNGs haben bei Faktor 2 die Pixelgrößen 2388 × 1668 bzw. 2732 × 2048.

Die Motive entstehen mit der SLC-007-Bildschirmprüfung aus vorbereiteten Spielständen. Vor dem Release: Skript an das aktuelle Menü anpassen (der Feedback-Knopf ist seit v0.240.0 raus) und die Motive nach `ART.md` neu wählen.

Erzeugen mit vorhandenem Playwright und Chromium:

```sh
SL_STORE_CAPTURE=1 node games/supply-line/tests/screen-check.mjs games/supply-line/store/screenshots
```

`findings.json` listet Befunde. Das Skript gibt bei Befunden Exit-Code 1 zurück. Es ändert keine Spielstände auf dem Gerät.
