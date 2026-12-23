# Architektur

## Schichten

Abhängigkeiten zeigen nur nach unten.

```mermaid
flowchart TD
  app["app: Zustand, Navigation, Filter"] --> features["features: sechs Ansichten"]
  features --> ui["ui: Bausteine ohne Fachwissen"]
  features --> domain["domain: Archiv, Länder, Auswertung"]
  ui --> lib["lib: Formate, Farben, Download"]
  features --> lib
```

Ausnahme: Die Ansichten verwenden aus `app` die Typen des Zustands und den Link zwischen Ansichten.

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

### Zwei TypeScript-Versionen

TypeScript 7 prüft und baut. `typescript-eslint` benötigt noch die Programmierschnittstelle von
Version 6. Beide sind über npm-Aliase installiert, so wie es das TypeScript-Team empfiehlt. Sobald
`typescript-eslint` Version 7 unterstützt, genügt ein einzelner Eintrag `typescript`.
