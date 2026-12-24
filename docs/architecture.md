# Architektur

## Schichten

Abhängigkeiten zeigen nur nach unten.

```mermaid
flowchart TD
  app["app: Zustand, Navigation, Filter"] --> features["features: Zeitreise und Ansichten"]
  features --> lights["lights: Lichter, Klang"]
  lights --> domain
  features --> ui["ui: Bausteine ohne Fachwissen"]
  features --> domain["domain: Archiv, Länder, Auswertung"]
  ui --> lib["lib: Formate, Farben, Download"]
  features --> lib
```

Ausnahme: Die Ansichten verwenden aus `app` die Typen des Zustands und den Link zwischen Ansichten.
Die Quellen lesen außerdem die Kapitel der Zeitreise, damit jeder Beleg nur an einer Stelle steht.

## Weg der Daten

1. `loadArchive.ts` lädt drei CSV-Dateien von einem festen Commit. Netzwerkfehler und Serverfehler
   werden zweimal wiederholt, andere Fehler sofort gemeldet.
2. `parseArchive.ts` prüft Aufbau und Zahlen, fasst Provinzen zusammen und kennzeichnet Lücken. Eine
   beschädigte Datei führt zu einer Fehlermeldung, nie zu falschen Zahlen.
3. `analytics.ts` berechnet Summen, Verläufe, Mittelwerte und Ranglisten als reine Funktionen.
4. Die Ansichten erhalten Datensatz, Zustand und einen Zeitraum, der immer im Archiv liegt.

## Entscheidungen

### Nicht gemeldet ist nicht null

Das Archiv schreibt `0`, sobald ein Land keine Genesenen mehr meldet. Eine aufsummierte Zahl kann
aber nicht auf null fallen. Nullen nach der letzten Meldung gelten deshalb als Lücke (`null`), ebenso
alles nach dem weltweiten Ende der Erfassung am 4. August 2021. Aktive Fälle sind nur bekannt, wenn
alle drei Werte bekannt sind.

**Folge:** Summen über mehrere Länder enthalten nur Länder mit Meldung und liegen bei Genesenen und
aktiven Fällen zu niedrig. Die Oberfläche weist darauf hin.

### Die URL ist der Zustand

Ansicht und Filter stehen nur in der Adresse. Dadurch funktionieren Teilen, Neuladen und die
Zurück-Taste ohne weiteren Code. Ein Wechsel der Ansicht erzeugt einen Eintrag im Verlauf, eine
Filteränderung nicht. Unbekannte Werte fallen auf den Standard zurück.

Ohne Angaben beginnt die Zeitreise. Eine Adresse mit Filtern, aber ohne `view`, öffnet die Übersicht.
So führen Links aus der Zeit vor der Zeitreise weiterhin zum selben Ziel.

Einzige Ausnahme ist die Wahl zwischen hell und dunkel. Sie gehört zur Person und nicht zur Ansicht, ein
geteilter Link soll sie niemandem aufdrängen.

### Die Zeitreise rechnet, statt zu behaupten

Die Texte in `chapters.ts` enthalten keine Fallzahlen. Sie kommen beim Abspielen aus dem Archiv. Was das
Archiv nicht belegen kann, etwa die erste Impfung, nennt eine Quelle, und ein Test verlangt sie.

`storyTimeline.ts` übersetzt Sekunden in Tag, Blickrichtung und Kapitel, als reine Funktion. Abspielen,
Springen und Ziehen verwenden dieselbe Zeitachse und können sich deshalb nicht widersprechen.

### Ein Licht steht immer für gleich viele Fälle

676 Millionen kann sich niemand vorstellen. Das Lichtermeer zeigt die Zahl deshalb als Menge: ein Licht
je 1.000 bestätigte Fälle, ein weißes je 1.000 Todesfälle. Ein Fall ist nicht dasselbe wie ein Mensch,
weil sich viele mehrmals angesteckt haben. Die Oberfläche spricht deshalb nur von Fällen.

- `lights.ts` berechnet für jedes Licht Tag, Land und den Platz in jeder Form. Angebrochene Tausend
  eines Landes fallen weg, Korrekturen nehmen kein Licht zurück. Der Platz innerhalb eines Landes ist
  Zufall, denn das Archiv nennt keine Orte. Es sind bei jedem Besuch dieselben Plätze.
- `lightRenderer.ts` legt alles einmal auf die Grafikkarte. Danach gehen je Bild nur noch Tag, Blick und
  Form hinüber, und die Karte berechnet, wo jedes Licht gerade ist. Auf einer Radeon RX 7800 XT kostet
  ein Bild rund 1,3 Millisekunden.
- Die Farbe zeigt, wie hoch die Welle des Landes am Tag des Lichts war. In der Form „Länder“ entstehen
  dadurch Jahresringe.
- Handys beginnen mit 2.500 Fällen je Licht. Braucht die Grafikkarte zu lange, werden es weniger Lichter,
  und die Legende nennt den neuen Wert. Ohne WebGL 2 zeigt die Zeitreise den Globus auf Canvas.

Die Berechnung läuft in Schritten von wenigen Millisekunden, damit die Seite dabei bedienbar bleibt. Der
Klang entsteht mit der Web Audio API aus denselben Wochenwerten und beginnt nur auf Wunsch.

### Der Globus rechnet mit fertigen Punkten

Er vertritt die Lichter, wo es kein WebGL 2 gibt.

Eine Kartenprojektion braucht für jeden Punkt mehrere Winkelfunktionen. Auf einem vierfach gebremsten
Prozessor schaffte der Globus damit 8 Bilder pro Sekunde. Jetzt liegen alle Umrisse als Punkte auf der
Einheitskugel bereit, und eine Drehung kostet nur Multiplikationen: 56 Bilder pro Sekunde auf demselben
Gerät. Ein Test vergleicht die Lage aller Länder mit D3.

Ohne Canvas bleibt die Zeitreise als Text mit Zahlen und Kurve vollständig. Bei reduzierter Bewegung
startet sie nicht von selbst.

### Hell und dunkel aus einer Quelle

Jede Farbe steht einmal als `light-dark()` in `tokens.css`. Die Linienfarben haben für den dunklen
Hintergrund eigene, auf Farbfehlsichtigkeit geprüfte Töne. Die Zeitreise ist immer dunkel, weil die
Lichter auf hellem Grund nicht zu sehen wären.

Ohne eigene Wahl entscheidet das Gerät. Der Schalter setzt `data-scheme` am `html`-Element und merkt sich
die Wahl in `localStorage`. Wer zu dem zurückkehrt, was das Gerät sagt, folgt ihm wieder. Das kleine
Skript `public/color-scheme.js` läuft vor dem ersten Bild, damit die anderen Farben nicht aufblitzen. Es
ist eine eigene Datei, weil die Content Security Policy eingebettete Skripte verbietet.

Der Speicherschlüssel trägt bewusst nicht den Namen dieser App. Andere Apps unter derselben Adresse können
die Wahl so übernehmen.

### Eine Ländertabelle statt Namensabgleich

Archiv, ISO-Norm und Karte schreiben Ländernamen unterschiedlich. Der frühere Abgleich über
vereinfachte Namen übersah sieben Länder. `countries.ts` ordnet alle 201 Einträge ausdrücklich zu,
und die Tests prüfen die Zuordnung gegen die Kartendaten.

### Karte direkt mit D3

Die Umrisse ändern sich nie. Sie werden einmal beim Laden berechnet, danach wechseln nur Farben. Die
Karte ist für Screenreader ein Bild mit Beschreibung, damit die Tastatur nicht durch 177 Flächen
muss. Dieselben Werte stehen in der Ansicht Länder.

### Veröffentlicht wird nur, was getestet ist

Die CI lädt nach einem Push auf `main` genau den Build zu GitHub Pages hoch, der vorher alle
Browser-Tests bestanden hat. Diese Tests laufen unter demselben Unterpfad wie die echte Seite. Nur
der letzte Schritt darf schreiben, und er führt keinen Code aus dem Projekt aus.

### Alte Seiten erneuern sich selbst

Eine Veröffentlichung ersetzt alle Dateien. Wer die Seite noch offen hat oder ihre Startdatei bis zu zehn
Minuten im Zwischenspeicher, verlangt danach Bausteine, die es nicht mehr gibt. Scheitert das Laden eines
Bausteins, fragt `reloadIfOutdated.ts` deshalb die veröffentlichte Startdatei ab. Nennt sie ein anderes
Hauptskript, lädt sich die Seite neu. Ansicht und Filter stehen in der Adresse und bleiben erhalten.

Neu geladen wird nur, wenn es wirklich eine neuere Version gibt. Das schließt eine Endlosschleife aus, und
ohne Internet bleibt die Seite mit einer verständlichen Meldung stehen.

### Zwei TypeScript-Versionen

TypeScript 7 prüft und baut. `typescript-eslint` benötigt noch die Programmierschnittstelle von
Version 6. Beide sind über npm-Aliase installiert, so wie es das TypeScript-Team empfiehlt. Sobald
`typescript-eslint` Version 7 unterstützt, genügt ein einzelner Eintrag `typescript`.
