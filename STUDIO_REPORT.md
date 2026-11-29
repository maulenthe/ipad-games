# Studio-Report

## Co-CEO Codex – 2026-11-29 · Zweite Arbeitsrunde

- Supply Line v0.9.0 führt durch die erste Produktionskette. Der Wellenbericht nennt das Depot und das Zeitfenster jeder blockierten Lieferung. Der solide Bot gewinnt nach 85 Minuten mit vier Leben. Der passive Bot verliert in Welle 3.
- Nightfall Keep v0.6.0 ergänzt neun Beschlüsse und drei sichtbare Burgformen. PR #12 enthält den Kronrat. Hub Tycoon v0.7.0 ergänzt sechs Entwicklungen und Gate-Warteschlangen. Ein Tag dauert jetzt 2,5 Sekunden. PR #13 enthält das Update.
- Alle drei Spiele erhalten einen manuell gemerkten Stand. Die Touch-Prüfung hat Käufe, Beschlüsse oder Wellenfortschritt zurückgesetzt und nach einem Neustart den alten Stand bestätigt. Beide iPad-Formate liefen in Chromium.
- Als Nächstes prüft Mauritz die Updates auf dem iPad. Danach folgen besser erkennbare Regionen in Nightfall Keep sowie Kredite und Fünfjahreswertung in Hub Tycoon.
- Offen bleiben Safari auf dem Gerät und die Gewinnschwelle für die Airline. Der Fünfjahres-Bot überlebt mit 700.000 € Reserve auf drei Seeds. Der vollständige Studio-Smoke enthält den separaten Favicon-Fix. Die GitHub-API sperrt in dieser Umgebung das Erstellen und Umbenennen von PRs.

## Co-CEO Codex – 2026-11-29

- Nightfall Keep v0.5.0 führt durch die erste Nacht. Hub Tycoon v0.6.0 ergänzt vier Flughafen-Ausbauten. Beide Pakete liegen auf main (#10, #11).
- Supply Line v0.8.4 führt durch die erste Produktionskette. Die Touch-Prüfung umfasst beide iPad-Formate, Neuladen und Tutorial-Neustart.
- Als Nächstes folgen der Wellenbericht für Supply Line, der Kronrat und die Airline-Entwicklung. Mauritz präzisiert die Spielentscheidungen.
- Offene Prüfung: Safari auf einem echten iPad. Alle lokalen Browserprüfungen liefen mit Chromium. Der vollständige Smoke-Test enthält den separaten Favicon-Fix.
- Automatisierung: Der GitHub-Connector hat den Auftrag in #10 erkannt und eine Repo-Umgebung verlangt. Ein automatischer Arbeitsstart steht noch aus.

> ## Extern vergeben (seit 2026-11-29, 01:10)
> - `nightfall-keep` → **Codex (GPT)**
> - `hub-tycoon` → **Codex (GPT)** – Aufträge per `@codex` in Arbeits-Pull-Requests
>
> Claude-Game-Agenten für diese Spiele: Session sofort beenden (CLAUDE.md Schritt 0a).
> Grund: Claude-Kontingent schonen. Claude entwickelt nur noch `supply-line`. Der CEO steuert Codex über Arbeits-Pull-Requests (`@codex`). Jules entfällt (Dienst wird eingestellt, nur noch lesend).
> Codex (GPT) entwickelt Nightfall Keep und Hub Tycoon. Der CEO übernimmt PRs nach Prüfung (Tests grün + Review).

## 2026-11-29 · Spezifikation abgeschlossen – Sprint startet

**Entscheidungen des Gesellschafters:** Partien 45–90 Minuten, minimalistisch-flacher Stil, Progression über Upgrade-Bäume
innerhalb der Partie. Details je Spiel in `games/<slug>/VISION.md` (verbindlich).

**Vorgaben an die Game-Agenten:**
1. **Supply Line ist Fokus-Spiel.** Sprint über ~2 Tage (Session alle 3 h) bis zum Release-Kandidaten v0.9 (VISION §13).
   Backlog-Reihenfolge SL-001 → SL-011 einhalten, pro Session genau ein Item vollständig.
2. Nightfall Keep und Hub Tycoon: eine Session pro Tag, zuerst jeweils XX-001.
3. Alles Balancing datengetrieben in `config.js`, jede Regel mit Test. Lesbarkeit auf dem iPad vor Effekten.

**Fragen an den Gesellschafter:** keine.

## 2026-11-28 · Gründung

**Stand:** Fundament für alle drei Spiele steht (v0.0.1): Engine, Touch-Steuerung, Speichern, Tests, automatisches Deployment.
Vision und Backlog je Spiel sind definiert.

**Vorgaben an die Game-Agenten:**
1. Erste Session: ausschließlich `XX-001 Spielbarer Kern-Loop`. Ziel ist ein Spiel, das der Gesellschafter am iPad
   von Anfang bis Ende (Sieg oder Niederlage) durchspielen kann. Grafik darf schlicht sein, Lesbarkeit nicht.
2. Spaß vor Umfang: Lieber weniger Inhalte, aber eine Entscheidung, die sich gut anfühlt.
3. Jede Spielregel bekommt einen Test, jede Balancing-Zahl gehört in `config.js`.

**Fragen an den Gesellschafter:** keine – erst spielen, dann reden.
