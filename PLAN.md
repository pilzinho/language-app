# Deutsch-Lern-App: Plan

Nov 23, 2026 · @Ferdi

## Ziel und Rahmen

Eine installierbare Lern-App für Deutsch-Lektionen, die ohne Netz funktioniert und den Fortschritt jeder lernenden Person getrennt speichert.

Der Arbeitstitel ist **Sofia lernt Deutsch**.

Den Anfang macht ein Freund, der Deutsch auf Niveau B1 lernt. Zwei Lektionen sind fertig: „Zweiteilige Präpositionen“ (DE\_B1\_1032G) mit sechs Grundlagen-Schritten und „Verben mit Präpositionen“ (DE\_B1\_3083G) mit acht Grundlagen-Schritten und acht Übungen; andere Lektionen dürfen beliebig viele davon haben. Ihr Aufbau wird die Vorlage für alle weiteren Lektionen.

Die beiden bauen nicht aufeinander auf, sie teilen nur das Thema. Damit hat gleich die erste Fassung den Fall, für den im Lektionskopf `bautAuf` leer bleibt und allein `thema` die Verbindung herstellt.

Diese Anforderungen stehen fest:

- Offline üben, ohne Netz, nach einmaliger Installation
- Fortschritt auf mehreren Geräten derselben Person
- Anmeldung mit Name und E-Mail von Anfang an
- Beliebig viele Lernende, jeder mit eigenem Fortschritt und ohne Verwaltungsaufwand

Nicht Teil dieser Fassung: eine Veröffentlichung im Play Store, mehrere Profile auf einem Gerät, eine Lehrer-Ansicht und das Anlegen eigener Lektionen durch Lernende. Alles davon bleibt später möglich und ist unter „Offene Punkte“ notiert.

## Aufbau im Überblick

Alles, was zum Üben nötig ist, liegt auf dem Gerät. GitHub Pages liefert die App einmalig aus, Firebase hält nur den Fortschritt.

```mermaid
flowchart LR
  gh["GitHub Pages<br/>liefert die App aus<br/>Commit = neue Fassung"]
  subgraph geraet["Handy oder Laptop"]
    huelle["App-Hülle<br/>Übersicht, Lektion, Konto"]
    lektionen["Lektionen als Dateien<br/>mit der App ausgeliefert"]
    speicher["Lokaler Speicher<br/>alles auch ohne Netz da"]
  end
  subgraph firebase["Firebase"]
    anmeldung["Anmeldung<br/>E-Mail und Passwort"]
    firestore["Firestore<br/>Fortschritt je Person"]
  end
  gh --> geraet
  geraet <--> firebase
```

Daraus folgt der Offline-Betrieb von selbst: Fällt das Netz weg, fehlt nur der Abgleich nach rechts — üben, prüfen und speichern laufen weiter. Kommt das Netz zurück, schickt Firestore die gesammelten Änderungen nach.

## Was die App kann

Die App hat drei Bildschirme: eine Übersicht aller Lektionen, die Lektion selbst und das Konto. Stufe 1 ist die erste benutzbare Fassung, Stufe 2 folgt direkt danach. Die Stufe lässt sich in der Tabelle umstellen.

| Funktion | Was sie tut | Stufe |
| --- | --- | --- |
| Lektionsübersicht | Alle Lektionen als Kacheln, jede mit Fortschritt und Zahl der offenen Fehler | Stufe 1 |
| Lektion üben | Lernziele, Grundlagen zum Ein- und Ausklappen, dann die Übungen der Lektion mit Sofort-Kontrolle | Stufe 1 |
| Fehler-Training | Übt gezielt die Fragen, die am häufigsten falsch waren, über alle Lektionen hinweg | Stufe 1 |
| Konto | Registrierung mit Name und E-Mail, Anmelden, Abmelden, Konto löschen | Stufe 1 |
| Offline-Betrieb | Alle Lektionen und der eigene Stand liegen auf dem Gerät, Abgleich sobald Netz da ist | Stufe 1 |
| Punkte | Punkte für jede richtige Antwort, sichtbar auf der Übersicht | Stufe 2 |
| Tagesserie | Zählt aufeinanderfolgende Tage mit mindestens einer Übungsrunde | Stufe 2 |
| Abzeichen | Bronze, Silber, Gold je Lektion, abhängig von der Fehlerquote | Stufe 2 |
| Wochenziel | Selbst gesetzte Zahl an Tagen pro Woche mit erreichtem Tagesziel, mit Fortschrittsring | 0.7.0 |
| Erinnerung | Benachrichtigung aufs Handy bei geschlossener App, wenn Fragen dran sind oder die Serie reißt | Nach dem Test entscheiden |
| Wiederholungsplan | Jede Frage zählt ihre Fehler und kommt je nach Stufe früher oder später wieder | Stufe 1 |
| Schwierigkeit je Bereich | Leicht bis schwer, von Hand gesetzt oder aus den eigenen Fehlern gemessen | Stufe 1 |
| Vormerken | Einzelne Frage vormerken und die vorgemerkten gesammelt üben | Gebaut (0.4.0) |
| Freunde über Code | Ein kurzer Code verbindet zwei Konten, beide sehen die Punkte des anderen | Stufe 2 |
| Bestenliste | Punkte der laufenden Woche im Vergleich mit den verbundenen Freunden | Stufe 2 |
| Joker | Rettet die Serie an einem verpassten Tag, verdient mit dem Wochenziel | 0.7.0 |
| Serien-Abzeichen | Für 7, 30 und 100 Tage Serie | 0.7.0 |
| Bonuspunkte ausgeben | Freischaltbare Farbthemen, Hinweise ohne Punktverlust | Später |
| Stups an Freunde | Kurze Anstupser, die beim nächsten Öffnen der App erscheinen | Später |
| Frage stellen | Zu jedem Grundlagen-Schritt und jeder Übung eine Frage absenden, die gespeichert wird | Stufe 1 |
| Lehrer sieht Fragen | Ein Konto mit Lehrer-Rolle liest die Fragen der verbundenen Lernenden und antwortet | Später |
| Wochenwette | Ziel für die Woche mit einem echten Einsatz, als Duell oder mit eigenem Ziel je Person | Später |

Die Lektion selbst ist fertig und wird nur in die App eingepasst. Neu sind die Übersicht, das Konto und alles, was über mehrere Lektionen hinweg zählt.

## Aufbau und Bedienung einer Lektion

Eine Lektion ist nicht mehr eine lange Seite, sondern drei Zustände. Entschieden am 25. November 2026, nach drei Entwurfsrichtungen; gewählt wurde die Richtung „Fokus“.

**Start.** Titel, Niveau, drei Zahlen zum eigenen Stand und zwei große Flächen: Grundlagen oder Üben. Wer die Grundlagen nicht mehr braucht, ist mit einem Tipp beim Üben. Darunter klein: Fragen, Statistik, Einstellungen.

**Grundlagen.** Die Schritte zum Nachlesen, wie bisher zum Ein- und Ausklappen. Schritt 1 ist reines Nachschlagewissen und fällt aus der Nummerierung; er hängt als „Nachschlagen“ am Ende und wird von dort verlinkt, wo man ihn braucht. So beginnt die Lektion bei ihrem Thema.

**Üben.** Eine Liste, in der jede Übung eine Zeile ist und ihren Zustand zeigt: fällig, offene Fehler, Abzeichen. Ein Tipp startet den Durchlauf.

### Der Durchlauf

Eine Aufgabe auf einmal. Oben ein Zeichen zum Verlassen, der Zähler und das Fragezeichen, darunter ein Balken aus einem Segment je Aufgabe. Die Aufgabe steht groß in der Mitte, die Rückmeldung direkt darunter, unten ein Knopf.

Der Knopf hat zwei Zustände: **Prüfen**, solange etwas zu prüfen ist, sonst **Weiter**. Bei einer Auswahl gibt es nichts zu prüfen — der Tipp auf die Antwort ist die Antwort, die Rückmeldung kommt sofort, der Knopf heißt Weiter. Beim Satzbau prüft die Seite von selbst, sobald das letzte Kärtchen liegt; vorher braucht es keinen Knopf und keinen Hinweis, was noch fehlt.

Gebaut wurde zunächst überall ein Prüfen-Knopf. Das automatische Prüfen ist seit Dezember eine Einstellung, siehe unten.

**Versuch’s nochmal (0.4.0).** Eine falsche Antwort kommt einmal wieder, und zwar **am Ende der Runde**, nicht mehr drei Fragen später. Dort stand sie vorher, sah aus wie eine neue Frage, und die erste Rückmeldung einer Testerin war, das sei ein Fehler. Jetzt hat die Runde zwei sichtbare Teile: den ersten Durchgang, der misst, was saß, und „Versuch’s nochmal“ — so steht es über jeder Frage des zweiten Teils, als Banner in der Farbe für falsch (dieselbe wie der umrandete Abschnitt im Balken) mit der Zeile „Frage 1 von 3, die du falsch hattest“. Ein kleines Label in Akzentfarbe ging neben dem Titel unter. Der Zähler oben zählt nur die Wiederholungen. Der längere Abstand hilft dem Behalten eher, als er schadet. Hatte nur die letzte Frage einen Fehler, kommt sie direkt danach; die Überschrift trennt die beiden trotzdem.

Der Balken füllt ein Segment, sobald die Frage beantwortet ist, richtig oder falsch, damit er immer vorangeht: richtig in der Arbeitsfarbe, falsch blass in der Farbe für falsch. Im zweiten Teil ist die gerade wiederholte Frage umrandet; richtig wird sie blass in der Arbeitsfarbe (sie bringt halbe Punkte), wieder falsch kräftig rot. Für Wertung, Ergebnis und Stufenplan zählt weiter nur der erste Versuch.

### Automatisch prüfen und weiter

Zwei Einstellungen im Konto, Abschnitt **„Üben“** unter „Farbe“. Beide stehen in `settings` mit eigenem Zeitstempel und laufen durch `merge.js` wie die Farbe, folgen also aufs andere Gerät.

**Automatisch prüfen** (`autoCheck`, Standard: an). Gilt für alles, was angetippt wird: Bei einer Auswahl prüft der Tipp, bei einer Lücke mit Wortbank das Füllen der letzten Lücke, beim Satzbau das letzte Kärtchen. Vorher bleibt die Wahl etwa 400 ms sichtbar, damit man sieht, was man getippt hat — rückgängig machen lässt sie sich nicht. Getippte Antworten behalten Prüfen, dort ist nicht zu erkennen, wann man fertig ist. Wo sonst Prüfen stünde, steht an derselben Stelle ein gestrichelter Platzhalter „Prüft automatisch“, der nichts tut; danach wird er dort zu Weiter.

**Automatisch weiter** (`autoNext`: `"off"`, `"instant"`, 3, 5 oder 10 Sekunden, Standard: aus). Unabhängig vom automatischen Prüfen, gilt bei jeder **richtigen** Antwort, auch getippten. Bei einer falschen läuft nichts: Man soll sehen, was falsch war. Der Weiter-Knopf füllt sich als Balken von links nach rechts in der Akzentfarbe und geht am Ende weiter, bei der letzten Aufgabe zum Rundenende. „Sofort“ heißt etwa eine Sekunde, so lange, dass das grüne „Richtig“ zu sehen ist. Hat die Aufgabe keine Erklärung (`why`), gilt immer „Sofort“ — es gibt nichts zu lesen. Jede Berührung außer auf Weiter hält den Ablauf für diese Aufgabe an, auch Scrollen und die drei Werkzeuge; in den Hintergrund geschickt, pausiert er. Mit reduzierter Bewegung läuft die Zeit ohne Animation.

Ein Eintrag im Glossar ist nicht nötig: Die Unterzeilen im Konto erklären beide, und der Platzhalter benennt sich selbst.

**Grundlagen, Frage und Vormerken öffnen sich als Fläche über der Aufgabe**, nicht als Sprung. Die Aufgabe bleibt darunter stehen, Schließen führt genau dorthin zurück. Die Grundlagen-Fläche zeigt nur den passenden Schritt. Ihr Knopf ist ein Buchsymbol — dasselbe, das auf der Startseite mit Wort danebensteht, damit es dort gelernt wird, bevor es hier allein auftritt.

### Tippen und Tastatur

Tippen bleibt. Antippen statt Tippen wäre leichter zu bedienen, macht aber aus „produzieren“ ein „wiedererkennen“, und bei vier Kärtchen errate ich die Präposition auch ohne sie zu wissen.

Die Tastatur lässt sich **nicht** von sich aus öffnen: Mobile Browser tun das nur auf eine echte Nutzergeste hin, ein `focus()` beim Betreten eines Bildschirms wird auf iOS ignoriert. Was geht, ist besser: Der Tipp auf „Weiter“ ist eine Geste, also bekommt das Feld der nächsten Aufgabe im selben Handler den Fokus — die Tastatur bleibt offen und man tippt durch. Daraus folgt: Bei Tipp-Übungen ist der Bildschirm **durchgehend mit Tastatur** geplant, nicht als Ausnahme. Dann springt nichts. Öffnet sich eine der Flächen, geht die Tastatur weg und kommt beim Schließen mit dem Fokus zurück.

Ob iOS sich daran hält, zeigt sich erst auf einem echten Gerät. Das gehört zum Ersten, was auszuprobieren ist.

**Die Tastatur deckt den Fuß zu, und das bleibt so** (Entscheidung vom 11.12.2026). Geprüft wird mit der Eingabetaste der Tastatur („Los“/„Go“); danach geht die Tastatur weg und „Weiter“ steht wieder da. Ausprobiert wurde in 0.4.2 die Gegenrichtung: Chrome verkleinert die Seite (`interactive-widget=resizes-content`), und auf niedrigen Bildschirmen rücken die drei runden Knöpfe in eine Reihe neben „Prüfen“. Auf dem Handy wirkte das unruhig, weil der Fuß beim Öffnen und Schließen der Tastatur jedes Mal umspringt, und gebraucht wird er beim Tippen ohnehin nicht. Deshalb wieder heraus. *Ergänzt am 16.12.2026:* Manche Android-Browser verkleinern die Seite von sich aus, anders als Chrome; dort schob sich der Fuß über die Frage, und die Aufgabe war nicht mehr zu sehen. Die Runde behält jetzt auch dort ihre volle Höhe, solange getippt wird (`app/views/keyboard.js`). Und ein Tipp auf ein unterstrichenes Wort öffnet die Tastatur nicht mehr; ist sie schon offen, bleibt sie offen.

Das Antwortfeld ist kein `<input>`, sondern ein bearbeitbares `<span>`: Chrome auf Android legt über jedes Formularfeld eine Leiste mit Schlüssel, Karte und Ort, auch mit `autocomplete="off"`.

### Am Ende einer Runde

Ergebnis, Punkte und Tagesziel — mehr nicht. Was der Wiederholungsplan aus den Antworten gemacht hat, ist Buchhaltung und gehört in die Statistik, nicht in eine Gratulation. Ein großer Ring füllt sich auf das Ergebnis, die Punkte zählen hoch, das Tagesziel schließt sich als zweiter kleiner Ring; Bewegung sparsam und abgeschaltet, wenn das Gerät weniger Bewegung verlangt. Eine Zeile wechselt zwischen den Runden, damit der Bildschirm beim zwanzigsten Mal nicht gleich aussieht.

Zwei Knöpfe: **Noch einmal** und **Nächste Übung**.

### Was von der Seite verschwindet

Drei Arten von Text fliegen raus. **Leere Zustände, die sich erklären** („Noch keine Abzeichen. Eine Übung ganz ohne Fehler bringt Gold.“, „Nichts vorgemerkt.“): Der Abschnitt erscheint erst, wenn es etwas zu zeigen gibt. **Bedienhinweise für eine sichtbare Bedienung** („Jeden Abschnitt kannst du zuklappen: Tippe dazu auf seine Überschrift.“): Der Pfeil sagt das bereits. **Hinweise über die Technik** („Serie und Termine richten sich nach der Uhr dieses Geräts.“): kein Lernstoff.

Dazu: der viersätzige Einleitungstext im Kopf auf höchstens einen Satz, „Sprache: Deutsch“ und die Lektionsnummer weg, der Satz über die Zufallsauswahl weg, der Fußtext weg, die Erklärzeile unter der Statistik weg, „noch zu wenige Antworten“ bei der Schwierigkeit weg, und der Absatz über Stufen und Zähler im Fehlerkasten auf eine Zahl und einen Knopf. Die Knöpfe „Alle Übungen neu mischen“ und „Alles zuklappen“ entfallen: Sie lösen Probleme der langen Seite, die es nicht mehr gibt. Die Lingoda-Herkunft bleibt, klein und am Fuß.

Ein großer Teil dieser Texte ist gar kein Seitentext, sondern **Einstellungen**: wo der Fortschritt liegt, die Datei-Sicherung, der Hinweis auf ungesicherte Antworten, das Zurücksetzen, die Geräte-Uhr. Sie standen zwischen den Übungen, weil es keinen anderen Ort gab. Den gibt es jetzt.

## Die App um die Lektionen herum

Beim Öffnen erscheint die Lektionsliste, ohne Begrüßung. Die App wird für zehn Minuten Üben geöffnet, jeden Tag — ein Begrüßungsbildschirm bei jedem Start wäre eine Mautstelle, und „Hallo“ mit Namen ist nach zwei Wochen Rauschen.

**Willkommen, einmal (0.4.0, entschieden am 10. Dezember 2026).** Vor der allerersten Startseite steht ein Willkommensbildschirm, danach nie wieder. Er zeigt den Avatar in einem Fortschrittsring, umgeben von den Zeichen, die die App vergibt (Abzeichen, Tage am Stück, Punkte), dazu drei Zeilen: Lernen, Wiederholen, Spaß. Der Avatar lässt sich gleich dort ändern. Darunter zwei Knöpfe: „Los geht’s“ öffnet die Startseite, „Mit Konto starten“ öffnet das Konto mit dem Anmeldeformular, das E-Mail-Feld schon ausgewählt. Darunter klein: „Mit einem Konto kommt dein Fortschritt auf jedes Gerät mit. Du kannst es auch später im Konto anlegen.“ Beide Knöpfe merken sich den Willkommensbildschirm als gesehen. Wer schon angemeldet ist oder Firebase gar nicht erreicht, sieht nur „Los geht’s“. Ein Hinweis allein oder eine Zeile wie im Konto waren die anderen Entwürfe; der zweite Knopf sagt am klarsten, was er tut. **Kein Namensfeld:** Bisher zeigt nichts in der App den Namen, also hätte die Frage dort keinen sichtbaren Zweck. Gefragt wird er beim Beitritt zur Bestenliste („So sehen dich die anderen“), wo er gebraucht wird; im Konto bleibt er wie bisher änderbar. Gesehen ist `settings.welcomedAt`, der Zeitpunkt des ersten Mals, 0 für noch nicht. Es ist kein Einstellungswert, sondern eine Tatsache: Beim Zusammenführen gewinnt der früheste echte Zeitpunkt, gesehen bleibt gesehen. Auch wer die App schon vorher benutzt hat, sieht ihn einmal — eine Fassung ohne das Feld zählt als „noch nicht gesehen“ —, damit alle Testerinnen und Tester ihn kennen und etwas dazu sagen können. Die Zeile „Spaß“ spricht schon von Freunden und Familie, bevor die Bestenliste (0.5.0) da ist; so entschieden. Entwurf: `design/welcome.html`, Brett „Willkommen · Ringe“ auf der Leinwand. Danach trägt die erste Karte der Startseite „Starte hier“ statt „Neu“, solange noch kein Kapitel gelesen und keine Frage beantwortet ist.

```mermaid
flowchart TD
  konto["Konto<br/>Name, Avatar, Anmeldung"] <--> liste["Lektionsliste<br/>Start der App"]
  liste --> tagesrunde["Tagesrunde<br/>fällig, dann neu"]
  liste --> lektion["Lektion<br/>Fragen, Statistik"]
  lektion --> grundlagen["Grundlagen"]
  lektion --> uebungen["Übungsliste"]
  uebungen --> durchlauf["Durchlauf<br/>eine Aufgabe"]
  tagesrunde --> durchlauf
  durchlauf --> ende["Runde geschafft"]
  ende -- "noch einmal" --> durchlauf
```

Von der Liste führen zwei Wege zum Üben: der kurze über die Tagesrunde, der lange über eine einzelne Lektion. Quer dazu liegen das Konto und, von der Lektion aus, Fragen und Statistik.

**Der Weg nach Hause (0.4.0).** Jeder Bildschirm, dessen Zurück-Link nicht zur Startseite führt, trägt oben rechts ein Haus, das dorthin führt: Kapitelliste, Kapitel, Übungsliste, Meine Fragen, Vorgemerkt, die Seiten unter dem Konto und das Rundenende nach einer Übung. Vorher kostete der Weg zurück drei, vier Tipps. Der Durchlauf selbst bekommt keins, er hat sein Kreuz. Ein Kapitel nennt über dem Titel seine Lektion, weil die Karte „Neu“ auf der Startseite direkt hineinführt, an der Lektionsseite vorbei.

### Die Tagesrunde

Über der Liste steht, was heute ansteht, in zwei getrennten Zeilen mit je einem Knopf:

- **Wiederholen** · 12 Fragen
- **Neu** · Schritt 3 von 7 lesen und üben

Getrennt, weil die beiden unterschiedlich viel Zeit kosten. Der erste Teil ist jeden Tag etwa gleich lang, der zweite ist der, der länger dauert — und weil er als eigene Zeile dasteht, sieht man es vorher und nicht mitten in der Runde. Das Wiederholen mischt dabei über alle Lektionen hinweg, nach demselben Stufenplan.

Sie hat zwei Teile, und das ist wichtig: Ein Wiederholungssystem zeigt von sich aus nur, was fällig ist, und hat keine Vorwärtskante — wer ihm folgt, pflegt für immer das, was er schon kann. Deshalb gehört das Neue dazu. Nimmt man beides in einer Runde, kommt das Fällige zuerst, damit eine abgebrochene Runde das Wichtigere erledigt hat.

### Eine neue Lektion kostet Zeit — in Portionen

Eine neue Lektion braucht zuerst ihre Grundlagen, nicht nur ihre Übungen. Würde die Tagesrunde einfach Fragen aus einer ungelesenen Lektion ziehen, wären sie reihenweise falsch, fielen alle auf Stufe 1, und der Fehlerzähler füllte sich mit Dingen, die keine Fehler sind, sondern noch nicht erklärt.

Die Lösung steckt bereits in den Daten: **Jede Übung verweist auf ihren Grundlagen-Schritt.** Bisher war das nur ein Link; es sagt aber genauso, welche Erklärung eine Aufgabe voraussetzt. Damit wird eine neue Lektion in Portionen gelernt statt am Stück: einen Schritt lesen, danach genau die Übungen, die auf ihn verweisen. **Eine Frage erscheint nie, bevor ihre Erklärung gelesen ist.**

Drei Regeln dafür:

1. Ein Schritt gilt als gelesen, wenn er geschlossen wurde.
2. Eine Übung wird für neue Fragen freigegeben, wenn **alle** ihre verwiesenen Schritte gelesen sind. Übung 3 verweist auf die Schritte 2, 3 und 4 und kommt damit später als Übung 1, die nur Schritt 3 braucht. Eine Übung ohne Verweis ist sofort frei.
3. Der neue Teil lässt sich überspringen. An manchen Tagen hat man fünf Minuten; dann bleibt die Kante stehen, wo sie ist.

Die Vorwärtskante ist damit nicht mehr „die nächste Lektion“, sondern **der nächste ungelesene Schritt**. Feiner, und weiterhin ohne Zutun: Ist eine Lektion durch, rückt sie zur nächsten. In der Liste trägt diese Lektion die Markierung **„als Nächstes“**.

Zeitangaben wie „etwa 8 Minuten“ gibt es bewusst nicht: Geschätzte Zeiten sind oft falsch, und falsche ärgern mehr, als fehlende vermisst werden. Stattdessen steht da, was ansteht — „Schritt 3 von 7 · 3 Übungen“.

Darüber nur eine schmale Zeile mit Serie und Punkten. Mehr Statistik nicht.

### Die Liste

Feste Reihenfolge nach Nummer, nichts rutscht: Die Lektionen bauen aufeinander auf, und eine Liste, die sich täglich neu sortiert, macht das Wiederfinden schwer. Was fällig ist, wird **markiert statt nach oben geschoben**. Dazu drei Filter als Chips: Alle, Fällig, Mit Fehlern. **Ausgeblendet, solange es weniger als fünf Lektionen sind** (`FILTERS_FROM`, 0.4.0): Bei zwei Lektionen lassen sie fast nie etwas weg und kosten Platz unter den Karten des Tages. Sie kommen von selbst wieder.

**Erledigtes wird nicht ausgeblendet**, und das folgt aus dem Stufenplan: Eine Lektion ist nie fertig, sie hat nur heute nichts offen und in vier Tagen wieder. Ausblenden würde genau das verstecken, was wiederkommt. In der Zeile steht dann ruhig „nichts fällig“.

Je Zeile vier Angaben, nämlich die, die über das Antippen entscheiden: Titel, ein dünner Balken für den Anteil, der sitzt, die Zahl der heute fälligen Fragen, das beste Abzeichen. Nicht: gesammelte Punkte, letztes Übungsdatum, Zahl der Übungen — das gehört in die Lektion.

Bei mehr als etwa dreißig Lektionen würde die eine lange Liste unübersichtlich; dann nach Thema gruppieren. An der Datenstruktur ändert das nichts, weil das Thema schon darin steht.

### Konto statt Profil

Ein Bildschirm, erreichbar über ein Symbol oben rechts: Name, E-Mail, Freunde-Code, Abmelden, Speicherort, Datei-Sicherung, Zurücksetzen, später die Freunde. „Profil“ würde mehr versprechen, als dahinter steckt.

**Angemeldet wird mit E-Mail-Adresse und Passwort.** Geplant war ein Link, den Firebase an die Adresse schickt — nichts zu merken, keine Vergessen-Hilfe nötig, dafür ein Griff ins Postfach auf jedem neuen Gerät. Gebaut wurde das Passwort, und beim Nachtragen im Dezember blieb es dabei, weil der Link an der installierten App scheitert: Ein Link, den man in der Mail-App antippt, öffnet im System- oder In-App-Browser und nicht in der App, die Sofia installiert hat. Die Anmeldung landet dann neben der App statt in ihr. Firebase merkt sich die angefangene Adresse zudem im Speicher der Herkunftsseite und fragt erneut, wenn der Link woanders aufgeht.

Das Passwort läuft vollständig in der App, der Passwortspeicher des Geräts füllt es aus, und das zweite Gerät braucht kein Postfach. Zu merken ist dafür etwas, und eine Vergessen-Hilfe braucht es auch — die ist ihrerseits ein E-Mail-Link. Der Aufwand verschwindet also nicht, er wandert vom Normalfall in den Ausnahmefall, und das ist der bessere Tausch. Überlegen wäre der Link nur auf einem fremden Gerät, auf dem man nichts tippen und nichts hinterlassen will; dieser Fall kommt hier nicht vor.

**Der Name gehört nicht zur Anmeldung.** Er ist der Anzeigename für die Begrüßung und später für die Bestenliste und steht auch ohne Konto. Im Formular zwischen Passwort und Knöpfen sah er aus wie ein drittes Pflichtfeld — ein Rest aus der Link-Anmeldung, bei der Name und E-Mail tatsächlich die Anmeldung waren. Er steht deshalb mit dem Avatar ganz oben, über der Anmeldung: erst wer du bist, dann dein Konto, dann wie die App aussieht.

Dazugekommen sind seither der Verlauf, die Seiten „So funktioniert’s“, „Was bedeutet was?“ und „Was ist neu“. (Die Liste der vorgemerkten Übungen stand bis 0.3.1 auch hier; sie ist mit 0.4.0 auf die Lektionsseite gewandert.) Damit hängen an diesem Symbol vier Dinge, die mit dem Konto nichts zu tun haben — der Name wird irgendwann falsch sein, und „Mehr“ trifft es dann besser. Entschieden wird das erst beim Bauen, weil es nur eine Beschriftung ist.

### Wie eine Lektion beschrieben wird

Drei Angaben in `lektionen/index.json`, nur die erste ist Pflicht:

| Feld | Bedeutung |
| --- | --- |
| `nummer` | Platz in der Liste, und damit die Vorwärtskante |
| `thema` | freiwillig, dient als Filter |
| `bautAuf` | freiwillig, null bis zwei Kennungen |

Einen Abhängigkeitsbaum gibt es bewusst nicht. Bei einer Handvoll Lektionen aus einem Kurs ist das Pflegeaufwand, der sich nie auszahlt, und er erzwingt eine Genauigkeit, die es nicht gibt — diese Lektion setzt Artikel voraus, aber wie sehr?

`bautAuf` erzeugt **nur einen Hinweis, keine Sperre**: auf der Lektionsseite „Baut auf Akkusativ und Dativ auf“ mit Link dorthin, in der Liste eine leise Notiz, wenn die Voraussetzung selbst noch nicht sitzt. Gesperrt wird nichts: Wer mit dem Konjunktiv anfangen will, soll das können. Eine Sperre verhindert nur, dass die App so benutzt wird, wie es gerade passt — beim freiwilligen Lernen der sicherste Weg, dass sie liegen bleibt.

Ausgefüllt werden die Felder beim Umwandeln des PDFs, nicht vom Lernenden: Wer die Lektion ohnehin ganz liest, sieht dabei, was sie voraussetzt. Das JSON lässt sich jederzeit im Browser auf GitHub korrigieren. Die `id` bleibt dabei stabil, auch wenn der Titel sich ändert — dieselbe Regel wie bei den Kennungen der Aufgaben.

## Wiederholen und Fehler

Jede einzelne Frage führt mit, wie oft sie richtig und wie oft sie falsch beantwortet wurde. Daraus ergibt sich zweierlei: wann sie wiederkommt, und wie schwer ein Bereich für dich ist.

Je Frage wird gespeichert:

| Wert | Bedeutung |
| --- | --- |
| `falsch` | Wie oft sie insgesamt falsch beantwortet wurde |
| `richtig` | Wie oft insgesamt richtig |
| `inFolge` | Richtige hintereinander, setzt die Stufe |
| `stufe` | 1 bis 6 |
| `faellig` | Ab welchem Tag sie wieder drankommt |
| `zuletzt` | Wann sie zuletzt dran war |

Anders als bisher zählt nicht mehr nur der erste Versuch. Jede falsche Antwort erhöht den Zähler, auch beim zehnten Mal.

```mermaid
flowchart LR
  s1["Stufe 1<br/>1 Tag"] -->|richtig| s2["Stufe 2<br/>2 Tage"]
  s2 -->|richtig| s3["Stufe 3<br/>4 Tage"]
  s3 -->|richtig| s4["Stufe 4<br/>1 Woche<br/>ab hier sicher"]
  s4 -->|richtig| s5["Stufe 5<br/>2 Wochen"]
  s5 -->|richtig| s6["Stufe 6<br/>1 Monat"]
  s2 & s3 & s4 & s5 & s6 -.->|falsch| s1
```

Die Abstände sind die aus `INTERVALS` in `app/scheduler.js`; die längeren streuen um etwa ein Sechstel, damit nicht alles am selben Tag wiederkommt. Was falsch war, kommt außerdem am Ende derselben Runde einmal wieder, unter „Versuch’s nochmal“ (siehe „Der Durchlauf“).

Eine falsche Antwort wirft die Frage auf Stufe 1 zurück, egal wie weit oben sie stand. Ein hartnäckiger Fehler taucht damit schnell wieder auf, während Sicheres in immer größeren Abständen kommt.

**Eine Runde** wird in dieser Reihenfolge gefüllt:

1. Vorgemerkte Übungen, deren Tag erreicht ist
2. Fällige Fragen, die mit den meisten Fehlern zuerst
3. Fragen, die noch nie dran waren
4. Aufgefüllt mit dem, was am längsten nicht dran war

**Was du daraus siehst:** je Übung und je Lektion die Zahl der Fragen mit mindestens einem Fehler, dazu eine Liste der zehn Fragen, die dir am häufigsten danebengegangen sind.

**Schwierigkeit je Bereich.** Jeder Grundlagen-Schritt und jede Übung trägt einen Grad von leicht bis schwer, aus zwei Quellen:

- **Gemessen** aus der Fehlerquote der Fragen des Bereichs. Grundlagen-Schritte haben keine eigenen Fragen, darum zählen dort die Übungen, die auf den Schritt verweisen — diese Verknüpfung gibt es in der Lektion bereits.
- **Gesetzt** von Hand, mit einem Regler im Bereich selbst. Von Hand gesetzt schlägt gemessen.

Der Grad steht auf der Übersicht und steuert, wie oft ein Bereich zum Üben vorgeschlagen wird.

**Vormerken.** Siehe „Weitere Festlegungen“: seit 0.4.0 eine einzelne Frage, gesammelt auf der Lektionsseite. Eine Meldung aufs Handy bei geschlossener App gibt es nicht, weil die App ohne Push auskommt.

## Gamification und Freunde

Punkte, Serie und Abzeichen entstehen aus dem Üben selbst. Bonuspunkte sind die Währung, die man ausgeben kann, und Freunde machen daraus einen Vergleich.

Die Zahlen sind ein Vorschlag und später leicht zu ändern:

| Wofür | Punkte |
| --- | --- |
| Richtige Antwort | 10 |
| Beim ersten Versuch richtig | 5 dazu |
| Runde ohne einen Fehler | 25 dazu |
| Eine Frage auf Stufe 6 gebracht | 20 dazu |
| Tagesziel erreicht | 30 dazu |

**Serie.** Zählt Tage hintereinander mit mindestens einer Runde. Ein verpasster Tag setzt sie auf null, es sei denn, ein Joker fängt ihn ab.

**Abzeichen.** Bronze, Silber und Gold je Lektion nach Fehlerquote, dazu Abzeichen für Serien von 7, 30 und 100 Tagen und für eine Lektion ganz ohne Fehler.

**Bonuspunkte** sind eine zweite Währung. Es gibt sie für erreichte Tagesziele und neue Abzeichen, nicht für einzelne Antworten. Ausgeben kann man sie für:

- Einen Joker, der eine gerissene Serie rettet (überholt: Joker werden verdient, siehe „Der nächste Schritt“)
- Den Einsatz für eine Wochenwette

**Freunde über einen Code.** Jedes Konto bekommt einen sechsstelligen Code. Wer ihn eingibt, verbindet die beiden Konten in beide Richtungen; trennen geht jederzeit einseitig.

Geteilt werden nur Vorname, Punkte der laufenden Woche, Serie und Abzeichen. Nicht geteilt werden Fehler, Antworten und die E-Mail-Adresse. Technisch liegt dafür ein zweites, kleines Dokument neben den privaten Daten — die Fehlerdaten bleiben, wo sie sind.

**Bestenliste.** Die Punkte der laufenden Woche, Montag bis Sonntag, im Vergleich mit den verbundenen Freunden. Mehr als eine Handvoll Freunde ist nicht vorgesehen.

**Wochenwette.** Zwei verbundene Freunde machen sich ein Ziel für die kommende Woche aus und setzen etwas darauf: wer den nächsten Kaffee zahlt, wer das nächste Restaurant aussucht. Einer schlägt vor, der andere nimmt an oder lehnt ab.

Zwei Spielarten, weil ein reines Punkte-Duell unfair wird, sobald einer mehr Zeit hat oder schon weiter ist:

- **Duell**: Wer in der Woche mehr Punkte hat, gewinnt. Passt bei ähnlichem Stand.
- **Eigenes Ziel**: Jeder nennt seine eigene Zahl, etwa 500 Punkte oder fünf Übungstage. Wer sein Ziel verfehlt, zahlt. Passt auch bei sehr ungleichen Lernenden und lenkt den Ehrgeiz auf die eigene Leistung.

Festlegungen: Die Woche läuft Montag bis Sonntag wie die Bestenliste. Bei Gleichstand zahlt niemand. Der Einsatz ist freier Text — die App weiß nichts von Geld, sie hält nur fest, was ausgemacht wurde. Der Ausgang erscheint, sobald jemand die App öffnet. Beide können eine Wette als eingelöst abhaken, und eine kurze Liste zeigt die vergangenen: „Ben schuldet dir noch einen Kaffee“ ist eine erstaunlich wirksame Erinnerung.

Einsetzen lassen sich auch **Bonuspunkte**: Beide legen denselben Betrag in die Wette, der Gewinner bekommt beides. Damit trägt die Wette auch dann etwas aus, wenn gerade kein Kaffee ansteht.

Die Punkte schreibt jeder von seinem eigenen Gerät, mit seinen eigenen Zugangsdaten, und die Lektionsdateien enthalten die Lösungen. Fälschungssicher ist das nicht und kann es in dieser Bauweise auch nicht werden — dafür müsste die Bewertung auf einen Server wandern, der die Antworten kennt und die App nicht. Vier Maßnahmen nehmen wir trotzdem mit, weil sie die App auch für ehrliche Nutzung besser machen: Punkte nur für die erste richtige Antwort einer Frage pro Tag, dazu eine Tagesobergrenze; Woche und Serie aus der Serverzeit statt der Gerätezeit; eine Regel, dass Punkte nur steigen dürfen und nur um einen plausiblen Betrag je Schreibvorgang; und die Zahl der Übungen neben den Punkten, damit ein unglaubwürdiges Verhältnis auffällt. Darüber hinaus bleibt die Wette eine Abmachung unter Freunden.

**Stups.** Ein kurzer Anstupser an einen Freund, höchstens einer pro Tag und Person. In zwei Ausbaustufen, und beide kommen zuletzt. Zuerst still: Der Stups wird abgelegt und erscheint, sobald der Freund die App das nächste Mal öffnet. Das kostet nichts und braucht kein Zahlungsmittel. Danach als echte Benachrichtigung aufs Handy.

**Erinnerung** (entschieden am 16. Dezember 2026 mit Ferdi). Ein Hinweis beim Öffnen der App fällt weg: Die Karte „Wiederholen“ auf der Startseite sagt schon, was dran ist. Helfen kann eine Erinnerung nur, solange die App zu ist. Ohne Server geht das nicht verlässlich: Eine Zahl am App-Symbol wird nur aktuell, wenn die App läuft, und eine Benachrichtigung ohne Server kommt nur in Chrome auf Android, wann der Browser will, und auf dem iPhone gar nicht. Deshalb vorerst nichts bauen; wer mag, stellt sich einen täglichen Wecker. Zeigt der Test, dass die Kinder das Üben schlicht vergessen, kommt gleich die echte Benachrichtigung („Noch 40 Punkte, dann hält deine Serie“), zu einer festen Uhrzeit. Sie braucht dieselbe Einrichtung wie der Stups aufs Handy, also beides zusammen.

**Zu den Kosten von Push.** Die Zustellung selbst ist kostenlos: Firebase Cloud Messaging berechnet nichts, in unbegrenzter Menge. Geld kostet allenfalls das Auslösen. Ein Anstupser kann nicht vom Gerät aus verschickt werden, weil dafür ein geheimer Schlüssel nötig wäre, der in einer Web-App nicht sicher liegt. Es braucht also eine kleine Funktion bei Google dazwischen, und die verlangt den Blaze-Tarif mit hinterlegtem Zahlungsmittel.

Abgesichert wird das durch eine **Ausgabenobergrenze von 50 Cent** auf die Funktionen. Google hält bei Erreichen des Betrags weitere kostenpflichtige Nutzung von selbst an und gibt sie zum Monatsanfang wieder frei; Firebase empfiehlt diese Obergrenze für Funktionen ausdrücklich. Ein reines Warn-Budget genügt dafür nicht, es bremst nichts. Dazu ein zweites Warn-Budget über einen Cent, damit eine E-Mail kommt, sobald überhaupt der erste Cent anfällt.

Zur Größenordnung: Ein Stups ist ein Funktionsaufruf. Frei sind zwei Millionen Aufrufe im Monat. Hundert Stupser am Tag ergeben dreitausend.

Zwei Dinge gehören zur Wahrheit dazu. Der Blaze-Tarif gilt für das ganze Projekt, nicht nur für die Funktion, und eine Obergrenze gilt je Dienst — ein Deckel auf die Funktionen deckelt die Datenbank nicht mit. Und der Deckel lässt sich kaum echt erproben, weil man dafür erst das große Freikontingent aufbrauchen müsste. Prüfbar ist, dass er aktiv ist und auf den richtigen Dienst zeigt. Bis zu diesem Schritt bleibt das Projekt auf dem kostenlosen Tarif, ganz ohne Zahlungsmittel.

Ein Nebeneffekt des niedrigen Deckels: Jede Veröffentlichung der Funktion legt ein Abbild im Speicher ab, und dafür fallen jenseits des ersten halben Gigabyte ein paar Cent an. Das kann den Deckel auslösen und die Funktionen bis zum Monatsanfang sperren. Kein Fehler und kein Schaden, nur ein Grund, nicht zu erschrecken — und notfalls den Deckel kurz anzuheben.

Weitere Möglichkeiten, die sich in anderen Apps bewährt haben, als Auswahl für später: tägliche Aufgaben wie „heute zwanzig Fragen“, ein Wochen-Duell gegen einen Freund, ein Level aus den Gesamtpunkten, ein kurzer Rückblick am Monatsende, Farbthemen gegen Bonuspunkte und ein Hinweis in einer Übung, der keine Punkte kostet.

### Der erste Schritt: Bestenliste für die Testerinnen und Tester (0.6.0)

Festgelegt am 10. Dezember 2026 mit Ferdi, veröffentlicht am 16. Dezember 2026 als 0.6.0. Anlass: Die App geht an seine Nichten und Neffen als Testerinnen und Tester, Kinder mit je einem eigenen Handy und eigenem Konto. Eine Bestenliste soll ihnen einen Grund geben, dranzubleiben und gegeneinander zu spielen. Dieser Abschnitt ist der Auftrag für die Sitzung, die das baut; wo er vom Plan darüber abweicht, gilt er.

**Eine Gruppe statt Freundschaften.** Statt paarweiser Freunde mit eigenem Code (oben) gibt es einen **Gruppencode**: Wer eine Gruppe anlegt, bekommt sechs Zeichen aus einem Alphabet ohne 0, O, 1, I und L; wer sie eingibt, ist in derselben Bestenliste. Für eine Familie ist das ein Code im Familienchat statt vieler einzelner Verbindungen. Jedes Konto ist in höchstens einer Gruppe und kann sie jederzeit verlassen. Paarweise Freunde, Wochenwette und Stups können später darauf aufbauen.

**Anmelden ohne E-Mail-Adresse.** Die Kinder haben keine eigene E-Mail-Adresse, und die App schickt nie eine. Das Anmeldeformular bleibt wie es ist, mit E-Mail und Passwort, und bekommt darunter einen Schalter **„Ich habe keine E-Mail-Adresse“**. Ist er an, heißt das Feld „Benutzername“, und die App macht daraus im Hintergrund `<name>@example.com` — eine Domain, die für genau solche Zwecke reserviert ist und niemandem gehört (das Testkonto `test-sofia@example.com` läuft schon so). Wer sich später wieder anmeldet, schaltet ihn wieder ein und gibt denselben Namen ein; ein eingegebener Name mit `@` wird immer als E-Mail-Adresse genommen. Erlaubt sind Kleinbuchstaben, Ziffern, Punkt und Bindestrich. Folge: Ein vergessenes Passwort lässt sich nicht per Mail zurücksetzen; die Eltern schreiben es auf, und „So funktioniert’s“ sagt das.

**Die Bestenliste hat zwei Ansichten**, umschaltbar mit „Diese Woche | Insgesamt“:

- **Diese Woche** (Standard): die Punkte von Montag bis heute, nach Gerätedatum wie der Verlauf.
- **Insgesamt**: **Punkte pro Tag seit dem ersten Übungstag**, gezählt über alle Kalendertage, auch die ohne Übung. Wer vor drei Monaten angefangen hat, liegt damit nicht von selbst vorn, und regelmäßiges Üben zahlt sich aus. Gezeigt wird die Zahl gerundet, darunter klein die Gesamtpunkte. Wer seit weniger als sieben Tagen dabei ist, steht unten als „neu dabei“ und wird nicht gereiht — sonst gewinnt ein einziger langer erster Tag. (Ersetzt durch die Sieben-Tage-Untergrenze, siehe unten.)

Jede Zeile: Avatar, Vorname, Zahl, Serie. Die eigene Zeile in der Arbeitsfarbe. Bei Gleichstand teilen sich beide den Platz.

*Geändert am 11. Dezember 2026 mit Ferdi:* **Kein „neu dabei“ mehr.** Sieben Tage zu warten, bis man in „Insgesamt“ auftaucht, entmutigt. Stattdessen teilt „Insgesamt“ durch **mindestens sieben Tage**: Wer neu ist, steht vom ersten Tag an in der Liste, und ein einzelner langer erster Tag zählt wie ein Siebtel davon pro Tag, schießt also niemanden nach oben. Ab dem achten Tag ändert sich nichts. In „Diese Woche“ stand ohnehin jeder ab dem ersten Punkt in der Liste.

*Ebenfalls festgelegt beim Formulieren der Texte:* In der App heißt es durchgehend **„Freunde“**, nie „Familie“ (auch nicht „Freunde und Familie“). Eine Frage, die erst nach 30 Tagen wiederkommt, heißt **„gemeistert“** — „Stufe“ ist für Kinder zu abstrakt, und „sicher“ ist schon vergeben (vier richtige Antworten). Die Zeile in den Zeilen der Woche zeigt neben den Punkten die Zahl der beantworteten Fragen, und die eigene Zeile trägt zusätzlich „(du)“, damit sie auch ohne Farbe zu erkennen ist.

*Ebenfalls am 11. Dezember 2026 mit Ferdi, beim Bauen der Bildschirme:*

- **Benutzername vorgeschlagen.** Wird „Ich habe keine E-Mail-Adresse“ eingeschaltet und das Feld ist leer, steht dort der Vorname, passend gemacht („Zoë“ → `zoe`, „Anna Lena“ → `anna-lena`, Umlaute ausgeschrieben). Nur ein Vorschlag: Aus dem Vornamen selbst wird das Konto nicht gemacht, weil sich der Name ändern kann, über alle Kinder hinweg eindeutig sein müsste und Umlaute und Leerzeichen nicht in einen Benutzernamen passen.
- **„Einloggen“ und „Ausloggen“** statt „Anmelden“ und „Abmelden“: „anmelden“ heißt auch „sich registrieren“, und Ferdi hat deshalb selbst den falschen Knopf erwischt. Die Überschrift bleibt „Anmeldung“, sie steht über beidem, Konto anlegen und Einloggen. Ist der Schalter an, ist „Konto anlegen“ der hervorgehobene Knopf — ein Benutzername ist fast immer neu. Falsches Passwort oder unbekannter Name: „Benutzername (bzw. E-Mail) oder Passwort stimmt nicht. Hast du schon ein Konto? Sonst tippe auf „Konto anlegen“.“
- **Die Startseite zeigt eine kleine Karte** unter den Karten des Tages: „Platz 2 von 5 diese Woche“, darunter ein Balken und eine Zeile zum Nächsten — „noch 30 Punkte bis Mia“, als Erste „50 Punkte vor Mia“, bei Gleichstand „gleichauf mit Mia (und 2 anderen)“, allein in der Gruppe „Gib den Code an deine Freunde weiter.“ Der Balken zeigt die eigenen Punkte gegen den Platz direkt darüber, voll als Erste oder bei Gleichstand. Gewählt aus fünf Entwürfen; nur Text hing zu lose zwischen den Karten.
- **Wer aufhört, verliert die Flamme auch in der Liste.** Eine Serie wird nur gezeigt, wenn das Dokument dieses Mitglieds heute oder gestern geschrieben wurde; sonst ist sie unterbrochen, auch wenn das Dokument noch die alte Zahl trägt.
- **„Insgesamt“ zählt alle Punkte**, auch die aus der Zeit, bevor das Tagesprotokoll sie pro Gerät festhielt (`pointsBase`) — dieselbe Zahl wie oben auf der Startseite.
- **Wer die Gruppe verlässt, verschwindet sicher.** Das öffentliche Dokument wird beim Verlassen gelöscht; klappt das nicht (offline, App geschlossen), löscht es der nächste Abgleich. Ebenso, wenn der Name gelöscht wird.

**Der Name wird hier gefragt.** Der Willkommensbildschirm fragt nicht mehr nach dem Namen (entschieden am 10. Dezember 2026). Wer einer Gruppe beitritt oder eine anlegt und noch keinen Namen hat, gibt ihn dabei ein, mit dem Satz „So sehen dich die anderen“. Ohne Namen gibt es keinen Beitritt, sonst stünde eine leere Zeile in der Liste.

**Auf der Startseite** steht eine Zeile wie „Platz 2 von 5 diese Woche“, unter den Karten des Tages, nur wenn man in einer Gruppe ist. Ein Tipp darauf öffnet die ganze Bestenliste als **Blatt über der Startseite**, mit dem Umschalter; Schließen führt zurück. Diese Zeile ist der eigentliche Anreiz. Im Konto wird aus der Zeile „Freunde“ die Seite **„Bestenliste“**: Code eingeben oder neue Gruppe anlegen, den eigenen Code zum Weitergeben, „Gruppe verlassen“ und derselbe Zugang zur Bestenliste.

**Bonuspunkte kommen mit.** Zu den 10 Punkten (erster Versuch) und 5 (zweiter) kommen die Zuschläge aus der Tabelle oben:

| Wofür | dazu | Wie oft |
| --- | --- | --- |
| Runde ohne einen Fehler, mindestens fünf Fragen | 25 | einmal je Übung und Tag |
| Eine Frage auf Stufe 6 (30 Tage) gebracht | 20 | einmal je Frage, für immer |
| Tagesziel erreicht | 30 | einmal am Tag |

„Ohne Fehler“ heißt: im ersten Durchgang alles richtig, „Versuch’s nochmal“ kam nicht vor. Runden aus „Vorgemerkt“ zahlen den Runden-Zuschlag nicht, sonst ließe sich eine leichte Frage zum Sammeln vormerken. Die Begrenzungen sind da, damit sich niemand durch Wiederholen derselben Übung nach oben spielt. Zuschläge zählen in die Tagesobergrenze (600, inzwischen 1000, siehe unten) und gehen wie die Antwortpunkte ins Tagesprotokoll **je Gerät** (`log … by.<device>.points`), sonst geht beim Zusammenführen zweier Geräte etwas verloren oder wird doppelt gezählt; `test-merge.mjs` muss das mit abdecken. Was am Rundenende gezahlt wurde, zeigt das Rundenende als eigene Zeile („+25 Runde ohne Fehler“). Das Tagesziel bleibt bei 150 Punkten; ob es mit Zuschlägen zu leicht wird, zeigt der Test.

*Beim Bauen geändert, am 10. Dezember 2026 mit Ferdi:* Die Zuschläge stehen **nicht** in `by.<device>.points`, sondern als **Marke im Tagesprotokoll**: `log … extras = { "goal": 30, "round:3083:u2": 25, "top:<key>": 20 }`. Grund: Zwei Geräte ohne Netz, die am selben Tag beide das Tagesziel zahlen, hätten je Gerät 30 eingetragen, und die Summe über die Geräte hätte es doppelt gezählt. Eine Marke ist beim Zusammenführen einfach da oder nicht, gezählt wird sie einmal; die Tagespunkte sind Antwortpunkte aller Geräte plus Marken, gedeckelt bei der Tagesobergrenze. Der Stufe-6-Zuschlag gilt für immer: Tragen ihn zwei Geräte an verschiedenen Tagen ein, zählt er an dem frühesten dieser Tage, der unter der Obergrenze noch Platz hatte — so senkt das Zusammenführen keine Summe. Ein voller Tag zahlt keinen Zuschlag und setzt auch keine Marke. Die **Wiederholen-Runden** zählen je als eine Übung: die auf der Startseite über alle Lektionen (`round:due`) und die einer Lektion unter „Übungen“ (`round:due:<Lektion>`), je einmal am Tag, damit keine der anderen den Zuschlag wegnimmt. Der Zuschlag bleibt dabei bei 25, obwohl eine solche Runde bis zu 20 Fragen hat und eine Übung meist 10: Die längere Runde zahlt schon über die Antwortpunkte mehr, und eine Zahl für alle Runden ist für Kinder leichter zu erklären (entschieden am 11. Dezember 2026 mit Ferdi). Folgen weitere 20 Fragen, zahlt nur die erste fehlerfreie Runde des Tages den Zuschlag. Das Tagesziel wird am Rundenende gezahlt; wurde die Runde vorher verlassen, am Ende der nächsten.

*Ebenfalls am 11. Dezember 2026 mit Ferdi:* Die **Tagesobergrenze steigt von 600 auf 1000** (`DAILY_MAX` in `app/scheduler.js`). Mit den Zuschlägen waren 600 Punkte nach vier, fünf fehlerfreien Runden erreicht, etwa einer halben Stunde; zwei eifrige Kinder hätten jede Woche gleichauf oben gestanden, und wer weiterübt, hätte nur noch „+0“ gesehen. 1000 lässt Fleiß länger zählen, bremst aber weiter einen Marathontag. Die Wochenobergrenze in den Regeln wird damit 7000.

*Am 15. Dezember 2026 mit Ferdi, beim Testen:* **Ein Name, einmal eingetragen, lässt sich ändern, aber nicht mehr leeren** (`setName` in `app/state.js`), ob mit Gruppe oder ohne. Vorher verschwand, wer in einer Gruppe den Namen löschte, wortlos aus allen Listen, weil ohne Namen kein Eintrag in `public` geschrieben wird. Leert man das Feld, kommt der alte Name zurück, darunter „Dein Name kann nicht leer sein. Du kannst ihn aber ändern.“ Am Anfang bleibt der Name freiwillig: Ohne Gruppe sieht ihn niemand. Den Namen ganz zu sperren, sobald man eingeloggt ist, haben wir verworfen: Ein Tippfehler bliebe für immer, und Kinder wechseln gern den Spitznamen; wer sich in der kleinen Testgruppe „Thomas“ nennt, klärt die Gruppe unter sich. Beim selben Test gefunden: Das Speichern des Namens zeichnete die Seite neu, während der Finger schon auf dem nächsten Knopf lag, und der Tipp ging verloren; der Name wird jetzt ohne Neuzeichnen gespeichert.

*Am 16. Dezember 2026 mit Ferdi:* **Ausloggen macht die App auf dem Gerät leer.** Vorher blieb nach dem Ausloggen alles sichtbar, Punkte, Lektionen, Übungen, und nur eine kleine Zeile im Konto sagte, dass man ausgeloggt ist; man konnte weiterüben, ohne es zu merken. Jetzt fragt „Ausloggen“ erst nach („Wirklich ausloggen? Danach ist die App auf diesem Gerät leer. Dein Fortschritt bleibt in deinem Konto und ist wieder da, sobald du dich einloggst.“), dann wird der Stand des Kontos auf dem Gerät beiseitegelegt (`localStore.setAside`, falls die letzten Antworten die Cloud noch nicht erreicht haben), das Gerät gehört niemandem mehr, und die App beginnt wie auf einem neuen Gerät mit dem Willkommensbildschirm. Dort steht unter den Knöpfen „Du bist ausgeloggt. Log dich wieder ein, damit dein Fortschritt wieder da ist.“ Beim nächsten Einloggen kommt der beiseitegelegte Stand zurück, zusammengeführt mit dem, was inzwischen auf dem Gerät geübt wurde; wer ausgeloggt übt und sich dann einloggt, bringt diese Punkte in sein Konto (wie schon bisher: Fortschritt ohne Konto kommt ins erste Konto, das sich einloggt). Verworfen: alles stehen lassen und nur deutlich markieren — auf einem geteilten Gerät hilft das nicht, und „ausgeloggt, aber alles da“ bleibt ein seltsamer Zustand. **Dazu ein leerer Avatar:** Wer noch keinen ausgesucht hat, sieht im Konto und auf der Startseite statt des Mädchens mit langen Haaren eine Umrissfigur in einem gestrichelten Kreis, auf einem neuen Gerät wie nach dem Ausloggen. Der Willkommensbildschirm zeigt dann weiter das Mädchen aus dem App-Symbol (`APP_AVATAR`): ohne Figur wirkte er leer. Beim selben Test: **Einloggen nimmt eine Eingabe ohne „@“ immer als Benutzernamen**, auch wenn der Schalter „Ich habe keine E-Mail-Adresse“ aus ist (vorher kam „auth/invalid-email“); umgekehrt ging eine Adresse mit „@“ schon immer, auch mit Schalter. Beim Anlegen eines Kontos wird nicht geraten, weil „stefan“ auch eine vertippte Adresse sein kann; dort steht „Das ist keine E-Mail-Adresse. Hast du keine? Dann schalte „Ich habe keine E-Mail-Adresse“ ein.“ Der Hinweis unter „Anmeldung“ heißt jetzt „Mit einem Konto ist dein Fortschritt auf all deinen Geräten verfügbar. Üben kannst du aber auch ohne.“ — der alte klang, als bräuchte man kein Konto. Nach dem Ausloggen erscheint der Willkommensbildschirm jedes Mal wieder; das ist gewollt, er sagt dort, dass man ausgeloggt ist. Mit Schalter steht jetzt unter dem Feld „Benutzername“ „Nur kleine Buchstaben, Ziffern, Punkt und Bindestrich.“ und unter „Passwort“ „Schreib dir beides auf, damit du dich immer wieder einloggen kannst.“ — vorher stand beides als langer Block unter dem Schalter, an keinem Feld. Der alte Satz „Ohne E-Mail-Adresse lässt sich ein vergessenes Passwort nicht zurückholen“ ist weg: „Passwort vergessen?“ gibt es in der App auch mit E-Mail-Adresse noch nicht. **Keine Firebase-Codes mehr auf dem Bildschirm:** Jeder Fehler beim Anlegen und Einloggen hat einen deutschen Satz (Passwort zu kurz, Benutzername oder Adresse schon vergeben, keine gültige Adresse, zu viele Versuche, keine Verbindung, Konto gesperrt, sonst „Das hat nicht geklappt. Versuch es später noch einmal.“). Eingeloggt fällt die rote Zeile „Meldung: …“ weg; nur „Konto löschen“ sagt mehr, nämlich wenn Firebase ein frisches Einloggen verlangt. Die Codes gehen in die Konsole. Ein Konto mit Benutzernamen heißt auf der Karte „sofia.b“ statt „sofia.b@example.com“, und das Beispiel im Feld ist „sofia.b“. Wer schon einen hat, behält ihn; beim Zusammenführen schlägt ein Avatar keinen. Die Bestenliste bekommt dafür `"none"`, weil die Regeln dort eine Kennung verlangen und so nicht neu ausgeliefert werden müssen.

*Ebenfalls am 16. Dezember 2026 mit Ferdi, bei den letzten Testschritten:* **„Antworten“ statt „Fragen“** in der Bestenliste und im Verlauf. Gezählt wird jede Antwort, auch der zweite Versuch: Zehn Fragen mit drei Fehlern sind 13 Antworten. „13 Fragen“ stimmte nicht; nur jede Frage einmal zu zählen, hätte eine weitere Zahl im Protokoll gebraucht und für vergangene Tage nicht gegolten. Der **Gruppencode steht ohne Leerzeichen** („SM72X5“); wer eines eintippt, kommt trotzdem hinein. Auf dem Willkommensbildschirm stand noch „Freunden und Familie“, jetzt nur „Freunden“. Der Satz „Gib oben im Konto zuerst deinen Namen ein“ bleibt für 0.6.0; den Namen erst beim Beitreten abzufragen, ist damit vertagt.

Die **zweite Währung** gleichen Namens aus dem Plan oben (zum Ausgeben für Joker und Wetteinsätze) kommt mit diesem Schritt **nicht**: Ohne Joker und Wette gibt es nichts, wofür man sie ausgeben könnte. Damit die Wörter nicht durcheinandergeraten, heißen die Zuschläge in der App „Extrapunkte“.

**Erklärt wird alles in der App.** „So funktioniert’s“ bekommt einen Abschnitt „Punkte und Extrapunkte“ (wofür es wie viel gibt, wie oft, die Tagesobergrenze) und einen Abschnitt „Gruppe und Bestenliste“ (Code, die zwei Ansichten, warum „Insgesamt“ durch die Tage teilt, was die anderen von dir sehen). „Was bedeutet was?“ passt den Eintrag zu den Punkten an und bekommt einen für die Bestenliste. Dazu die Zeilen in `app/changes.js` und `CHANGELOG.md`.

**Was geteilt wird, und nur mit der eigenen Gruppe.** Nichts, solange man keiner Gruppe beigetreten ist. Danach ein Dokument `public/{uid}`:

`{ name, avatar, group, week, weekPoints, weekAnswered, totalPoints, firstDay, streak, updatedAt }`

- `name`: Vorname aus `settings.name`, höchstens 20 Zeichen; ohne Namen zeigt die Seite „Bestenliste“ einen Hinweis, statt beizutreten.
- `week`: der Montag der Woche als `"2026-12-07"`, im Datumsformat des Verlaufs. Ein Dokument mit älterer Woche zählt diese Woche als 0.
- `weekPoints`, `weekAnswered`: Summe der Protokolltage von Montag bis heute.
- `totalPoints`, `firstDay`: für „Insgesamt“; `firstDay` ist der früheste Tag im Protokoll.
- Geschrieben zusammen mit dem privaten Dokument (`pushNow` in `app/firebase.js`), nur solange `group` gesetzt ist. Gelöscht beim Verlassen der Gruppe und in `deleteAccount`, das bisher nur das private Dokument löscht.
- Nicht geteilt: Fehler, Antworten, Fragen, Lesezeichen, die Anmeldeadresse.

`codes/{code}` = `{ uid, kind: "group", createdAt }`, nur anlegen, nie ändern (die Regel steht schon). Die Bestenliste ist eine Abfrage `where("group", "==", code)`.

**Firestore-Regeln.** `public/{uid}` ist heute für **jedes** angemeldete Konto lesbar (`firestore.rules`, mit dem Vermerk, vor Fremden nachzuschärfen). Neu: lesen nur das eigene Dokument und die mit derselben Gruppe; schreiben und löschen nur das eigene; erlaubt nur die Felder oben, `name` als Text bis 20 Zeichen, `weekPoints` als ganze Zahl von 0 bis 7000 (sieben Tage zu je 1000), `group` nur ein Code, den es in `codes` gibt. Vor dem Ändern die **ausgelieferten** Regeln lesen (Firebase-MCP-Server, siehe `CLAUDE.md`), im Emulator prüfen, und die neuen Regeln **vor** der Fassung ausliefern: Alte Fassungen schreiben nach `public` nichts und merken davon nichts.

*Ausgeliefert am 11. Dezember 2026* aus dem Zweig `leaderboard`, nach 58 Prüfungen im Emulator (`tools/test-rules.mjs`, siehe `CLAUDE.md`). `codes` ist seither nur einzeln abrufbar, nicht mehr als Liste. Bis `leaderboard` zusammengeführt ist, liegt in `scaffold` und `main` noch die alte `firestore.rules`: **von dort keine Regeln ausliefern**, sonst sind die Gruppen-Regeln wieder weg.

**Mogeln.** Mehr als die Obergrenzen und die sichtbare Zahl der Antworten neben den Punkten gibt es in diesem Schritt nicht. Serverzeit und die Regel „Punkte steigen nur“ bleiben, wie oben beschrieben, für später.

**Aufbau im Code**, nach der Regel aus `CLAUDE.md` (Rechnen ohne DOM, Ansichten ohne Rechnen):

- `app/board.js`, ohne DOM: `weekStart(day)`, `weekTotals(log, today)`, `totals(log)`, `publicEntry(state, today)`, `rank(entries, { view, today })` für beide Ansichten mit geteilten Plätzen.
- Die Zuschläge dort, wo heute gepunktet wird: `scoreAnswer` in `app/state.js`, das Rundenende in `finish` (`app/run.js`), die Stufe in `answer` (`app/scheduler.js` liefert, ob Stufe 6 neu erreicht wurde; gezahlt wird in `state.js`). Die Zahlen als Konstanten neben `POINTS_FIRST_TRY`.
- Ansichten: das Blatt mit der Bestenliste, die Zeile auf der Startseite, die Seite „Bestenliste“ im Konto, das Anmeldeformular mit dem Schalter „Ich habe keine E-Mail-Adresse“. Alle Texte in `app/text.js`.
- Tests: `tools/test-board.mjs` (Woche über Monats- und Jahresgrenzen, Punkte pro Tag, die Sieben-Tage-Grenze, Gleichstand), die Zuschläge in `test-core.mjs` samt ihrer Begrenzungen, das Zusammenführen in `test-merge.mjs`. Neue Module in `PRECACHE` in `sw.js`.
- Prüfen im Browser mit zwei „Geräten“ (`localhost` und `127.0.0.1`, zwei Konten in einer Gruppe; anmelden muss Ferdi), bei 390×844 und 390×664.

**Fassung 0.5.0**: Neues für die Lernenden, also die mittlere Zahl. Regeln vorher ausliefern.

Ebenfalls festgelegt: Die Seite im Konto heißt „Bestenliste“, eine Gruppe hat keine Höchstzahl an Mitgliedern (es ist eine Familie), und „neu dabei“ galt für die ersten sieben Tage (am 11. Dezember ersetzt, siehe oben).

### Der nächste Schritt: Wochenziel, Joker und Serien-Abzeichen (0.7.0)

Ausgesucht und abgestimmt am 16. Dezember 2026 mit Ferdi, am selben Tag gebaut. Die drei hängen zusammen: **Das Wochenziel bringt Joker, Joker schützen die Serie, lange Serien bringen Abzeichen.**

**Joker werden verdient, nicht gekauft.** Für jedes erreichte Wochenziel gibt es einen. Kaufen bräuchte eine zweite Währung neben den Punkten, weil ausgegebene Punkte in der Bestenliste zurückwerfen würden; zwei Sorten Punkte verwirren Kinder, und es gäbe vorerst nur eine Sache zu kaufen.

- **Wochenziel.** An wie vielen Tagen der Woche man das Tagesziel erreichen will, 4 bis 7, Montag bis Sonntag wie die Bestenliste. Tage statt Runden (so stand es früher hier), weil auch die Serie Tage zählt und ein langer Sonntag keine Woche ersetzt. Alle beginnen mit 5 Tagen, ohne etwas einzustellen. Jede Änderung gilt ab dem nächsten Montag, nicht nur eine nach unten: eine Regel statt zwei. Ist das Ziel in der laufenden Woche nicht mehr zu schaffen, auch bei einem Start mitten in der Woche, sagt die Karte, dass am Montag eine neue beginnt.
- **Joker.** Höchstens 2 auf Vorrat, einer je verpasstem Tag, von selbst eingesetzt. Nur wenn sie für die ganze Lücke reichen; sonst endet die Serie und die Joker bleiben. Ein Joker gilt erst ab dem Tag, an dem er verdient wurde, er repariert nichts davor. Der gerettete Tag zählt nicht zur Serie und bringt keine Punkte, im Kalender steht dort ein Schild (siehe „Verlauf“). Gezählt wird ab der Woche, in der 0.7.0 zum ersten Mal geöffnet wird.
- **Bewusst streng:** Wer ein Ziel von 5 Tagen genau erreicht, verpasst zwei Tage und bekommt einen Joker, die Serie reißt also meistens. Sie bleibt für fast tägliches Üben; für 4 oder 5 Tage ist das Wochenziel die Belohnung.
- **Serien-Abzeichen.** Für 7, 30 und 100 Tage, für immer wie die Abzeichen der Lektionen. Frühere Serien zählen mit.
- **Verlauf.** Am 16. Dezember 2026 mit Ferdi neu gestaltet (Entwürfe mit Varianten: https://claude.ai/artifact/E8zFbDg6SnEEgXFgoBmSNF). Anlass: Abzeichen und Joker waren nur dazugestellt, und der Bildschirm zeigte bloß an. **Keine zwei Ansichten mehr:** Oben steht die Karte der Serie mit Flamme, den Jokern als zwei Spielkarten (ein Tipp erklärt sie) und den Abzeichen als Stationen auf einer Linie, auf der die laufende Serie vorrückt. Darunter diese Woche, ein Knopf klappt den Monat auf (Kalenderzeichen und Pfeil, ohne Wort). Jeder vergangene Tag lässt sich antippen, ein Kasten darunter sagt, was an ihm war; auch die Flagge einer Woche mit erreichtem Wochenziel. **Die Tage zeigen mehr:** Eine Serie ist ein durchgehendes Band, ein geretteter Tag trägt das Schild, ein Abzeichen sitzt an seinem Tag, und ein Tag unter dem Tagesziel ist so weit gefüllt wie seine Punkte. Flaggen gibt es erst ab der Woche, in der das Wochenziel eingeführt wurde. Der Name „Verlauf“ steht in der Zeile von „Zurück“ statt in einer eigenen, die nur Platz kostete. Tage, Punkte und längste Serie stehen groß in einer eigenen Karte, weil diese Zahlen motivieren. Die letzten Tage erscheinen nur, solange der Monat zugeklappt ist; die Liste der letzten 30 Tage ist entfallen, weil der Kalender jeden Tag zeigt. Verworfen: der Kalender zuerst, und die Serie als Weg aus Trittsteinen (mehr Arbeit, bei langen Serien viel Scrollen).
- **Startseite.** Wochenziel und Bestenliste stehen unter der Überschrift „Diese Woche“, gebaut wie die Karten des Tages (Zeichen links, Ring rechts), aber flacher: oben steht, was jetzt zu tun ist, darunter, wie die Woche läuft. Die Zeile auf der Bestenliste nennt den Abstand zum nächsten Platz statt einer Person („Noch 85 Punkte bis Platz 1“, als Erste „175 Punkte Vorsprung“), im selben Ton wie das Wochenziel; nur bei Gleichstand steht ein Name („Gleich viele Punkte wie Mia“). Das ersetzt die Zeile aus 0.6.0. Rechts steht groß der Platz und klein darunter die Größe der Gruppe („1.“, „von 3“), wo die anderen Karten ihren Ring haben, damit alle vier Texte auf einer Achse stehen. Die Bestenliste hat keinen Ring, weil „2/5“ darin wie Fortschritt aussähe. Zeichen des Wochenziels ist eine Zielflagge. Auf der Karte steht nur „Noch 4 Tage bis zum Ziel“; wie man Joker bekommt, steht im Verlauf, wohin ein Tipp auf die Karte führt, weil es auf der Karte lang war und sich jeden Tag wiederholte. Vor der ersten beantworteten Frage erscheint das Wochenziel nicht, damit ganz am Anfang nur „Starte hier“ dasteht.

**Joker werden nicht gespeichert, sondern aus dem Protokoll gelesen** (`app/streak.js`). Zwei Geräte ohne Verbindung können so keinen doppelt verdienen oder ausgeben. Der Preis: Kommt von einem anderen Gerät ein Tag nach, kann ein Joker rückwirkend eine andere Lücke füllen und die Serie kürzer werden, als ein Gerät sie vorher zeigte. Das ist selten und hingenommen. „Punkte auf null“ nimmt die Joker mit, Abzeichen und Wochenziel bleiben.

## Fragen stellen

In der Überschrift jedes Grundlagen-Schritts und jeder Übung sitzt ein kleines Fragezeichen. Ein Druck darauf öffnet ein Feld, die Frage geht ab und wird samt ihrem Ort gespeichert. Beantwortet wird sie vorerst persönlich.

**Zuerst nur das Stellen.** Das Fragezeichen steht neben dem Pfeil zum Ein- und Ausklappen, in einer Übung zusätzlich an jeder einzelnen Aufgabe. Es bleibt klein und zurückhaltend, damit es beim Üben nicht stört. Gespeichert wird:

| Feld | Inhalt |
| --- | --- |
| `von` | Kennung des Lernenden |
| `lektion` | Welche Lektion |
| `bereich` | Grundlagen-Schritt oder Übung, mit Nummer |
| `aufgabe` | Die konkrete Aufgabe, bei der die Frage entstand, falls aus einer Übung |
| `text` | Was der Lernende wissen will |
| `zeit` | Wann abgeschickt |
| `zustand` | offen oder erledigt |

Der Bezug kommt von selbst mit: Wer in Übung 5 an einer bestimmten Aufgabe hängt, schickt genau diese mit, ohne sie abzutippen. Das ist der eigentliche Wert gegenüber einer Nachricht per Messenger.

Unter „Meine Fragen“ sieht der Lernende seine eigenen Fragen nach Lektion gruppiert und hakt sie ab, sobald die Antwort da ist. Ohne Netz gestellte Fragen gehen raus, sobald wieder Netz da ist.

**Entschieden am 10. Dezember 2026 (0.4.0):** Über jeder Frage steht die Aufgabe, zu der sie geschrieben wurde — dafür speichert die Frage `itemKey`; ältere Fragen lesen ihn aus ihrer Kennung (`<itemKey>-<Zeit>`). Damit muss niemand zur Übung springen, um zu wissen, was gemeint war. Der Knopf daneben startete bis dahin eine ganze neue Runde der Übung, mit anderen Aufgaben, und führte danach zur Lektion statt zurück. Jetzt **übt er genau diese eine Aufgabe** und führt danach gleich zurück zu „Meine Fragen“ — ohne Rundenende, denn eine Aufgabe ist keine Runde. Nur ein neues Abzeichen oder das gerade erreichte Tagesziel bekommen ihren Bildschirm trotzdem. Dasselbe gilt unter „Vorgemerkt“: Neben jeder Frage steht ein Knopf, der nur sie übt und zur Liste zurückführt; auch die Runde aller vorgemerkten Fragen endet mit dem Weg zurück dorthin. Wie unter „Meine Fragen“ steht bei jeder vorgemerkten Frage der Tag, an dem sie vorgemerkt wurde (`changedAt` des Lesezeichens). Ein Tipp auf die Frage öffnet dieselbe Fläche wie beim Stellen, schon ausgefüllt: **ändern oder löschen**. Eine Änderung trägt `changedAt`; beim Abgleich gewinnt ein Löschen, sonst die spätere Fassung. Sobald es das Lehrer-Konto gibt, wird eine beantwortete Frage nicht mehr geändert, damit die Antwort zur Frage passt. Abhaken kommt mit den Antworten. Im Durchlauf leuchtet das Fragezeichen in der Arbeitsfarbe, wenn zu der Aufgabe schon eine Frage existiert, so wie das Lesezeichen anzeigt, dass die Aufgabe vorgemerkt ist — beide in derselben Farbe, weil beide nur sagen „hier hast du etwas“; das Gold bleibt für Gewonnenes; ein Tipp darauf öffnet dann die neueste dieser Fragen zum Ändern oder Löschen statt einer zweiten. **Fragen beim Lesen** sind gebaut: Das Fragezeichen steht neben „Verstanden“ im Fuß des Kapitels, der beim Lesen stehen bleibt — neben dem Knopf, nicht in einer eigenen Reihe darüber, weil die noch mehr Text verdecken würde (nicht in der Kapitel-Fläche über einer Runde, die hat ihr eigenes); die Frage speichert `chapterId` statt Übung und Aufgabe, und unter „Meine Fragen“ öffnet ein Buch-Knopf das Kapitel wieder. Ein Lesezeichen, dessen Frage inzwischen sicher ist, trägt unter „Vorgemerkt“ vor dem Satz einen grünen Haken (nur das Zeichen, kein Wort und kein Schild, damit die Zeile nie höher wird) — entfernt wird es nur von Hand, weil der Lernende es bewusst gesetzt hat.

**Später das Lehrer-Konto.** Ein Konto bekommt eine zusätzliche Rolle. Verbunden wird wie bei Freunden über einen Code, nur mit anderer Bedeutung: Der Lernende gibt den Code des Lehrers ein und gibt damit seine Fragen frei. Der Lehrer sieht eine Liste der offenen Fragen mit Lektion und Bereich daneben und schreibt eine Antwort, die beim Lernenden am Bereich erscheint.

Was das Lehrer-Konto nicht sieht: Fehlerzähler, Punkte, gegebene Antworten. Nur das, was der Lernende selbst abgeschickt hat.

Die Regeln dafür:

```
match /fragen/{id} {
  allow create: if request.auth != null && request.resource.data.von == request.auth.uid;
  allow read, update: if request.auth != null && resource.data.von == request.auth.uid;
}
```

Später kommt ein zweites Leserecht für die Kennung dazu, die der Lernende freigegeben hat.

Weil die Fragen von Anfang an in derselben Datenbank liegen, kostet das Lehrer-Konto später nur dieses Leserecht und eine Ansicht. Keine Umstellung, und keine alten Fragen, die umziehen müssten.

## Daten

Die Lektionen liegen als Dateien im Repo, der Fortschritt jeder Person in Firestore. Auf dem Gerät hält Firestore selbst eine vollständige Kopie, aus der die App auch ohne Netz antwortet.

**Lektionen** sind statisch. Je Lektion eine Datei mit Titel, Lernzielen, den Grundlagen und den Aufgaben-Pools, so wie die fertige Seite sie heute schon enthält. Sie enthalten keine Benutzerdaten und werden mit der App ausgeliefert.

**Benutzerdaten** stehen unter einer Kennung, die Firebase beim Registrieren vergibt:

| Pfad | Inhalt |
| --- | --- |
| `users/{uid}` | Name, E-Mail, Datum der Registrierung, Wochenziel, eigener Freunde-Code, Version der Datenstruktur |
| `users/{uid}/lektionen/{lektionId}` | Je Frage die Zähler und die Stufe, dazu Punkte, Abzeichen, Schwierigkeit je Bereich und Vormerkungen |
| `users/{uid}/statistik/gesamt` | Punkte insgesamt, Tagesserie, letzter geübter Tag, Bonuspunkte, Joker |
| `oeffentlich/{uid}` | Vorname, Punkte der Woche, Serie, Abzeichen — was Freunde sehen |
| `codes/{code}` | Verweist auf die Kennung, damit ein eingegebener Code gefunden wird |
| `anfragen/{id}` | Offene Freundschaftsanfragen, bis die Gegenseite zustimmt |
| `stups/{id}` | Eingegangene Anstupser, bis sie beim Öffnen gezeigt wurden |
| `fragen/{id}` | Gestellte Fragen mit Lektion, Bereich, Text und Zustand |
| `wetten/{id}` | Wochenwetten mit Einsatz, Zielen, Zustand und Ausgang |

Ein Dokument je Lektion statt eines großen: So wird beim Üben nur geschrieben, was sich wirklich geändert hat, und die Grenze von 256 KB je Dokument bleibt weit entfernt.

**Die Sicherheitsregeln** liegen auf dem Server und sind der Grund, warum der Firebase-Schlüssel offen in der App stehen darf:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Für die Freunde kommen drei weitere Regeln dazu. Die genaue Fassung schreiben wir im Freunde-Schritt, weil dort auch die Prüfung gehört, dass ein Stups nur von einem verbundenen Freund kommt:

```
match /oeffentlich/{uid} {
  allow read: if request.auth != null;
  allow write: if request.auth != null && request.auth.uid == uid;
}
match /codes/{code} {
  allow read: if request.auth != null;
  allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
}
match /stups/{id} {
  allow create: if request.auth != null && request.resource.data.von == request.auth.uid;
  allow read, delete: if request.auth != null && resource.data.an == request.auth.uid;
}
```

Ein Anstupser geht also nicht in den privaten Bereich des Freundes, sondern in ein eigenes Postfach. Das ist der Grund für die vierte Zeile in der Tabelle oben.

Niemand kommt an die Daten einer anderen Person, auch nicht über eine veränderte App: Die Prüfung passiert bei Firebase, nicht im Browser.

Die Sicherung als Datei ist mit 0.4.0 weggefallen (entschieden am 10. Dezember 2026). Sie konnte nur speichern, nicht wieder einlesen: Für Lernende war sie eine Datei, mit der sich nichts anfangen ließ. Was sie absichern sollte — gelöschter Browserspeicher, ein neues Handy —, deckt das Konto ab. Wer ohne Konto übt, ist am ehesten durch `navigator.storage.persist()` zu schützen (siehe „Stand“). An die Daten selbst kommt Ferdi über die Firebase-Konsole und den Firebase-MCP-Server.

### Wenn sich die Struktur ändert

In der Testphase wird sich an der Struktur etwas ändern. Darauf ist der Aufbau vorbereitet.

Der häufigste Fall kostet nichts: Firestore hat kein festes Schema, ein neues Feld braucht keine Migration. Alte Dokumente haben es einfach nicht, und die App behandelt einen fehlenden Wert als Standardwert. Nur Umbenennen, Verschieben oder eine geänderte Bedeutung erfordert, vorhandene Daten anzufassen.

Dafür trägt jedes Benutzerdokument eine **Version der Datenstruktur**. Beim Öffnen sieht die App eine ältere Fassung, rechnet die eigenen Daten um und schreibt sie mit der neuen Nummer zurück. Kein Skript, keine Ausfallzeit, und es funktioniert auch, wenn jemand die App erst Wochen später wieder öffnet. Für größere Umstellungen kommt stattdessen ein einmaliges Skript mit dem Admin-SDK zum Einsatz, das alles liest, umbaut und zurückschreibt.

Zugriff auf die Daten besteht jederzeit über die Firebase-Konsole und über dieses Skript. Googles eingebauter Export fällt aus, solange das Projekt im kostenlosen Tarif läuft — er setzt den Blaze-Tarif voraus. Eine Sicherung vor einem Umbau ist deshalb ebenfalls ein kleines Skript, das alles in eine JSON-Datei zieht.

Der Vollständigkeit halber: Solange nur wenige Tage Fortschritt bestehen, ist Löschen und Neuanfangen die schnellere Antwort. Eine Migration lohnt erst, wenn wirklich Wochen darin stecken.

Der Schlüssel für das Admin-SDK gehört niemals ins Repo und niemals in die App. Er liegt nur auf dem Rechner, auf dem das Skript läuft.

## Das Repo

Reine Dateien, kein Bauschritt. GitHub Pages liefert den Ordner so aus, wie er im Repo liegt, und Firebase kommt als Modul direkt von Google dazu. Damit gibt es nichts, was vor einer Veröffentlichung erst übersetzt werden muss.

```
index.html               Einstieg, lädt die App
manifest.webmanifest     Name, Icon, Farben: macht die App installierbar
sw.js                    Service Worker, legt alle Dateien für offline ab
app/
  start.js               Übersicht über alle Lektionen
  lektion.js             Eine Lektion anzeigen
  uebungen.js            Die Übungs-Engine der fertigen Seite
  konto.js               Registrieren, anmelden, abmelden
  speicher.js            Fortschritt lesen und schreiben
  firebase.js            Zugangsdaten und Start von Firebase
  punkte.js              Punkte, Serie, Abzeichen, Wochenziel
  wiederholung.js        Stufen, Fehlerzähler, Auswahl einer Runde
  freunde.js             Code, Bestenliste, Stups
stil/
  app.css                Das gesamte Aussehen
lektionen/
  index.json             Liste aller Lektionen, in der Reihenfolge der Übersicht
  verben-praepositionen.js
  zweiteilige-praepositionen.js
  FORMAT.md              Das Format einer Lektionsdatei: für App, Skill und Prüfskript
werkzeug/
  pruefe.mjs             Prüft eine Lektionsdatei vor dem Commit
icons/
  icon-192.png  icon-512.png
PLAN.md                  Dieser Plan
CLAUDE.md                Festlegungen für künftige Sitzungen in Claude Code
```

Der Abgleich steckt allein in `speicher.js`. Wenn Firebase später durch etwas anderes ersetzt werden soll, ist das die einzige Datei, die sich ändert.

Eine Lektionsdatei bestimmt selbst, wie viele Grundlagen-Schritte und wie viele Übungen sie hat und welchen Schwierigkeitsgrad jeder Bereich zu Beginn trägt. Nichts in der App setzt eine feste Zahl voraus — die erste Lektion hat acht und acht, die nächste darf drei und zwölf haben.

Name und Icon stehen allein im Manifest und in zwei PNG-Dateien. Sie lassen sich jederzeit tauschen; vorerst steht dort der Arbeitstitel „Sofia lernt Deutsch“. Bei einer bereits installierten App zieht Android die Änderung erst nach ein paar Tagen nach; Neuinstallieren wirkt sofort. Die Dateinamen der Icons bekommen eine Versionsnummer, damit der Zwischenspeicher nicht das alte Bild festhält.

Nicht beliebig änderbar ist dagegen die **Adresse**: Der Repo-Name bestimmt die URL, und die installierte App hängt daran. Eine spätere Umbenennung würde eine Neuinstallation erzwingen und den lokalen Stand auf dem Gerät verwerfen — der Stand im Konto bliebe erhalten. Deshalb heißt das Repo neutral language-app. Der Name passt auch, wenn die App später anders heißt oder eine zweite Sprache dazukommt, und eine eigene Domain ließe sich jederzeit darüberlegen.

Eine neue Lektion kommt so dazu:

1. Du schickst mir das PDF.
2. Ich lege `lektionen/<name>.js` an, nach dem Format, das FORMAT.md und eine vorhandene Lektionsdatei im Repo vorgeben.
3. Ein Eintrag in `lektionen/index.json` mit Titel, Niveau und Reihenfolge.
4. Das Prüfskript aus dem Repo läuft durch: Kennungen eindeutig, Pools groß genug, Satzbau-Lösungen vollständig, Verweise auf vorhandene Grundlagen-Schritte.
5. Commit. GitHub Pages veröffentlicht, die App holt sich die Lektion beim nächsten Start.

Der Fortschritt bleibt dabei unberührt, weil er unter der Kennung der Lektion gespeichert ist und nicht unter ihrer Position in der Liste.

**Der Skill.** Aus einem PDF entsteht die Lektion mit dem Skill `deutschlektion-zu-lernseite`. Heute erzeugt er eine eigenständige HTML-Seite, mit Engine, Aussehen und Bedienung darin. Sobald die App steht, erzeugt er nur noch die Lektionsdatei — alles andere kommt aus der App.

Damit er nicht bei jeder Formatsänderung nachgezogen werden muss, trägt er das Format nicht in sich: Er liest es bei jedem Lauf aus dem Repo und prüft sein Ergebnis mit dem Prüfskript von dort. Im Skill bleibt, was sich nicht ändert — wie man ein PDF vollständig ausliest, wie die Grundlagen für Anfänger aufgebaut werden, wie groß die Pools sein müssen, welche sprachlichen Fallen es gibt, und dass am Ende ein unabhängiges Review steht. Umgeschrieben wird er nach Schritt 3, wenn sich das Format bewährt hat; bis dahin bleibt er, wie er ist.

Eine Lektion anlegen muss **jede** Sitzung können: eine frische ebenso wie eine in Claude Code. Der Skill darf dafür nichts voraussetzen, was nur in einem Chat steht. Heute verweist er auf die Musterseite als Artifact und kopiert deren Engine — genau diese Stelle muss weg. Danach liegt alles, was er braucht, im Repo: das Format, das Prüfskript und eine fertige Lektion als Beispiel.

Lektionsdateien liegen im Repo, nicht in der Datenbank. Eine Formatsänderung ändert sie mit, es gibt also nichts zu migrieren. Nur eines darf sich nie ändern: die Kennungen der Aufgaben, denn an ihnen hängt der Fortschritt.

## Wo gearbeitet wird

Zwei Orte, getrennt nach Art der Arbeit.

- **Auf claude.ai:** die Entwurfsfläche und die Lektionsinhalte aus den PDFs. Bis zum 1. Dezember lag hier auch dieser Plan, als Dokument; es ist archiviert.
- **In Claude Code, im ausgecheckten Repo:** der Code der App und dieser Plan — schreiben, ausführen, prüfen, committen.

Damit eine frische Sitzung nicht bei null beginnt, liegen `PLAN.md` und `CLAUDE.md` im Repo:

- `PLAN.md` — dieser Plan. Er wird direkt hier geändert, und eine Entscheidung kommt im selben Zug hinein. Der Abschnitt „Stand“ sagt der nächsten Sitzung, was schon erledigt ist.
- `design/*.html` — die Entwürfe von der Entwurfsfläche, als lesbares HTML. Eine Code-Sitzung kann Maße, Farben und Abstände direkt daraus nehmen. Das ist eine Ausfuhr: Original bleibt die Entwurfsfläche, an der Ausfuhr wird nicht von Hand geändert.
- `CLAUDE.md` — die Festlegungen, wo die Originale liegen, und was nie verändert wird: die Kennungen der Aufgaben.

## Vokabellisten

Sofia lernt nebenher Vokabeln und möchte ihre Wörter in den Grammatikaufgaben wiederfinden, damit beides in einem Durchgang geübt wird. Das trifft nicht die App zur Laufzeit, sondern das **Schreiben** einer Lektion: Das Skill bekommt die Liste dazu und wählt die Beispielsätze bevorzugt mit ihren Wörtern.

Zwei Dinge müssen dafür gespeichert sein, nicht nur die Liste selbst:

1. **Die Liste**, als eigene Datei neben den Lektionen. Dieselbe Regel wie dort: ein Schlüssel je Wort, und der ändert sich nie.
2. **Welches Wort schon wo vorkam.** Ohne das greift die nächste Lektion wieder zu denselben zehn Wörtern, und der Rest der Liste wird nie geübt.

Das Zweite lässt sich ableiten statt pflegen: Beim Bauen des Lektionsindex kann der Aufgabentext gegen die Liste geprüft und die Abdeckung mitgeschrieben werden. Dann gibt es keine zweite Wahrheit, die auseinanderlaufen kann.

Offen, bevor das gebaut wird:

- Was eine Zeile der Liste enthält. Nur das Wort, oder Artikel und Übersetzung dazu?
- Ob Vokabeln auch **eigene** Übungen bekommen oder ausschließlich als Material in den Grammatikaufgaben auftauchen. Sofias Wunsch ist das Zweite; das Erste wäre eine andere Art von Übung und ein eigener Aufgabentyp.
- Was passiert, wenn ein Wort grammatisch nicht in die Lektion passt. Ein Verb ohne feste Präposition hat in einer Präpositionenlektion keinen Platz, und erzwungene Beispielsätze sind schlechter als gute ohne das Wort.

**Stand 12. Dezember 2026: Die Liste ist da.** Sofias Anki-Stapel „B1 Wortliste
DTZ Goethe v2“, als Textdatei exportiert: 1.286 Wörter mit Artikel, Plural,
englischer Bedeutung und Beispielsätzen. Er liegt nur auf Ferdis Rechner in
`wordlist/` und ist von git ausgenommen: Die Wortauswahl stammt aus den
Goethe-Listen, die urheberrechtlich geschützt sind. `tools/wordlist.mjs`
liest ihn ein und sucht darin.

Geklärt am 13. Dezember 2026 (Seite des Stapels auf AnkiWeb, Nr. 1623328643):
Wörter und deutsche Beispielsätze stammen unverändert aus der Goethe-PDF
„DTZ B1 Wortliste“, die englischen Bedeutungen und Übersetzungen hat der
Bearbeiter des Stapels überarbeitet. Eine Lizenz nennt die Seite nicht. Darum
bleibt es dabei: keine Sätze aus dem Stapel, weder deutsch noch englisch.
Einzelne englische Wörter wie „dessert“ sind keine Übernahme eines Werks; 133
der 389 Bedeutungen in den Übungen sind ein einzelnes Wort wie im Stapel, vier
mehrteilige Bedeutungen stimmen mit ihm überein.

Entschieden:

- **Die Liste wählt die Wörter, die Sätze schreiben wir selbst.** Sätze aus dem
  Stapel werden nicht übernommen, solange seine Bedingungen nicht geklärt sind.
- **Die Grundlagen bleiben bei leichten, bekannten Wörtern** (Tisch, Bus,
  Freund), damit die Grammatik an Bekanntem gelernt wird. Wo es sich natürlich
  ergibt, darf ein Wort von der Liste vorkommen.
- **Die Übungen werden mit ihren Wörtern neu geschrieben**, ein Listenwort je
  Satz, erst wenn die Grundlagen einer Lektion durchgesehen sind. Bisher hat nur
  Sofia die App benutzt, darum dürfen die alten Fragen ganz verschwinden. Die
  neuen Fragen bekommen neue Schlüssel; alte Schlüssel werden nie wiederverwendet.
  Ihre Punkte können bei Bedarf zurückgesetzt werden.
- **Englische Bedeutung des Listenworts** (13. Dezember 2026). Jede neue Frage
  nennt ihr Listenwort mit seiner englischen Bedeutung. In der Übung lässt sich
  das Wort antippen und zeigt sie, zum Beispiel *abhängen von* → „to depend
  on“. Nur das eine Wort, nicht der ganze Satz: Eine Übersetzung des Satzes
  verriete oft die Antwort. Eingeschaltet wird es im Konto, ausgeschaltet ist es
  von Anfang an, weil die anderen Testerinnen und Tester deutschsprachige Kinder
  sind. Sollten die Bedingungen des Stapels dagegen sprechen, wird es wieder
  abgeschaltet.
- **Abdeckung** (13. Dezember 2026). Welches Wort wie oft vorkommt, zählt
  `tools/wordlist.mjs coverage` aus den Lektionsdateien, über das Listenwort
  jeder Frage. `suggest` nennt beim Schreiben die passenden, bisher seltenen
  Wörter. Beides bleibt auf Ferdis Rechner wie die Liste selbst.

### Vorlesen

Ein Vokabeltrainer steht und fällt mit der Aussprache, also gehört ein Lautsprecher-Knopf dazu. Dafür gibt es zwei Wege, und der billige ist einen Versuch wert, bevor der teure gebaut wird.

**Die eingebaute Sprachausgabe** (`speechSynthesis`) kostet nichts, braucht kein Netz und keine Bibliothek, etwa zwanzig Zeilen. Drei Dinge sind dabei zu beachten: Die erste Ausgabe muss auf iOS aus einer echten Berührung kommen, nicht von selbst. Die Stimme wird ausdrücklich auf `de-DE` gesetzt — sonst liest womöglich eine englische Stimme deutsche Wörter, was schlimmer ist als gar nichts. Und welche Stimmen vorhanden sind, hängt am Gerät: Gibt es keine deutsche, verschwindet der Knopf, statt ins Leere zu drücken.

**Audiodateien** sind der sichere Weg: einmal beim Schreiben der Lektion erzeugt und ins Repo gelegt. Immer dieselbe Aussprache, offline, auf jedem Gerät gleich. Bei ein paar hundert Wörtern wenige Megabyte. Teurer im Aufwand und ein Schritt mehr in der Werkzeugkette.

Was zuerst zu klären ist: ob die eingebauten Stimmen auf Sofias Gerät taugen. Eine kleine Testseite mit einem Knopf beantwortet das in fünf Minuten und erspart die Spekulation.

## Schritte

Du richtest einmalig zwei Dienste ein, danach baue ich in sechs Schritten. Jeder Schritt endet mit etwas, das du anfassen kannst — kein Schritt braucht den nächsten, um brauchbar zu sein.

```mermaid
flowchart TD
  s1["1 · Einrichten — Du<br/>Repo anlegen, Pages einschalten, Firebase-Projekt erstellen, Zugangsdaten schicken"]
  s2["2 · Gerüst und Lesen — Claude<br/>Lektionsliste, Lektionsseite, Grundlagen, noch ohne Üben und ohne Konto"]
  s3["3 · Der Durchlauf — Claude<br/>Übungsliste, Fokus-Modus für alle Aufgabenarten, Rundenende"]
  s4["4 · Tagesrunde und Portionen — Claude<br/>Wiederholen über alle Lektionen, gelesene Schritte, Vorwärtskante"]
  s5["5 · Konto und Abgleich — Claude<br/>Anmeldung mit E-Mail und Passwort, Fortschritt und Fragen über Geräte hinweg"]
  s6["6 · Installierbar und offline — Claude<br/>Manifest, Service Worker und Icons"]
  s7["7 · Gamification und Freunde — Du und Claude<br/>Punkte, Abzeichen, Freunde-Code, Bestenliste, Wochenwette"]
  s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7
```

Für Schritt 1 brauche ich von dir zwei Dinge: die Adresse des Repos und die Firebase-Zugangsdaten aus der Projektkonsole. Letztere sind sechs Zeilen, die Firebase dir beim Anlegen einer Web-App anzeigt. Sie dürfen offen im Code stehen, weil die Sicherheitsregeln auf dem Server entscheiden.

Ich schreibe dir vor Schritt 1 eine Anleitung mit den Klicks in der Firebase-Konsole, wenn du sie brauchst.

## Weitere Festlegungen

**Wie der Fortschritt gemessen wird.** Der Balken einer Lektion hat **zwei Schichten über denselben Fragen**: blass, wie viele der Fragen mindestens einmal beantwortet wurden, kräftig, wie viele davon sitzen. Beide zählen über **alle** Fragen der Lektion, nicht nur über die begonnenen — sonst könnte der Balken sinken, sobald eine Übung dazukommt — und über denselben Nenner, damit die kräftige Schicht die blasse nie überholen kann. Die Prozentzahl daneben ist die kräftige Schicht.

Zwei Schichten sind nötig, weil eine einzelne eine Woche lang auf null stünde: Eine Frage gilt ab Stufe 4 als sicher, und die Abstände 1, 2, 4, 7 bedeuten, dass sie frühestens am achten Tag dort ankommt. Wer viel übt, sähe sonst tagelang keine Bewegung. Die blasse Schicht bewegt sich ab der ersten Antwort.

Die Rundengröße bleibt die Untergrenze des Nenners auf der Ebene **einer Übung** (`exerciseStatus.share`) — eine sichere Frage von fünfundzwanzig darf nicht als fertige Übung erscheinen. Davon getrennt steht, was heute zu wiederholen ist: Das ist das Tagespensum und kein Fortschritt. Beide tragen deshalb immer ein Wort.

**Vormerken.** Ein Lesezeichen an **einer Frage**, von Hand gesetzt mit dem Lesezeichen im Durchlauf. Die vorgemerkten Fragen einer Lektion stehen auf der Lektionsseite unter „Vorgemerkt“, neben „Meine Fragen“, mit einem Knopf, der sie alle als eine Runde stellt, fällig oder nicht. Der Stufenplan entscheidet sonst allein, was wann zurückkommt; Vormerken ist der Handgriff für das, was er nicht wissen kann — „die geht immer wieder schief“.

Entschieden am 10. Dezember 2026 nach der ersten Rückmeldung: Bis 0.3.1 merkte das Lesezeichen die ganze Übung vor, die Testerin hatte die Frage gemeint und fand sie danach nicht wieder. Darum gibt es **kein Lesezeichen an Übungen** mehr, auch keine Markierung in der Übungsliste: ein Symbol, eine Bedeutung. Die Liste im Konto ist weg, weil man eine Frage dort sucht, wo man sie geübt hat. Ein Datum, an dem die Frage wiederkommen soll, gibt es nicht: verworfen am 10. Dezember 2026, weil der Stufenplan entscheidet, wann etwas wiederkommt, und „Vorgemerkte üben“ es jederzeit holt. Gespeichert wird in `reminders` unter `<Lektion>:<Frage-key>`; alte Einträge `<Lektion>:<Übung>` bleiben im Speicher und im Abgleich, passen aber zu keiner Frage und erscheinen nirgends.

**Kapitel vormerken.** Entschieden am 13. Dezember 2026: Auch ein **Kapitel** lässt sich vormerken, mit demselben Lesezeichen, unten im Kapitel vor dem Fragezeichen und „Verstanden“, in derselben Reihenfolge wie die Knöpfe im Durchlauf. Der Knopf „Verstanden · Kapitel 3“ wird dadurch schmaler: Bei 390 px passt er mit normaler Schrift genau, bei größerer Handyschrift fällt „· Kapitel 3“ weg, statt umzubrechen (siehe 0.4.3). Gedacht für ein Kapitel, das gelesen und im Großen verstanden ist, zu dem man aber zurückkommen will. Die vorgemerkten Kapitel stehen unter „Vorgemerkt“ über den Fragen; sind beide da, tragen die Gruppen die Überschriften „Kapitel“ und „Fragen“. „Vorgemerkte üben“ stellt weiter nur die Fragen. Ein Kapitel öffnet sich von dort mit „Zu Vorgemerkt“ als großem Knopf; der Haken „Verstanden“ wird dort nicht gesetzt. **Jede Kapitelseite hat unten Lesezeichen und Fragezeichen**, ob aus den Grundlagen, aus „Vorgemerkt“ oder aus „Meine Fragen“ geöffnet; nur der große Knopf und der Weg zurück hängen davon ab, woher man kommt („Verstanden · Kapitel 3“, „Zu Vorgemerkt“, „Zu meinen Fragen“). Aus „Meine Fragen“ öffnet das Fragezeichen genau die Frage, von der man kam. Das Fragezeichen-Blatt schließt zurück auf dieselbe Kapitelseite, der Weg zurück bleibt also erhalten. Gespeichert wird ebenfalls in `reminders`, unter `<Lektion>:chapter:<Kapitel-id>`, damit kein Frage-key und keine Übungs-id je denselben Schlüssel ergibt; Abgleich wie bei Fragen. Damit sind **Kapitel-ids so dauerhaft wie Frage-keys** — das waren sie über `chaptersRead` schon vorher, jetzt steht es in `lessons/FORMAT.md`. Im Kapitel als Blatt über einer Frage (Nachschlagen während einer Runde) gibt es das Lesezeichen nicht.

**Sprache.** Die App bleibt vorerst deutsch. Vorbereitet wird sie trotzdem: Jeder Text der Oberfläche steht in einer einzigen Datei und nie im Markup, dann ist eine zweite Sprache eine zweite Datei. Nicht übersetzt werden die Lektionen selbst — Grundlagen und Aufgaben sind der Lernstoff.

**Verlauf.** Ein eigener Bildschirm, der zeigt, an welchen Tagen geübt wurde, mit Kalender für den Blick und den einzelnen Tagen fürs Nachlesen (seit 0.7.0 in einer Ansicht, siehe „Der nächste Schritt“). Der Bildschirm kommt spät, das **Tagesprotokoll muss aber von Anfang an mitlaufen**: Ein Kalender lässt sich nicht rückwirkend füllen. Je Tag genügen Datum, Zahl der Fragen, davon richtig, Punkte, berührte Lektionen und neue Abzeichen — ein Dokument je Monat, damit der Abgleich klein bleibt. Der Kalender zeigt die geübten Tage und macht aus Lücken keinen Vorwurf.

**Erklären.** Kein Bilderbuch beim ersten Start — da tippt jeder durch, um endlich in die App zu kommen. Stattdessen dreierlei: Nach der Anmeldung zwei, drei Sätze über die Form der App, dass es zwei Wege gibt und nichts freigeschaltet werden muss. Beim ersten Benutzen eines Symbols einmalig eine Zeile darunter, was es tut. Und im Konto eine Seite „Was bedeutet was?“ mit allen Symbolen, Abzeichen und Begriffen — die liest niemand vorher, aber genau dort sucht man später.

**Das Aussehen.** Gewählt ist die Richtung „Flächen“: weicher, neutraler Dunkelgrund statt kaltem Blauschwarz, Trennung durch Helligkeit statt durch sichtbare Ränder, große Radien, dezente Verläufe. Dazu **eine Arbeitsfarbe** für alles Aktive — Fortschritt, Hauptknöpfe, laufende Runde — und **eine seltene Schaufarbe**, die nur in Belohnungsmomenten auftaucht: beste Runde, neues Abzeichen, geknackte Serie. Etwa einmal je Sitzung, und genau darum wirkt sie. Keine Reiterleiste: Verlauf und Konto sitzen oben rechts, weil ein ständig mitlaufender Balken fünfzig Pixel für Wege kostet, die man selten geht. Gelesen wird weiter in Atkinson Hyperlegible; die Anzeigeschrift darf wechseln.

Die Arbeitsfarbe heißt dabei nicht „Üben“, sondern **„das ist jetzt dran“**. In einer frisch begonnenen Lektion liegt sie deshalb auf den Grundlagen — zu üben gibt es dort noch nichts — und wandert auf Üben, sobald gelesen wurde und Fragen fällig sind. Die **Reihenfolge der beiden Knöpfe bleibt dabei fest**: Die Position lernt der Daumen, die Farbe liest das Auge. Üben steht unten, weil die untere Karte auf einem Handy im Daumenbereich liegt und täglich angetippt wird.

**Kurztitel.** Lektionen und Übungen können einen zweiten, kürzeren Namen tragen, den Listen und Kacheln zeigen, während der volle Titel auf der Lektionsseite und im Kopf der Übung steht. Eingetragen wird er **nur dort, wo der volle Titel nicht in eine Zeile passt** — bei der ersten Lektion betrifft das vier von acht Übungen. Fehlt er, nimmt die App den vollen Titel. Gekürzt wird von Hand beim Umwandeln des PDFs, mit Rücksicht auf den Sinn: „Artikel nach der Präposition“, nicht „Artikel danach“.

**Die Technik.** Einfaches HTML, CSS und JavaScript, **ohne Bibliothek und ohne Bauschritt**. Eine Komponentensammlung wie shadcn brächte React, Tailwind und ein Bündel npm-Pakete für zwei Bauteile, die wir daraus übernähmen. Vor allem aber ist Animation keine Frage der Bibliothek: Ein Ring, der sich füllt, eine Zahl, die hochzählt, eine Fläche, die hereinfährt — das sind wenige Zeilen CSS, und für Übergänge zwischen Bildschirmen gibt es die View-Transitions-Schnittstelle. Ohne Bauschritt ist eine Änderung eine geänderte Datei, die man hochschiebt; mit Bauschritt ist sie in zwei Jahren erst einmal ein Abend mit kaputten Abhängigkeiten.

Umkehrbar bleibt das unter einer Bedingung, und die ist bindend: **Stufenplan, Datenhaltung und Abgleich liegen in eigenen Dateien, strikt getrennt von allem, was Bildschirme zeichnet.** Dann ist ein späterer Umzug auf React ein Umschreiben der Ansichten, während das Herz der App unangetastet bleibt.

**Sprache der Entwicklung: Englisch.** Code, Bezeichner, Kommentare, Dateinamen und Commit-Nachrichten. Das gilt ausdrücklich auch für die **Feldnamen in den Daten** — `title` statt `titel`, `dueAt` statt `faellig` — weil diese Namen in Firestore und im gespeicherten Fortschritt landen und ein späteres Umbenennen eine Migration erzwingt. Deutsch bleiben die Oberfläche der App und selbstverständlich die Lektionsinhalte.

**Veröffentlichen.** GitHub Pages liefert den Zweig `main`. Gearbeitet wird auf `scaffold`; sichtbar wird eine Änderung erst nach dem Zusammenführen. Mit dem ersten Service Worker ändert sich dabei etwas Grundsätzliches: Bis dahin ist eine misslungene Veröffentlichung ein Neuladen entfernt, danach nicht mehr — ein Browser, der eine kaputte Hülle zwischengespeichert hat, liefert sie weiter, auch wenn der Fehler längst behoben ist. Deshalb trägt der Service Worker von Anfang an einen **Notausstieg**: eine kleine Datei, die er beim Aktivieren liest und die ihn alle Zwischenspeicher löschen und sich abmelden lässt. Reihenfolge deshalb: erst lokal fertig und geprüft, dann zusammenführen, dann die installierte App von der echten Adresse aus noch einmal durchspielen.

**Neue Fassungen.** Die App sagt Bescheid, wenn eine neue Fassung bereitliegt, und lädt sie **nur auf Tippen** nach. Von selbst zu wechseln hieße, einer laufenden Seite eine Mischung aus alten und neuen Modulen unterzuschieben. Die Mitteilung ist eine leise Zeile auf der Startseite, im Ton von „Nichts zu wiederholen" — keine schwebende Leiste, und während einer Übung gar nichts: Auf diesem Bildschirm darf sich unter dem Daumen nichts verschieben.

**Das App-Symbol.** Zwei Dateien, nicht eine. Das normale Symbol behält seine runden Ecken. Das **maskierbare** hat keine: Dort füllt der Hintergrund das Quadrat randlos, und alles Gezeichnete bleibt in den mittleren 80 Prozent, weil jeder Launcher seine eigene Maske darüberlegt und den Rest wegschneidet. Weiter gilt: lesbar bei 48 px, eigener deckender Hintergrund (nichts Transparentes), weder fast schwarz noch weiß, keine Buchstaben, und nicht in der Akzentfarbe — die darf Sofia ändern, das Symbol ist fest. Gewählt ist `girl-long-hair`, dieselbe Figur wie der Standard-Avatar; der Hintergrund wird dafür eingebacken, weil die Avatar-PNGs freigestellt sind. Für die maskierbare Fassung geht die Figur auf rund 80 Prozent zurück, sonst schneidet der Launcher Daumen und Haar ab.

**Avatare.** Eine Auswahl, die man im Konto für sich aussucht, zusammen mit dem Namen und über der Farbwahl: Name und Bild sind beide „wer ich bin“, die Akzentfarbe ist eine Vorliebe. Ihr zweiter Zweck kommt später — in der Bestenliste unter Freunden muss man Leute auseinanderhalten können.

Die Bilder sind mit Gemini für dieses Projekt erzeugt und liegen als PNG in `images/avatars/` (ein lizenzierter Satz wurde vorher versucht und wieder entfernt: Die freie Lizenz verlangte sichtbare Namensnennung und verbot, die Dateien zum Herunterladen anzubieten — ein öffentliches Repo tut genau das. Weitere Bilder werden deshalb für dieses Projekt erzeugt oder gezeichnet, nicht heruntergeladen). Sie sind freigestellt, ohne Hintergrund.

- **Der farbige Kreis liegt dahinter, in CSS**, nicht im Bild. Jeder Avatar bekommt seine eigene feste Farbe — nicht die Akzentfarbe: die bedeutet in dieser App „das ist jetzt dran“ und verlöre das als Dekoration, und alle Avatare sähen gleich aus.
- **Kein Hintergrund.** Die Bögen hatten hinter jeder Figur einen farbigen Kreis; er ist entfernt und bleibt es. Bei 96 px wirkt er absichtsvoll, aber in den Größen, in denen ein Avatar wirklich vorkommt — 32 bis 48 px —, bleiben davon nur dünne Sicheln neben dem Kopf, und die lesen sich als Darstellungsfehler. Freigestellt stehen die Figuren klar auf dem dunklen Grund, ihre Konturen tragen sie. Zweiter Grund: 22 eigene Hintergrundfarben hätten sich durch die Hintertür in ein Farbsystem geschoben, das bewusst mit einer Arbeitsfarbe und einer seltenen Belohnungsfarbe auskommt. Damit entfällt auch jede Geometriefrage — ein Avatar ist ein fertiges Bild, das die Oberfläche nur noch platziert und niemals beschneidet.
- **Die Kennungen sind die Dateinamen und für immer**, aus demselben Grund wie bei den Fragen: Die Wahl wird gespeichert und abgeglichen, eine Umbenennung verliert sie stillschweigend.
- **Unterscheidbar im Kleinen**, bei 32 bis 40 px, in der Form und nicht nur in der Farbe. Geprüft: Bei 32 px bleibt ein Gesicht auf farbigem Kreis lesbar.
- **Keine Verwechslung mit den Abzeichen**, die runde Medaillen in Bronze, Silber und Gold sind.

`girl-long-hair` ist der Standard — sie sieht Sofia am ähnlichsten — und zugleich das App-Symbol. Damit braucht es keinen Zustand „noch nichts gewählt“ und kein Personensymbol als Rückfall: ein Sonderfall weniger. Die Wahl steht als `settings.avatar` mit eigenem Zeitstempel `avatarAt` in den Einstellungen, nach demselben Muster wie `nameAt` und `accentAt`, und muss durch `merge.js` — ohne eigenen Stempel geht sie beim ersten Widerspruch zweier Geräte verloren.

**Grafiken.** Das **App-Symbol** wird in Schritt 6 gebraucht, sonst lässt sich die App nicht sauber installieren. Die **Abzeichen** kommen zuletzt, nach Schritt 7: Sie sind die am leichtesten austauschbare Schicht, lassen sich erst in der laufenden App beurteilen, und sind die beste Gelegenheit, eine Woche ohne Funktionsgewinn zu verbringen. Früh festgelegt wird nur ihr Format — SVG, eine Datei je Abzeichen, feste Kantenlänge — damit die Plätze dafür von Anfang an da sind.

## Stand

**31. Dezember 2026: Version 0.7.1 veröffentlicht, Beispielsätze neutraler.**
Die App ist vor allem für einen erwachsenen Menschen gedacht, Kinder von 10 bis
14 nutzen sie vielleicht mit. Darum klingen kindliche Sätze in 1032 und 3083
jetzt neutraler, mit wechselnden Namen: 19 Übungssätze und einige Beispiele in
den Kapiteln, von Ferdi einzeln ausgewählt. Die Schlüssel bleiben, der
Fortschritt also auch. Beide Changelogs sind geschrieben, alle Tests laufen.
Nicht geprüft: die neuen Sätze in der laufenden App. Die deutsche README
(`README.de.md`) ist von Ferdi freigegeben und aus `README.md` verlinkt.

**17. Dezember 2026: Version 0.7.0 veröffentlicht.** Wochenziel, Joker,
Serien-Abzeichen und der neue Verlauf sind eingecheckt, nach `main`
zusammengeführt und hochgeschoben. Ferdi hat die App vorher am Telefon über das
WLAN geöffnet. Nicht geprüft: ohne Netz und mit zwei Geräten an einem Konto.
Als Nächstes: alle Geräte einer lernenden Person aktualisieren, denn ein Gerät
mit 0.6.0 lässt beim Abgleich die neuen Felder weg.

**16. Dezember 2026: Verlauf neu gestaltet.** Was sich geändert hat und warum, steht unter „Der nächste Schritt“
bei „Verlauf“. Alle Tests laufen, `test-history.mjs` und `test-streak.mjs` sind
erweitert. Im eingebauten Browser bei 390 × 844 mit erfundenen Tagen geprüft:
leer, laufende Serie, gerettete Serie, gerissene Serie, lange Serie. Nicht
geprüft: am Telefon und ohne Netz (der eingebaute Browser lässt keinen Service
Worker zu). Ferdi hat die Texte freigegeben; der neue Verlauf kommt mit in
0.7.0, beide Changelogs und die Versionsdateien sind geschrieben.

**16. Dezember 2026: Wochenziel, Joker und Serien-Abzeichen gebaut (0.7.0).** Beide Changelogs
und die Versionsnummer sind geschrieben. Alle Tests laufen, neu ist
`tools/test-streak.mjs`. Im eingebauten Browser mit erfundenen Tagen geprüft:
Startseite, Verlauf, Konto, eine echte Runde mit Tagesziel und Abzeichen. Nicht
gespielt: mit Konto und zwei Geräten, am Telefon, und ein in einer echten Runde
erreichtes Wochenziel. Neue Firestore-Regeln braucht es nicht.

**16. Dezember 2026: Version 0.6.0 veröffentlicht.** Die Testschritte 4 bis 8 sind
mit Ferdi durchgespielt: Extrapunkte und Tagesziel, Punkte auf null (Testkonto
Stefan, in der Cloud-Kopie gesetzt; App und Bestenliste folgten), Gruppe
verlassen und wieder beitreten, Englisch und Kapitel-Lesezeichen, Telefon in
Chrome und DuckDuckGo. Am Telefon gefunden und behoben: In DuckDuckGo schob die
Tastatur die Knöpfe über die Frage, und ein Tipp auf ein unterstrichenes Wort
öffnete die Tastatur (siehe „Tippen und Tastatur“). Die
20 Extrapunkte für eine gemeisterte Frage sind nur durch die Tests abgedeckt,
nicht im Browser gespielt. Dabei geändert: „Antworten“ statt „Fragen“,
Gruppencode ohne Leerzeichen, zwei Texte (siehe „Der erste Schritt“). Beide
Changelogs sind geschrieben, `leaderboard` ist nach `scaffold` und `main`
zusammengeführt und von Ferdi hochgeschoben, GitHub Pages liefert 0.6.0 aus.
Als Nächstes: alle Geräte aktualisieren und beobachten, wie die Kinder damit
üben; dann Wochenziel, Joker und Serien-Abzeichen als 0.7.0 bauen (siehe „Der
nächste Schritt“). Offen bleibt, welche Lektionen dazukommen.

**16. Dezember 2026: Bestenliste getestet und eingecheckt.** Auf dem Zweig
`leaderboard` (Arbeitsverzeichnis `language-app-leaderboard`) eingecheckt,
nicht hochgeschoben, nicht veröffentlicht. Ferdi hat die Testschritte 1
(Einloggen mit Benutzername) bis 3 (Startseite und Liste) auf zwei Tabs und am
Telefon durchgespielt. Dabei dazugekommen, alles oben unter dem 15. und 16.
Dezember beschrieben: Name lässt sich nicht mehr leeren, Ausloggen macht das
Gerät leer, leerer Avatar, Einloggen ohne „@“ als Benutzername, Hinweise an den
Feldern, deutsche Sätze statt Firebase-Codes, „Konto“ in „So funktioniert’s“.
Noch nicht durchgespielt: Testschritte 4 bis 8 (Extrapunkte, Punkte auf null,
Verlassen, Englisch und Kapitel-Lesezeichen aus 0.5.x, Telefon im Detail).
Offen: Release 0.6.0 (Eintrag in `CHANGELOG.md` fehlt noch, `app/changes.js`
hat ihn), dann zusammenführen nach `scaffold` und `main`. Offene Frage:
Namen beim Beitreten abfragen statt „Gib oben im Konto zuerst deinen Namen
ein“ — durch die neue Regel, dass ein Name nicht mehr leer werden kann, weniger
dringend.

**14. Dezember 2026: Bestenliste gebaut, wird 0.6.0.** Auf dem Zweig
`leaderboard` in einem eigenen Arbeitsverzeichnis, noch nicht eingecheckt und
nicht veröffentlicht. 0.5.0 bis 0.5.2 (neue Übungen, Englisch, Punkte auf null)
sind eingearbeitet; weil 0.5.0 damit vergeben ist, wird die Bestenliste 0.6.0.
Gruppe anlegen, beitreten, verlassen, die Liste mit „Diese Woche | Insgesamt“
und Balken, die Karte auf der Startseite, Extrapunkte, Einloggen mit
Benutzername. Die Firestore-Regeln für `public` und `codes` sind schon
ausgeliefert und mit dem Emulator geprüft (`tools/test-rules.mjs`). Mit zwei
Testkonten (Thomas, Stefan) im eingebauten Browser durchgespielt; Code- und
Sicherheitsprüfung gelaufen, die gefundenen Fehler behoben. Punkte auf null
nimmt die Extrapunkte vor dem Tag mit (Test in `test-merge.mjs`). Offen:
Release 0.6.0 mit beiden Changelogs. Beim Testen aufgefallen: Eine ältere
Fassung der App, die dasselbe Konto benutzt, schreibt den Stand ohne `group`
und `extras` zurück; die neue Fassung stellt beides beim nächsten Abgleich
wieder her, solange sie es auf dem Gerät noch hat. Deshalb sollten beim
Verteilen von 0.6.0 alle aktualisieren.

**1. Dezember 2026.** Gearbeitet wird auf dem Zweig `scaffold`. Hochschieben
geht nur von Ferdis Rechner (`git push origin scaffold`); aus einer
Arbeitsumgebung heraus ist es gesperrt. Wie weit der Zweig gegenüber `origin`
vorausliegt, sagt `git status` — eine Zahl an dieser Stelle wäre schon morgen
falsch.

**10. Dezember 2026: Version 0.4.0, nach der ersten Rückmeldung, am selben Tag
auf `main` veröffentlicht; 0.4.1 am selben Abend ändert nur „Spaß“ in „Spaß
haben“ auf dem Willkommensbildschirm.** Haus-Knopf
und Lektionsname im Kapitel, „Meine Fragen“ und „Vorgemerkt“ in der
Arbeitsfarbe, wenn dahinter etwas steht, sonst grau und ohne Ziel („Keine
Fragen“, „Nichts vorgemerkt“) und ohne Zahl; die Lektionsseite passt auch im
Handy-Browser mit Adressleiste (unter 760 px Höhe werden die großen Knöpfe
niedriger), „Versuch’s nochmal“ am Rundenende mit farbigem
Balken, Lesezeichen an einzelnen Fragen (Lektionsseite → Vorgemerkt), Filter
ausgeblendet, und im Konto „So funktioniert’s“ und „Was ist neu“. Dazu
`CHANGELOG.md` für Entwickler und `app/changes.js` für die Lernende;
`tools/release.mjs` verweigert eine Fassung, die in einer der beiden fehlt.
Die Datei-Sicherung im Konto ist weg (siehe „Daten“). „Meine Fragen“ zeigt die Aufgabe zu jeder Frage, eine Frage lässt sich ändern und löschen, und der Knopf daneben übt genau diese Aufgabe (siehe „Fragen stellen“). Neu ist der Willkommensbildschirm, den jeder einmal sieht, auch wer die App schon benutzt (siehe „Die App um die Lektionen herum“). Rückmeldungen kommen vorerst über Ferdi; GitHub-Issues wären sein Werkzeug, nicht
das der Lernenden. Ein Feedback-Formular im Konto (wie „Ich habe eine Frage“,
gespeichert in Firestore) ist eine Option für später.

**11. Dezember 2026: Version 0.4.2, auf `main` veröffentlicht.** Das
Antwortfeld bei Tipp-Aufgaben ist kein Formularfeld mehr, damit Chrome auf
Android keine Leiste mit Schlüssel, Karte und Ort über die Tastatur legt; auf
Ferdis Handy geprüft. Die Tastatur deckt den Fuß weiter zu (siehe „Tippen und
Tastatur“). In Lektion 1032 ist die Aufgabe zu „Wo oder wohin?“ kürzer, und
„Artikel nach Präpositionen“ spricht nicht mehr von Klammern.

**0.4.3, am 11. Dezember 2026 auf `main` veröffentlicht:** Der Knopf unter jedem Kapitel ist ruhiger:
grau statt violett, mit violettem Haken, „Verstanden“ fett und danach grau
„· Kapitel 3“. Vorher stand dort „Verstanden · Weiter zu Kapitel 3“ auf
Violett; das brach auf Ferdis Handy (größere Systemschrift) mitten im Text um.
Ferdi hat aus vier Entwürfen diesen gewählt: Der Knopf steht unter jedem
Kapitel und soll nicht mehr auffallen als der Text.

**12./13. Dezember 2026: Grundlagen beider Lektionen durchgesehen, noch nicht
veröffentlicht.** Ferdi hat jedes Kapitel auf dem Handy angesehen, Claude hat
direkt im Code geändert (keine Bildschirmfotos mehr). Kein Kapitel scrollt
mehr seitwärts. Jedes beginnt mit einem Beispiel, Listen zum Auswendiglernen
sind kurze Geschichten geworden, und am Ende steht ein „Schau genau hin“.
Beispielsätze, die wortgleich Übungsfragen waren, sind ersetzt; Verben, nach
denen die Übungen fragen, die aber fehlten, sind ergänzt. Lektion 1032 hat ein
neues Kapitel „Kurzformen“ (nach den Wechselpräpositionen). Der Genitiv hat
eine eigene Farbe (hellgrün), lange Kapitel haben Sprungknöpfe zu ihren
Abschnitten, und die Überschriften zum Ein- und Ausklappen sehen aus wie
Knöpfe. Die Regeln dafür stehen in `lessons/FORMAT.md` unter „Writing
chapters“. Zum Ansehen auf dem Handy: `tools/serve.py` (Vorschau „phone“),
dann die Adresse des Rechners im WLAN, Port 8418. Als Nächstes: die Übungen mit
Sofias Wörtern neu schreiben (siehe „Vokabellisten“), danach eine Version.

**13. Dezember 2026: Übungen beider Lektionen mit Sofias Wörtern neu
geschrieben, noch nicht veröffentlicht.** Jede Frage ist um ein Wort von der
Liste gebaut und nennt es mit seiner englischen Bedeutung im Feld `gloss`
(siehe „Vokabellisten“ und `lessons/FORMAT.md`). 389 Fragen tragen ein
Listenwort, 223 der 1.286 Wörter kommen vor; `tools/wordlist.mjs coverage`
zählt das aus den Lektionsdateien. Alle neuen Fragen haben neue Schlüssel,
keiner der früheren wird wiederverwendet. Zwei Ausnahmen: Die Übung u3 beider
Lektionen fragt nur nach dem Kasus eines Verbs oder einer Präposition („sich
ärgern über“, „durch“), ohne Satz. Dort ist die Frage gleich geblieben und
damit auch ihr Schlüssel; in 3083 sind nur die Beispiele in der Erklärung neu
und 19 Verben dazugekommen, 1032 u3 ist unverändert. Ein Verb ist nur dann das
Listenwort einer Frage, wenn es in der Grundform im Hinweis steht; sonst ist es
ein Nomen im Satz. Die Pools sind mindestens so groß wie vorher (1032: 213,
3083: 234 Fragen). `tools/test-run.mjs` misst die Gleichmäßigkeit der
fälligen Fragen jetzt im Mittel über acht Läufe statt an einem. Die Einstellung
und das Antippen sind in 0.5.0 gebaut (siehe unten).

**13. Dezember 2026: Lesezeichen an Kapiteln, noch nicht veröffentlicht.**
Siehe „Kapitel vormerken“ unter „Weitere Festlegungen“. Die Texte unter
„So funktioniert’s“ (Vormerken), „Was bedeutet was?“ und der Hinweis bei
leerem „Vorgemerkt“ nennen jetzt auch Kapitel; Wortlaut von Ferdi
freigegeben. Eine Version gibt es dafür noch nicht.

**13. Dezember 2026: Version 0.5.0, am 13. Dezember 2026 auf `main` veröffentlicht.** Sie bringt die
durchgesehenen Grundlagen, die neuen Übungen, die Lesezeichen an Kapiteln und
die Einstellung „Wörter auf Englisch zeigen“ (Konto → Üben, aus, bis Ferdi sie
für Sofia einschaltet; gespeichert als `settings.showEnglish`, Abgleich wie
die anderen Einstellungen). Ist sie an, ist das Listenwort dort gepunktet
unterstrichen, wo es steht: im Satz, sonst im Hinweis (ein Verb steht nur dort
in der Grundform). Ein Tippen öffnet darüber eine kleine Blase mit der
englischen Bedeutung; die nächste Berührung schließt sie und tut trotzdem, was
sie tut, und ein Tippfeld behält den Fokus. Ferdi hat das aus vier Entwürfen
gewählt (Blase, Klammer im Satz, Text unter dem Wort, eine Zeile unter der
Frage); die Pille aus dem ersten Bau wiederholte das Wort. Ausnahme: Steht das
Wort nur auf einem Kärtchen einer Satzbau-Aufgabe, bleibt eine kleine Pille
unter den Kärtchen, weil ein Kärtchen zum Bauen angetippt wird. Im Browser bei
390×844 geprüft, nicht auf dem Handy. Ausgeschaltet bleibt die Ansicht, wie sie war; zum Entfernen reicht es,
die Einstellung herauszunehmen. Durch die neuen Schlüssel fangen die meisten
Fragen wieder von vorn an; Punkte und Abzeichen bleiben. Offen: ob Sofias
Punkte zurückgesetzt werden (das berührt Firestore, nur auf Ferdis Wort).
Beim Durchspielen fiel auf: Neue Fragen kommen in der Reihenfolge der Datei,
und eine Runde wird nicht gemischt. 1032 u4 lieferte so zehnmal „einfach“, 3083
u3 schon seit jeher zuerst nur Akkusativ. Die Fragen sind jetzt nach Antwort
gemischt (Schlüssel unverändert), und `check-lesson.mjs` lehnt fünf gleiche
Antworten hintereinander ab (siehe `lessons/FORMAT.md`). Eine Durchsicht aller
Übungen fand dazu: In 1032 u7 und 3083 u6 wanderte die richtige Antwort im
festen Takt durch die Plätze (0, 1, 0, 1 …); jetzt unregelmäßig, und der Prüfer
lehnt einen festen Takt ab. Sonst fand die Durchsicht nichts, was zu ändern
war: Hinweise wie „das Gras“ bei der Antwort „das“ sind gewollt (Neutrum und
Femininum bleiben im Akkusativ gleich).
**Österreichische Wörter** (entschieden am 13. Dezember 2026): Sofia lebt in
Österreich, also steht im Satz das Wort, das dort gesagt wird, und das deutsche
steht in `inGermany`. Das Wort trägt ein kleines „DE“ in der Akzentfarbe und
lässt sich für alle antippen, auch ohne Englisch; die Blase sagt „in
Deutschland: Quark“. Ferdi hat das „DE“ aus vier Entwürfen gewählt, weil es als
einziges sagt, was es bedeutet. Geändert: Quark, Januar, Junge, Rentner,
Klassenarbeit, Krankenwagen, Fahrkarte, Nachtisch; in Kapiteln Brötchen,
Junge, Schrank und Stuhl (Kasten, Sessel). „Tschüss“ bleibt, weil es in
Österreich genauso gesagt wird. Die Liste der Freundin ist deutsch: Wo ihr Wort
das deutsche ist, zählt `coverage` es über `inGermany`.
**Sofias Punkte** (entschieden am 13. Dezember 2026): Sie werden auf null
gesetzt, mit dem 8. Dezember im Kalender und den besten Runden; Fragen,
Kapitel, Lesezeichen, eigene Fragen und Einstellungen bleiben. Weil jedes
Gerät beim Zusammenführen die höheren Zahlen behält, hätte eine Änderung nur in
Firestore sich beim nächsten Öffnen auf ihrem Handy selbst rückgängig gemacht.
Darum Version 0.5.1: Der Stand trägt `resetAt`, und eine Kopie von vor dem
Zurücksetzen verliert beim Zusammenführen, was es weggenommen hat. Einen Knopf
dafür gibt es nicht; gesetzt wird es in der Cloud-Kopie des Kontos. Eine Kopie
auf 0.5.0 kennt das Feld nicht und würfe es beim Synchronisieren weg, darum
wird es erst gesetzt, wenn Sofias Handy 0.5.1 zeigt (Konto, ganz unten).
Gesetzt am 13. Dezember 2026 um 14:21, nachdem Ferdi bestätigt hatte, dass ihr
Handy 0.5.1 zeigt: In ihrer Cloud-Kopie stehen jetzt 0 Punkte, kein Tag im
Kalender, keine besten Runden, `resetAt` 1797168092003.
**Version 0.5.2** (13. Dezember 2026): Das Kapitel, das in einer Übung über
„Grundlagen“ aufgeht, ließ sich in der installierten App nur mit zwei Fingern
schieben. Die Seite war höchstens so hoch wie ihr Inhalt, nicht so hoch wie der
Bildschirm, darum scrollte die ganze Seite statt des Kapitels, und ein Finger
auf dem Kapitel bewegte nichts. Jetzt ist sie genau bildschirmhoch: Das Kapitel
scrollt, „Zurück zur Aufgabe“ bleibt unten. Gilt auch für „Ich habe eine Frage“.

**8. Dezember 2026: Version 0.3.0, die erste veröffentlichte.** `main` steht
auf demselben Stand wie `scaffold` und wird über GitHub Pages ausgeliefert, für
ein oder zwei Testerinnen und Tester. Von hier an bekommt jede Änderung, die bei
ihnen ankommt, eine eigene Fassung (siehe `CLAUDE.md`). Eine Lizenz hat das Repo
bewusst nicht: Zum Benutzen braucht niemand eine, und die Lektionen sind nach
Lingoda-Lektionen gearbeitet — die kann das Repo nicht weiterlizenzieren. Eine
MIT-Lizenz nur für den Code lässt sich jederzeit nachtragen.

**0.3.1:** Unter dem Symbol steht jetzt „Sofia lernt Deutsch“ statt „Deutsch“
(`short_name` im Manifest). Manche Launcher kürzen das auf „Sofia lernt…“; das
ist in Kauf genommen. Dass die Installation auf Android dauert, liegt an Chrome,
das bei Google eine kleine Android-App (WebAPK) bauen lässt — daran ändert die
App nichts.

Dieser Plan wird seit dem 1. Dezember nur noch hier gepflegt. Das frühere
Dokument auf claude.ai ist archiviert; `CLAUDE.md` sagt, wie mit diesem Abschnitt
umzugehen ist.

Gebaut und benutzbar: Startseite mit Tagesrunde, Lektionsseite, Grundlagen als
Seite zum Lesen und als klappbares Blatt zum Nachschlagen, Übungsliste,
Durchgang mit allen Aufgabenarten, Rundenende, Verlauf mit Kalender, Konto mit
Name, Avatar und Farbwahl, Glossar, Meine Fragen, Anmeldung über Firebase samt
Abgleich und Zusammenführung zweier Geräte. Zwei Lektionen: 3083 und 1032. Die
App ist installierbar, startet ohne Netz und trägt `girl-long-hair` als Symbol.

Geprüft wird mit fünf Testläufen (`tools/test-core`, `-answers`, `-history`,
`-merge`, `-run`), dem Lektionsprüfer `tools/check-lesson.mjs` und
`tools/check-cache.mjs`, der meckert, wenn die Liste der zwischengespeicherten
Dateien und die tatsächlich geladenen auseinanderlaufen. Der Durchgangs-Test
spielt sechzig Tage durch und hält fest, dass nie ein Tag ohne neues Material
bleibt und die Wiederholungen sich nicht zu Blöcken stapeln.

**Abgleich zweier Geräte, durchgespielt am 1. Dezember.** Zwei Tabs im
eingebauten Browser, einer auf `localhost:8417`, einer auf `127.0.0.1:8417`:
zwei Herkünfte, also getrennter Speicher, getrennte Anmeldung — für die App zwei
Geräte. Anmelden muss Ferdi selbst, den Rest steuert die Sitzung. Alle zehn
Prüfungen bestanden: Fortschritt von vor der Anmeldung wandert ins Konto,
Antworten in beide Richtungen, Tagessummen beider Geräte ohne Doppelzählung,
Vormerken und gelöschte eigene Fragen bleiben gelöscht, auch wenn das andere
Gerät eine ältere Fassung schreibt, Name, Avatar und Farbe je für sich,
gleichzeitiges Schreiben, ein Gerät ohne Netz, Kontowechsel und zurück. Nach
jeder Änderung an `firebase.js`, `merge.js` oder `state.js` wiederholen.

Daraus kam eine Änderung: **Abgemeldet sind Name, Avatar und Farbe gesperrt**,
solange das Gerät noch einem Konto gehört — sonst landet ein für ein neues Konto
getippter Name im alten. Ein Gerät, das nie angemeldet war, bleibt frei, und das
Anmeldeformular sagt dort, dass es ohne Konto geht.

Als Nächstes, in dieser Reihenfolge sinnvoll:

- [x] **PWA**: Manifest, Service Worker, Mitteilung über neue Fassungen und
      Notausstieg.
- [x] **Lektion 1032** („Zweiteilige Präpositionen“, 6 Kapitel).
- [x] **Avatare**: Auswahl im Konto neben dem Namen, `settings.avatar` mit
      eigenem Zeitstempel durch `merge.js`, `girl-long-hair` als App-Symbol.
- [x] **Eine offline gestartete App gleicht erst nach einem Neustart ab.** Das
      Firebase-SDK wird bewusst nicht zwischengespeichert. Startet die App ohne
      Netz, scheitert `load()`, `start()` gibt auf, und `refresh()` bei `online`
      oder Rückkehr in den Vordergrund tut nichts, weil Firebase nie gestartet
      wurde. Im Tab egal, aber eine installierte App bleibt tagelang im
      Speicher. Nichts geht verloren, das andere Gerät sieht nur lange einen
      alten Stand. Lösung: den Start bei `online` und Rückkehr wiederholen.
      Prüfbar mit den zwei Tabs, indem das SDK gesperrt wird.
      Behoben: `cloud.wake()` bei `online` und Rückkehr startet Firebase nach,
      wenn es nie lief, sonst wie bisher `refresh()`; ein gescheiterter Ladeversuch
      wird nicht gemerkt, Firebase höchstens einmal eingerichtet
      (`tools/test-firebase.mjs`).
- [x] **Automatisch prüfen und weiter** (siehe „Der Durchlauf“): zwei
      Einstellungen im Konto, Platzhalter statt Prüfen, Weiter als Balken.
      Abgemeldet auf einem Gerät, das einem Konto gehört, sind sie gesperrt
      wie Name, Avatar und Farbe. Im Browser bei 390×844 durchgespielt:
      Auswahl prüft von selbst und geht nach 5 s weiter, eine Berührung hält
      an, falsch läuft nichts, Satzbau prüft beim letzten Kärtchen, Tippen
      behält Prüfen. Nicht ausprobiert: Pausieren im Hintergrund, und das
      Ganze auf einem echten Telefon.
- [ ] **GitHub Pages einschalten** (Einstellungen → Pages → Zweig `main`,
      Ordner `/`) und `pilzinho.github.io` in Firebase unter Authentication →
      Settings → Authorized domains eintragen. Beides nur in der Oberfläche.
- [ ] **Auf einem echten Telefon ausprobieren.** Geht jetzt, unter
      `https://pilzinho.github.io/language-app/`. Etwa 15 Minuten, ein iPhone und wenn möglich
      ein Android-Gerät:
      - Installieren, Symbol, Starten ohne Netz.
      - iOS trennt den Speicher von Safari und der installierten App: in Safari
        ohne Konto üben, installieren, nachsehen, was ankommt.
      - Gleich nach dem Üben die App wegwischen und auf dem anderen Gerät
        nachsehen, ob es ankommt.
      - Nach der ersten Veröffentlichung eine neue Fassung bereitstellen und
        prüfen, ob die installierte Kopie sie bemerkt.
      - Ob `navigator.storage.persist()` angefragt werden soll — ohne Konto ist
        gelöschter Speicher der einzige Weg, Fortschritt wirklich zu verlieren.
- [ ] **Vokabellisten** von Sofia einarbeiten, dazu das Vorlesen.
- [ ] **Bestenliste für die Testerinnen und Tester (0.6.0)** — festgelegt, nicht
      gebaut; der Auftrag steht unter „Gamification und Freunde“ → „Der erste
      Schritt“. Gruppencode, Anmelden mit Benutzernamen, „Diese Woche |
      Insgesamt“, Blatt auf der Startseite, Extrapunkte. Nichts mehr offen.
- [ ] **Die Freunde-Hälfte**: Codes, Bestenliste, Wochenwette, Anstupser und das
      Lehrer-Konto. Dafür fehlt in `firestore.rules` noch `to == request.auth.uid`
      bei `questions`, sonst kann das Lehrer-Konto die an es gerichteten Fragen
      nicht lesen. `public/{uid}` wird noch nirgends geschrieben; der Name dafür
      kommt aus `settings.name`.
- [ ] **„Was ist neu“ nach einem Update zeigen.** Die wartende Fassung kann ihre
      Neuerungen nicht vorab zeigen, weil ihre Dateien erst nach dem Neuladen da
      sind. Möglich wäre ein Hinweis beim ersten Start einer neuen Fassung; dafür
      müsste sich der Speicher merken, welche Fassung zuletzt gesehen wurde.
- [ ] Den Skill `deutschlektion-zu-lernseite` neu schreiben, damit er
      `lessons/FORMAT.md` und den Prüfer aus dem Repo liest.
- [ ] **Abzeichen-Grafiken**: bisher eine gemeinsame Medaille in `ui.js`;
      festgelegt sind SVG, eine Datei je Abzeichen, feste Kantenlänge.
- [ ] **Diesen Plan dem Code nachziehen.** Der Abschnitt „Wiederholen“ nennt
      noch die deutschen Feldnamen von vor der Umstellung (`falsch`, `inFolge`,
      `stufe`, `faellig`, `zuletzt`); im Code heißen sie `wrong`, `seen`,
      `level`, `dueAt`, `lastAt`. Ähnliches steht vermutlich auch unter „Daten“
      und „Das Repo“. Das Stufen-Diagramm ist schon nach dem Code gezeichnet.

Offene Entscheidungen: ob der Bildschirm weiter „Konto“ heißt oder „Mehr“, jetzt
wo die Anmeldung oben darauf steht; ob die Testkonten bleiben — das ältere
`test-sofia@example.com` und die zwei vom Abgleichstest am 1. Dezember; und der
Wortlaut der zwei neuen Hinweise im Konto (`profileLocked`, `accountOptional` in
`app/text.js`), die als Vorschlag markiert sind.

Was eine neue Sitzung wissen muss: Firebase ist aus einer abgeschotteten
Arbeitsumgebung heraus nicht erreichbar, nur von Ferdis Rechner und dessen
Browser — ein Abgleichsfehler dort sagt also nichts über die App. Der
Firebase-MCP-Server läuft über die Konfiguration von Claude Code auf diesem
Rechner, siehe `CLAUDE.md`; er scheitert beim Lesen von Dokumenten, in denen
ein Feld `null` ist. `.mcp.json` lässt sich von hier aus nicht schreiben.

## Offene Punkte

Das Aussehen der App legen wir fest, sobald dieser Plan steht. Die fertige Lektionsseite bringt bereits ein dunkles Farbschema, zwei Schriften und ein Raster für das Handy mit — das ist der Ausgangspunkt, kein Zwang.

Diese Fragen sind noch offen:

- [ ] Welche Lektionen kommen als Nächstes dazu?
- [ ] Nach ein bis zwei Wochen Test: Vergessen die Kinder das Üben? Dann Benachrichtigungen aufs Handy bauen (siehe „Erinnerung“ unter „Gamification und Freunde“).
- [ ] Vor dem Wechsel auf Blaze: Obergrenze von 50 Cent setzen, Warn-Budget über einen Cent anlegen, beides in der Konsole als aktiv bestätigen.

Später möglich, ohne dass der jetzige Aufbau dafür umgebaut werden muss:

- Veröffentlichung im Play Store, indem die fertige App verpackt wird
- Mehrere Profile auf einem Gerät, etwa für Geschwister
- Eine Ansicht für Lehrende, die den Fortschritt mehrerer Lernender zeigt, falls jemand sie freigibt
- Lektionen, die Lernende selbst anlegen
