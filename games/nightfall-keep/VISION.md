# Nightfall Keep – Spezifikation

> **Ein Rat, auf den Verlass ist (v0.159.0, 27.12., nach Gegenprobe 3) – gilt vor allem darunter.**
>
> - **Eine Schwelle:** Eine Seite hält ab 90 % Schutz. Balken, Startknopf und „Rat“ urteilen gleich: Solange eine Seite nicht hält und ihr Schritt bezahlbar ist, rät das Spiel zu diesem Schritt.
> - **Karte des Morgens:** eine Zeile mit jeder angegriffenen Seite und ihrem Schutz, eine Reihe mit dem nächsten Schritt, Haus und Burg, zwei Zeilen zum Endgegner. Höchstens 195 px hoch (vorher bis 260). Sie zählt keine Gegner auf.
> - **Vorschläge:** Türme hinter der Mauer mit dem meisten Schussfeld, Häuser abseits der Straßen. Wo Gegner vorbeikommen, warnt das Spiel und schlägt nichts vor.
> - **Jeder Kauf, der schützen kann, zeigt vorher seine Wirkung auf den Schutz** – oder dass er nichts ändert.
> - **Nacht:** Ein Tipp auf die Mauer oder ihr Schild schickt den Trupp, ein Tipp auf einen Gegner zeigt ihn, ein Tipp auf die Burg ruft die Trupps.

> **Jede Zahl stimmt, jede Regel vorher (v0.158.0, 27.12., nach Gegenprobe 2) – darunter, wo v0.159 nichts anderes sagt.**
>
> - **Karte des Morgens:** links der nächste Schritt für die schwächste Seite mit Preis und Wirkung („Schutz 61 % → 78 %“), rechts Haus oder Markt und die nächste Stufe, je mit Preis. Kein Satz über das Gold. Ein „Rat“-Zeichen steht am Schritt, den das Spiel als Nächstes täte.
> - **Endgegner:** Er kommt über die Straße der ersten Nacht. Seine Rüstung steht ab Nacht 3 in der Karte, seine Seite mit Schutz und nächstem Schritt ab vier Morgen vorher.
> - **Eine Zahl = was passiert:** Reichweite und Gold eines Hauses im Fenster sind die Werte, mit denen das Spiel rechnet.
> - **Feld:** Beim Bauen liegen keine Schilder auf dem Feld. Angriffsschilder stehen nie unter Fenstern oder Knöpfen. Die Nacht meldet jeden Verlust.

> **Nichts mehr raten (v0.157.0, 27.12., nach Gegenprobe 1) – gilt vor allem darunter.**
>
> - **Der Weg zum Sieg ist von Anfang an lesbar:** Die Einführung nennt Nacht zwölf und die Festung. Fünf Punkte unter dem Leben der Burg zeigen die Stufe. Ab vier Morgen vor dem Endgegner sagt die Karte jeden Tag in Zahlen, was seine Rüstung schluckt und was fehlt.
> - **Die Karte des Morgens rät, was hilft:** „Sichern“ nennt den nächsten Schritt mit dem meisten Schutz je Gold (Mauer, Mauer schließen, Turm ausbauen, neuer Turm, Kaserne). „Ausbauen“ bietet erst Häuser, dann die nächste Stufe. Der Satz passt zum Gold: beides, eines, keines.
> - **Mauern in einer Sprache:** rot und „Offen: … gehen herum“ nur, solange die Seite nicht gesichert ist. Helle Kästchen zeigen, wo eine Mauer dicht anschließt. Ein Hügel hält niemanden auf.
> - **Trupps:** „Frei“ heißt ohne Posten. Ein Tipp auf die Burg schickt die freien Trupps davor.

> **Testreif (v0.156.0, 26.12.) – gilt vor allem darunter, wo es um Wörter und Bedienung geht.**
>
> - **Wörter:** Das Gebäude in der Mitte heißt in jedem Spieltext „Burg“ (Stufen: Holzturm, Palisadenburg, Steinturm, Steinburg, Festung). „Leben“ statt „LP“, „Ausbau“ statt „Upgrade“, „Einführung“ statt „Tutorial“. Eine Seite heißt nach ihrer Himmelsrichtung; Straßen haben keine Namen mehr.
> - **Erster Start:** Titel mit einem Knopf „Spielen“. Er startet die Einführung auf Kronland (`src/guide.js`): ein Satz je Schritt, Finger am echten Objekt, nach 8 Sekunden größer, nach 16 hilft das Spiel, nicht verlierbar, überspringbar. Die Partie danach läuft auf „Leicht“.
> - **Menü (Pause):** Weiter, Neu starten, Karte wählen (mit Schwierigkeit), Einführung, So spielst du, Version. Export, Import, Tipps-Schalter und FPS-Anzeige gibt es nicht mehr.
> - **„So spielst du“:** 5 Karten und ein Nachschlagen (Zeichen, Gebäude, Burg, Gegner), Zahlen aus `config.js`.
> - **Kronrat:** Der letzte Beschluss jeder Reihe kostet 5 statt 8 Punkte (eine ganze Reihe = 11 = die Punkte einer Kampagne vor der letzten Nacht).
> - **Bild:** Stufen eines Gebäudes zeigen Sterne am Fuß; Langbogen und Ballista sind auf dem Turm zu sehen; Tore von der Seite stehen am Tag offen.

> **Richtung 4.0 „Vom Holzturm zur Festung“ gilt ab 2026-12-26 (v0.154.0, Antworten von Mauritz vom 25.12.).** Sie schlägt 3.0, 2.0 und alle Abschnitte darunter, wo sie sich widersprechen.
>
> 1. **Der Tag stellt eine Frage:** Sichern oder ausbauen? Die Angriffsseite ist am Morgen bekannt (rot auf der Karte, mit Gegnern und Zahl). Das Gold reicht selten für beides. Ein Balken zeigt den Schutz der Seite.
> 2. **Bergfried in fünf Stufen:** Holzturm → Palisadenburg (Kaserne) → Steinturm (Steinmauer) → Burg (Magierturm) → Festung (Meisterstufe). Jede Stufe öffnet genau eine Sache, bringt Gold, LP, Reichweite, Baugebiet und Siedler. Der Steinmetz baut den Bergfried nicht mehr aus.
> 3. **Fünf Bau-Knöpfe:** Haus, Bogenturm, Mauer, Kaserne, Magierturm. Höfe, Holzfäller, Steinmetz und Mine bauen die Siedler selbst. Feuerfalle und Wachtor gibt es nicht mehr.
> 4. **Trupps schicken:** Eine Kaserne = ein Trupp, höchstens fünf. Nachts ein Tipp auf eine Mauer schickt den nächsten freien Trupp. Bedrohte Mauern pulsieren.
> 5. **Zwölf Nächte je Karte, etwa 40 Minuten:** Nacht 1–6 eine Seite, danach zwei. Nacht 3, 6 und 9 besondere Angriffe, Nacht 12 ein Endgegner mit Rüstung (nur Stufe 3 trifft ihn richtig).
> 6. **Klarheit:** Oben nur Gold, Nacht, Burg. Je Fenster höchstens drei Zahlen, der Rest auf Tipp. Das Mauer-Ziehen bleibt, wie es ist.
> 7. **Balance-Ziel:** Der gute Spieler gewinnt knapp. Wer die Angriffsseite ignoriert, fällt um Nacht 5. Wer nur verteidigt, fällt gegen den Endgegner.
> 8. **Entfallen:** Vorhut, Plünderung, Sammelpunkte, zweiter Akt „Belagerung“, Bauten Nacht für Nacht im Kronland, Umrüsten.
> 9. **Eine Burg aus einem Guss (v0.155):** Der Hof ist vom ersten Tag an so groß wie die Festung. Gezogene Mauern fallen in ein Ganzes (Ecken, Ufer, keine Kreuzung). Mauern, Tore und Türme bestehen immer aus dem Material der Bergfried-Stufe; einen eigenen Mauer-Ausbau gibt es nicht.

> **Stand v0.41.0:** Alle Karten (Kronland, Graupass, Steinkrone, Endlos) laufen auf dem 3.0-Modell. Regionen, Eroberung und Bauplätze sind entfernt; Abschnitte unten, die sie nennen, sind überholt.
> **Richtung 3.0 gilt ab 2026-12-07** (Gesellschafter). Sie schlägt 2.0 und alle älteren Abschnitte, wo sie sich widersprechen (Sechseck-Regionen, feste Bauplätze). Tag-Nacht, Kronrat, Gegner und Truppen aus 2.0 bleiben.

## Richtung 3.0: Vom Dorf zur Festung

**Kern:** Du baust ein kleines Dorf frei in eine gewachsene Landschaft. Schritt für Schritt wird daraus eine Festung. Nachts greifen Gegner auf den Straßen an.

1. **Freier Bau:** Es gibt keine Sechseck-Regionen und keine festen Bauplätze. Tippe auf freien Boden im Dorf. Die Vorschau zeigt den Grundriss: Grün heißt frei, Rot heißt blockiert, mit dem Grund. Dann bestätigen. Intern prüft die Logik Kreise (Grundriss, Abstand, Straße). Der Spieler sieht kein Raster.
2. **Gelände mit Bedeutung:** Jede Karte hat Hügel, einen Bach oder Fluss, Wald, Felsen, Wiesen und Berge am Rand. Wasser, Felsen und Wald blockieren. Der Ort gibt einen Bonus, den die Vorschau vorher als Zahl zeigt:
   - Bogen- und Magierturm auf einem Hügel: +45 Reichweite.
   - Hof auf offener Wiese: +1 Nahrung (Felder sichtbar).
   - Holzfäller nur am Waldrand, Steinmetz nur an den Felsen.
2a. **Nachbarn zählen (v0.56):** Sechs Paare helfen sich, wenn der Partner höchstens 132 entfernt steht: Haus neben Hof (+3 Gold), Bogenturm neben Palisade (+115 Reichweite), Palisade neben Kaserne (−20 % Schaden), Hof neben Kaserne (+1 Nahrung), Mine neben Haus (+5 Gold), Wachtor neben Kaserne (−20 % Schaden). Die Vorschau zeigt den Bonus grau oder grün mit ✓. Im Dorf verbindet ein Pfad aus Trittsteinen jedes Paar; beim Antippen zeigen grüne Linien die Partner.
3. **Das Dorf wächst sichtbar:** Wege entstehen von selbst zwischen Bergfried und Gebäuden und werden mit der Nutzung breiter. Dorfbewohner gehen am Tag auf den Wegen. Kamine rauchen, Höfe zeigen Felder mit Furchen, nachts leuchten Fenster. Der Bergfried wächst mit dem Steinmetz: Holzturm → Steinturm → Steinburg → Festung. Jede Stufe bringt mehr Gold am Morgen, stärkere und weiter reichende Burgpfeile, mehr LP und Baugebiet (NK-126). Ausbau direkt im Bergfried-Fenster mit Vorher → Nachher.
4. **Die Mauer macht die Festung:** Ziehe Mauern frei. Holzpalisade → Steinmauer → verstärkte Mauer mit Ecktürmen. Tore halten Wege offen. Gegner gehen um Mauern herum oder greifen sie an. Vor der Nacht zeigt die Karte die Angriffswege. Die schwächste Stelle zeigt nur ein Magierturm (Gesellschafter 07.12.: „nur durch Fähigkeiten“, seit v0.48). (Stand v0.44: Gegner zu Fuß suchen einen Weg um das Ende der Mauer. Ist der Umweg kürzer als ihre Geduld (Plünderer 140, Wolf 280, Oger und Rammbock 0), gehen sie herum, sonst schlagen sie die Mauer ein. Wald, Felsen, Berge, Bach, andere Mauern und seit v0.59 auch Gebäude (Ruinen eingeschlossen) sperren den Umweg. Eine Mauer kostet nach Länge. Die Vorschau zeigt den Umweg und wer ihn nimmt.) (Stand v0.69: Ein Mauerzug ohne Straße ist eine **Ringmauer**. Sie schließt Umwege, Gegner greifen sie nicht an, und sie wächst im Bild mit der stärksten Straßenmauer. Mauerenden rasten an andere Mauerenden an. So zieht der Spieler Schritt für Schritt einen Ring um sein Dorf.) (Stand v0.126: Ist der Ring geschlossen – Mauern, Gebäude und Gelände lassen keinen Weg von außen zur Burg –, ist das Dorf eine **Festung**: Wachen schießen von jedem Tor an einer Straße, stärker mit der Mauerstufe. Die Zeile „Festung“ im Ziel-Kasten zeigt die Lücke und legt die nächste Mauer als Vorschau. Entscheidung: Gold für den Ring oder für Türme.) (Stand v0.150, Gesellschafter 20.12.: **Ziehen mit Einrasten.** Die Mauer folgt dem Finger 1:1, rastet an Mauerenden, Torpfosten, Gebäuderändern und geraden Winkeln ein, kurzes Innehalten setzt eine Ecke, Loslassen zeigt die Vorschau mit ✓ und ✕, langes Drücken reißt ein Stück ab.)
5. **Bleibt:** Tag-Nacht, überspringbare Nacht, Morgenbilanz, Kronrat, Gegner, Truppen, Kampagne und Endlos.
5a. **Kampagne als Weg (v0.49–v0.53):** Zehn Karten in fester Reihenfolge (`CONFIG.campaignOrder`): Kronland (Lernkarte, 10 Nächte: Haus und Bogenturm zuerst, vor Nacht 2–5 öffnen Palisade, Kaserne und Hof, Holzfäller und Steinmetz, Magierturm, Feuerfalle und Wachtor) → Graupass (5) → Steinkrone (Herbst, Burg auf Stufe 3) → Weidenfurt (breiter Fluss, Rammböcke ab Nacht 2, 6 Nächte) → Nebelmoor (Moor, Fledermäuse ab Nacht 2, 6 Nächte) → Frostmark (Winter, Wölfe und Oger, Nachtkönig in Nacht 7) → Rabenhöhe (Heide mit vielen Hügeln, Schamanen ab Nacht 1, 7 Nächte) → Klippenwacht (Küste, das Meer sperrt den Osten, viel Fels, Oger ab Nacht 2, 8 Nächte) → Dornwald (tiefer Wald, wenig Wiese, Wölfe und Fledermäuse ab Nacht 1–2, 8 Nächte) → Nachtzinne (Finale im Hochgebirge, vier Straßen, Schattenhydra in Nacht 6, Finsternis in Nacht 9, Schlusswort nach dem Sieg). Kronland und Graupass sind offen; jede weitere Karte öffnet sich nach einem Sieg auf der Karte davor. Jede Karte hat eine kurze Geschichte, ein eigenes Gelände, eine Jahreszeit und eine Gegnerart, die früh kommt. Das Ziel von zehn Karten ist erreicht (v0.53).
5b. **Lange Partien (Gesellschafter 09.12., seit v0.70):** „Gerade am Ende viel länger bauen.“ Nächte je Karte: Kronland 12, Graupass 12, Steinkrone 14, Weidenfurt 14, Nebelmoor 15, Frostmark 16, Rabenhöhe 16, Klippenwacht 18, Dornwald 18, Nachtzinne 20 (45–90 Minuten). Nach den handgemachten Nächten beginnt der **zweite Akt, die Belagerung** (`siege` je Karte in `config.js`, `siegeNight` in `sim/waves.js`): Die letzten Nächte kommen wieder und wachsen jede Nacht (`ramp`), neue Gegnerarten stoßen ab ihrer Nacht dazu (`joins`), Endgegner kommen an festen Nächten (`bosses`, die Finale-Gegner immer in der letzten Nacht). Die Kopfleiste zeigt „Belagerung · +x % Gegner“ und die nächste Endgegner-Nacht. Bot-Test: Passiv fällt in den ersten Nächten, ein Dorf, das weiterbaut (`siegeBot`), hält bis zum Ende. **Neuer Weg (v0.71):** Auf fünf Karten öffnet sich in der zweiten Hälfte eine vierte Straße (`opens`); vorher steht dort „Neuer Weg ab Nacht X“, am Tag davor erklärt eine Karte sie. Danach greifen je Nacht drei von vier Straßen an. Offen: Bau-Ziele der Spätphase (Burgstufen, zweiter Mauerring).
6. **Probe zuerst:** Graupass ist die Probe (seit v0.70 12 Nächte, zwei Straßen, ein Bach mit Brücke). Erst nach dem Ja von Mauritz bekommen die übrigen Karten, Endlos und die Kampagne das neue System.
7. **Keine fremden Namen:** Eigene Welt, eigene Namen.

**Abgrenzung:** Kein Klon eines bekannten Tower-Defense-Spiels. Der Reiz ist das eigene Dorf: wo es steht, wie es wächst und wie man es schützt.

---

> Richtung 2.0 gilt seit 2026-12-04, soweit 3.0 nichts anderes sagt. Der Stand vom 29.11. bleibt unten als Beschreibung der bisherigen Version erhalten.

## Richtung 2.0: Burgbau und Belagerung

**Ziel:** Baue eine Burg in Ringen. Halte nachts die Mauer bis zum Morgen. Die erste Karte ist eine spielbare Probe; Mauritz prüft sie vor dem Ausbau.

**Ablauf:** Tagsüber planst du Mauern, Tore und Türme. Du siehst Kosten, Wirkung und Angriffspfade vor dem Bau. Nachts kämpft die Verteidigung automatisch; du kannst die Nacht weiterhin überspringen. Am Morgen zeigt die Bilanz, wo die Burg hielt oder brach und was die Reparatur kostet.

**Burg:** Vorwerk, Hauptmauer und Bergfried bilden nacheinander sichere Linien. Ziehe Mauerzüge mit Vorschau und bestätige sie. Tore halten Durchgänge offen. Türme, Zinnen, Pechnasen, Torhaus und Gräben geben jedem Abschnitt eine Aufgabe. Holz, Stein und verstärkte Mauern unterscheiden sich sichtbar und in ihrer Widerstandskraft. Ein Bruch öffnet einen Weg in den nächsten Ring.

**Versorgung:** Holz, Stein, Nahrung und Waffen dienen dem Bau und der Verteidigung. Die Wirtschaft bleibt übersichtlich. Vor jedem Ausbau stehen Preis und Nutzen. Rohstoffe entstehen im Burghof; es gibt keine langen Warenketten.

**Belagerung:** Angreifer erscheinen in gut lesbaren Trupps. Leitern bedrohen Mauerabschnitte, Rammen bedrohen Tore und Belagerungstürme bringen Angreifer an die Mauer. Bogenschützen können einem Mauerabschnitt zugewiesen werden. Fällt die äußere Linie, ziehen sich Verteidiger in den nächsten Ring zurück. Angriffspfade, schwache Mauern und der drohende Durchbruch bleiben sichtbar.

**Bedienung:** Baue mit einem Finger, Vorschau und Bestätigung. Halte Tap-Ziele groß. Zeige zuerst die nächste sinnvolle Aktion und den Zustand der bedrohten Mauer. Nach einer Niederlage führen ein konkreter Rat und ein Knopf direkt zum erneuten Versuch.

**Kampagnenbogen – Entwurf:** Zehn eigenständige Karten erzählen in kurzen Zwischentexten vom Schutz der Berglande. Jede Karte hat ein eigenes Gelände, ein neues Element und drei Sterne. Bauten und Truppen werden nach und nach freigeschaltet; Endlos bleibt erhalten.

1. **Graupass:** Erste Mauer und erstes Tor in einer engen Schlucht. Die Besatzung schützt den Weg ins Tal.
2. **Furtwacht:** Ein Fluss bündelt den Angriff an einer Furt. Die Brücke braucht ein Vorwerk.
3. **Klippenrain:** Eine offene Flanke zwingt zu längeren Mauerzügen. Ein Turm deckt die Kurve.
4. **Tannengrund:** Ein Wald begrenzt Holz und Sicht. Leitern erreichen erstmals die Mauer.
5. **Steinbruchwacht:** Stein liegt außerhalb des ersten Rings. Das Tor muss eine Ramme aufhalten.
6. **Dornwall:** Zwei Wege bedrohen den Burghof. Ein zweiter Mauerring hält den Rückzug offen.
7. **Windhöhe:** Angreifer sammeln sich auf einer Anhöhe. Bogenschützen müssen die richtige Seite halten.
8. **Frostfurt:** Ein Winterangriff trifft eine knappe Nahrungsvorratskammer. Die Verteidigung muss sparsam ausbauen.
9. **Nebelklamm:** Belagerungstürme drängen auf zwei Abschnitte. Der Spieler schützt den schwächeren Ring.
10. **Hochfels:** Das Finale bündelt mehrere Angriffswege vor einer Bergfestung. Vorwerk, Hauptmauer und Bergfried entscheiden gemeinsam.

**Probe und Balance:** Die erste Probe zeigt Mauerzug, Tor, Turm und eine lesbare Nacht mit möglichem Bruch und Morgenbilanz. Keine weiteren Karten gelten vor dem Spieltest als fertig. Pro Karte: 20–40 Minuten; ein passiver Bot verliert, eine gut geplante Burg hält. Viele Angreifer bleiben als günstige Figuren bei 60 FPS lesbar.

## Version 1.0

Arbeite die Punkte in dieser Reihenfolge ab. Die Richtung vom 29. November 2026 gilt für die erste v1.0.

1. [x] **Einstieg:** Hauptmenü, Schwierigkeit, Anleitung und Weiterspielen. Starte Steinkrone nach dem Kronland-Tutorial. Öffne vorhandene Partien über „Weiterspielen“.
2. [x] **Freies Bauen:** Platziere, versetze, rüste um und reiße ab. Das Bau-Menü zeigt Wirkung und Kosten.
3. [x] **Festungsbau:** Platziere Mauern, Türme, Wachtore und Feuerfallen. Ein Wachtor verstärkt nahe Truppen. Eine Feuerfalle lässt Gegner passieren und trifft sie im Kreis.
4. [x] **Expansion:** Die Vorschau zeigt Beute, Rohstoffe, Bauplätze, neue Angriffswege und die konkreten Auswirkungen auf Verteidigung und Ertrag. Die Morgenbilanz zeigt den Preis und die Beute der nächsten Eroberung. Vergleiche vor dem Erobern die Wege und Gegner der nächsten Nacht. Die Kamera erfasst anschließend die aktiven Wege. Außerhalb des Blickfelds zeigt ein Pfeil die Richtung und Gegnerzahl.
5. [x] **Nacht:** Die Verteidigung kämpft automatisch. Überspringe sie mit einer fünf Sekunden langen Zusammenfassung. Die Morgenbilanz zeigt Burgzustand, Schäden je Gebäude mit der wichtigsten Angriffsrichtung, Sperren und die Wirkung der Feuerfallen.
6. [x] **Kampagne und Endlos:** Überstehe im Kronland zehn Nächte und den Angriff des Nachtkönigs. Die Kopfleiste in Steinkrone führt zur Kaserne, zum Steinbruch und zum Steinmetz. Baue die Burg vor dem Ende der zehnten Nacht auf Stufe 3 aus. In Endlos zählt jede überstandene Nacht. Ab Nacht 10 steigt der Angriffsdruck pro Nacht um 6,5 Prozentpunkte. Die Kopfleiste zeigt die erwartete Verstärkung. Die Morgenbilanz vergleicht die Burg-LP der letzten sechs Nächte.
7. [x] **Spielzeit und Balance:** Beide Kampagnenkarten bestehen den Bot-Test für 20–30 Minuten. In Kronland nehmen die Angriffsgruppen bis zum Ende zu. Nahe Palisaden oder Steinmauern geben Bogentürmen +115 Reichweite. Im Belastungstest halten Steinmauern und Langbögen gemeinsam mehr Burg-LP als reine Langbögen. Von Nacht 5 bis 8 greift je eine dichte Schildgruppe an. Magiertürme helfen gegen Schildträger. In Steinkrone gewinnt eine Verteidigung, die den Steinbruch erobert und ausbaut. In Kronland gewinnt der Expansionsbot auf „Anspruchsvoll“ mindestens vier von fünf Partien. In Steinkrone erreicht der Steinmetz-Bot Burgstufe 3 in Nacht 9 oder 10. Untätige Reiche verlieren auf beiden Karten früh.
8. [x] **Bilderbuch:** Jeder Ausbaupfad und die Burgstufen in Steinkrone zeigen eigene Bilder. Karte und Auswahl verwenden dasselbe Bild. Die Ausbauwahl zeigt LP und Gold-Ertrag vor und nach dem Kauf. Gebäude und Turmwimpel bleiben auch in der Nacht erkennbar. Baumgruppen lassen die Silhouetten der Gebäude frei. Figuren unterscheiden Soldaten, Ritter und Speerträger. Die Kasernenwahl vergleicht Truppenwerte vor und nach dem Ausbau. Gelände und Eroberungsvorschau nutzen dieselben Bilder für Rohstofffelder. Die Startkamera zeigt die Festung größer. Beide iPad-Formate sind im Browser geprüft.
9. [ ] **iPad-Freigabe:** Mauritz spielt den v1.0-Kandidaten 15 Minuten. Die Simulationstests decken den vollständigen Verlauf beider Kampagnen und Endlos ab.
   - Starte Kronland. Überspringe die erste Nacht. Prüfe die Morgenbilanz.
   - Öffne nach Ostmark das Baumenü. Errichte ein Gebäude frei. Prüfe beim Nachtstart den Blick auf Burg und Angriffswege.
   - Öffne den Kronrat. Vergleiche die Wirkung vor dem ersten Beschluss.
   - Wechsle kurz in eine andere App. Lade das Reich über „Weiterspielen“ und prüfe Gold, Gebäude und Nacht.
   - Prüfe am Ende die Kampagnenwahl für Steinkrone und Endlos. Starte einen neuen Spielstand erst nach der Bestätigung.

## 1. Pitch

**Baue tagsüber eine Festung. Nachts zeigt der Angriff, ob deine Anordnung hält.**
Investiere Gold in Mauern, Türme oder eine Eroberung. Die Wirtschaft bleibt bei Gold und wenigen Rohstoffen.

**Vorbilder:** Thronefall (Kern-Loop, feste Bauplätze, Minimalismus), Kingdom Two Crowns (Expansion ins Unbekannte),
Bloons TD 6 (Upgrade-Pfade), Civilization (Technologie-/Erlassbaum).

## 2. Eckdaten (vom Gesellschafter entschieden)

| Thema | Entscheidung |
|---|---|
| Partiedauer | **20–30 Minuten** (kürzere Kampagne mit neu verteilten Bossen), jederzeit pausierbar, Autosave |
| Nacht | Die Verteidigung kämpft automatisch. Du kannst eine fünf Sekunden lange Zusammenfassung wählen. |
| Bauen | Platziere, versetze und baue Gebäude frei im eigenen Gebiet um. Mauern, Tore und Fallen geben der Festung Tiefe. Rohstoffgebäude brauchen ihr Rohstofffeld. |
| Progression | **Upgrade-Bäume im Spiel** (Gebäude-Pfade + Kronrat-Baum innerhalb der Partie) |
| Grafik | **Minimalistisch-flach** |

## 3. Kern-Loop

1. **Tag:** Platziere Gebäude und Mauern frei. Die Wellenvorschau zeigt die nächste Angriffsrichtung.
2. **Expansion:** Prüfe Preis, Ertrag und neue Angriffsrichtungen. Erobere Regionen mit Gold und Truppen.
3. **Nacht:** Sieh der Verteidigung zu oder wähle die fünf Sekunden lange Zusammenfassung.
4. **Morgen:** Prüfe die Bilanz. Plane Reparaturen und den nächsten Ausbau.
5. **Ziel:** Erreiche das Kartenziel und erhalte Sterne. Im Endlos-Modus spielst du bis zum Fall der Burg.

## 4. Gebäude (je 3 Stufen, ab Stufe 2 zwei Pfade)

| Gebäude | Rolle | Pfad A | Pfad B |
|---|---|---|---|
| Haus | Gold pro Morgen | Markt (mehr Gold) | Gilde (Rabatt auf Upgrades) |
| Hof | Nahrung → Truppenunterhalt | Großhof | Vorratslager (Truppen heilen nachts) |
| Bogenturm | Fernkampf | Langbogen (Reichweite) | Ballista (Durchschlag) |
| Magierturm | Flächenschaden | Feuer (Brand) | Frost (Verlangsamung) |
| Mauer | Blockieren | wächst mit dem Bergfried, ohne Kosten (v0.155) | – |
| Kaserne | Truppen (Verteidiger + Eroberung) | Ritter (zäh) | Speerträger (gegen Reiter/Bosse) |

Der Heilige Hain folgt nach der ersten v1.0. Nachts kämpft die Verteidigung automatisch.

## 5. Kronrat (Upgrade-Baum innerhalb der Partie)

Jede überlebte Nacht gibt **1 Kronpunkt**, Bosse geben 3. Drei Äste: **Wirtschaft** (Steuern, Handelsrouten), **Militär**
(Stufe-3-Upgrades, neue Truppen), **Magie** (automatischer Burgsegen, Mana-Regeneration und schneller ladende Feuerfallen). Stimme Punkte und Kosten auf die kürzere Kampagne ab. Ein vollständiger Ast soll möglich sein.

## 6. Gegner

Plünderer (Standard), Wölfe (schnell, in Rudeln), Rammböcke (gegen Mauern), Fledermausschwärme (fliegen über Mauern),
Schamanen (heilen), Oger (Elite), Bosse: Nachtkönig, Schattenhydra und Die Finsternis. Die kürzere Kampagne verteilt sie neu.
Mit jeder eroberten Region wächst die Front → mehr Angriffsrichtungen.

## 7. Bedienung (iPad)

Tippe auf ein Gebäude, um es auszubauen, zu versetzen oder abzureißen. Tippe auf eine Region, um Kosten und Vorteil zu sehen.
Starte die Nacht über den Spielknopf. Ziehen und Aufziehen bewegen die Karte.

## 8. Look & Feel

Bilderbuch-Märchen mit kräftigen Farben und gezeichneten Formen auf Canvas. Nachts zeigen Licht und Bewegung die Verteidigung.

## 9. Weitere Inhalte

Die Kampagne verbindet Karten mit unterschiedlichen Zielen. Endlos nutzt die vorhandene Festung ohne festes Ende.

## 10. Nicht-Ziele

Warenketten, steuerbarer Held, Mikromanagement einzelner Soldaten, Multiplayer.
