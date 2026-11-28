# Nightfall Keep – Backlog

Regeln: Oberstes Item in „Jetzt“ zuerst. Jedes Item hat Akzeptanzkriterien – erst wenn alle erfüllt sind, ist es erledigt.
Eigene Ideen des Agenten nur unter „Ideen“ (der CEO priorisiert sie).

## Jetzt

### NK-001 Spielbarer Kern-Loop (Ziel: v0.1.0)
Ersetzt den Fundament-Platzhalter (Marker) durch das echte Spiel.
- [ ] Eine Karte mit Burg in der Mitte und 10 festen Bauplätzen, Gegner kommen von 2 Kartenrändern über sichtbare Wege.
- [ ] Tag-Phase: Zeit steht, Tap auf Bauplatz öffnet Panel mit **Haus** (+Gold pro Morgen), **Bogenturm** (schießt automatisch), **Palisade** (blockiert/hält auf).
- [ ] Button „Nacht beginnen“ startet die Welle; nach der letzten getöteten Einheit wird es Morgen (Einkommen, nächster Tag).
- [ ] Ein Gegnertyp (Läufer), der Gebäude auf dem Weg und dann die Burg angreift. Wellen wachsen pro Nacht (Werte in `config.js`).
- [ ] Held: Tap auf den Boden während der Nacht → Held läuft hin und kämpft automatisch gegen Gegner in Reichweite. Respawn an der Burg nach X Sekunden.
- [ ] Burg hat Lebenspunkte; fällt sie → Niederlage-Screen. Nacht 5 überlebt → Sieg-Screen. Beides mit „Neues Spiel“.
- [ ] HUD zeigt Gold, Tag/Nacht-Nummer, Burg-LP.
- [ ] Tests: Bauen kostet Gold und scheitert ohne Gold; Einkommen am Morgen; Simulationstest „ohne Bauen verliert man bis Nacht 5“ und „eine einfache sinnvolle Strategie gewinnt“.

## Als Nächstes

### NK-002 Wellenvorschau & Lesbarkeit
- [ ] Am Tag zeigen Pfeile/Icons an den Kartenrändern, woher wie viele Gegner kommen.
- [ ] Reichweitenkreis beim Antippen eines Turms; Schadenszahlen/Trefferfeedback dezent.

### NK-003 Upgrade-Stufen und Pfade
- [ ] Jedes Gebäude hat Stufe 1–3; ab Stufe 2 Wahl zwischen zwei Pfaden (z. B. Bogenturm → Langbogen *oder* Ballista; Haus → Markt *oder* Kaserne).
- [ ] Verkaufen/Abreißen mit teilweiser Rückerstattung.

### NK-004 Zweiter und dritter Gegnertyp
- [ ] Gepanzerter Brecher (langsam, viel LP, greift Mauern an) und Flieger (ignoriert Palisaden).
- [ ] Wellenkomposition pro Nacht in `config.js` definiert.

### NK-005 Meta-Progression v1 (Kronen)
- [ ] Kronen am Run-Ende (abhängig von Nächten/Sieg).
- [ ] Freischaltbaum mit 6–8 Knoten (neues Gebäude, Start-Gold, Held-Fähigkeit …), dauerhaft gespeichert über `saver.saveMeta`.

## Später

- NK-006 Heldenfähigkeit (aktive Fähigkeit mit Cooldown, z. B. Sturmangriff)
- NK-007 Zweite Karte mit anderem Layout und 3 Angriffsrichtungen
- NK-008 Mutatoren (freiwillige Schwierigkeit → mehr Kronen)
- NK-009 Sound & Juice (WebAudio-Effekte, Screen-Shake, Tag/Nacht-Übergang)
- NK-010 Boss-Nacht
- NK-011 Statistiken & Run-Zusammenfassung
- NK-012 Balancing-Pass mit Simulationsläufen

## Ideen

_(vom Agenten vorgeschlagen, noch nicht priorisiert)_

## Erledigt

- NK-000 Fundament: Engine (Loop, Touch, Kamera, Speichern/Export), HUD, Tests, Smoke-Test – v0.0.1
