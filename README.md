# COVID Insights

**Ein responsives Analyse-Dashboard für historische COVID-19-Zeitreihen.**

COVID Insights macht globale und länderspezifische Verläufe in Charts, Heatmap und Weltkarte explorierbar. Der Fokus liegt auf nachvollziehbaren Kennzahlen, sichtbaren Datenlimits und einer Oberfläche, die auf Desktop und Mobilgeräten funktioniert.

> **Historisches Archiv, kein Live-Monitoring.** Die Zeitreihen des Johns-Hopkins-CSSE-Archivs enden am **9. März 2023**. Diese Anwendung ist weder ein aktueller Lagebericht noch für medizinische oder klinische Entscheidungen bestimmt.

## Showcase

### Übersicht und Zeitreihen

![Desktopansicht mit Kennzahlen, Zeitreihenchart und Länderranking](docs/screenshots/overview-desktop.png)

### Geografische Verteilung

![Interaktive Weltkarte mit historischen COVID-19-Fallzahlen](docs/screenshots/world-map-desktop.png)

### Mobil optimiert

![Mobile Übersicht mit Kennzahlen und unterer Hauptnavigation](docs/screenshots/overview-mobile.png)

### Heatmap

![Wöchentliche Heatmap der historischen COVID-19-Fallzahlen](docs/screenshots/heatmap-desktop.png)

## Warum dieses Projekt?

Historische Fallzahlen sind leicht misszuverstehen, wenn Datenstand, Meldekorrekturen und methodische Grenzen nicht sichtbar sind. COVID Insights stellt deshalb nicht nur Kurven dar: Es verbindet Zeit, Geografie und Kennzahlen mit direkter Quellenangabe und erklärt, was die Daten aussagen – und was nicht.

Das Projekt ist zugleich ein technisches Beispiel für eine typisierte, clientseitige Datenpipeline und mehrere interaktive Visualisierungen ohne eigenes Backend.

## Funktionsumfang

| Bereich | Was du dort findest |
| --- | --- |
| **Übersicht** | Globale oder länderspezifische Kennzahlen, Zeitreihe und Ranking |
| **Zeitverlauf** | Vergleich ausgewählter Länder oder Kontinente mit optionalem 7-Tage-Mittel |
| **Heatmap** | Wöchentliche Momentaufnahmen der 20 Länder mit den höchsten Werten; vier Farbpaletten und lineare oder logarithmische Skala |
| **Ausbreitungskarte** | Choropleth-, Punkt- und Heatmap-Modus, Länder-/Kontinentgruppierung sowie Datumsanimation |
| **Ländervergleich** | Durchsuchbares Ranking für den ausgewählten Stichtag |
| **Daten & Quellen** | Herkunft, Aufbereitung, Methodik und Einschränkungen |

Zusätzlich lassen sich Zeitraum, Kennzahl und Land zentral filtern und die gefilterten Zeitreihen als CSV exportieren. Die Hauptnavigation passt sich dem Bildschirm an; auf kleinen Displays bleibt sie am unteren Rand erreichbar.

## Schnellstart

### Voraussetzungen

- Node.js **20.19+** oder **22.12+**
- npm **10+**
- Internetzugang für den Abruf der archivierten CSV-Dateien

### Lokal starten

```bash
# im Projektverzeichnis
npm ci
npm run dev
```

Vite gibt die lokale Entwicklungsadresse im Terminal aus. Öffne diese Adresse im Browser. Es werden weder API-Schlüssel noch eine `.env`-Datei benötigt.

### Verfügbare Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Vite-Entwicklungsserver mit Hot Module Replacement starten |
| `npm run lint` | ESLint-Prüfung ausführen |
| `npm test` | Vitest-Tests einmalig ausführen |
| `npm run test:watch` | Vitest im Watch-Modus starten |
| `npm run build` | TypeScript-Projekt prüfen und optimierte Produktionsdateien unter `dist/` erzeugen |
| `npm run preview` | Produktionsbuild lokal mit Vite Preview bereitstellen |

Beispiel für einen lokalen Produktionscheck:

```bash
npm run build
npm run preview
```

## Technologie-Stack

| Ebene | Technologie | Einsatz |
| --- | --- | --- |
| UI | React 19, TypeScript 5.9 | Komponentenbasierte Oberfläche und typisiertes Domänenmodell |
| Tooling | Vite 8 | Entwicklung, Hot Reload und Produktionsbuild |
| Visualisierung | Recharts 3 | Zeitreihen und Vergleiche |
| Geografie | `react-simple-maps`, D3 Geo, TopoJSON, `world-atlas` | Weltkarte, Projektion und Geometrien |
| CSV | Papa Parse | Parsen der Quelldateien im Browser |
| Länder-Metadaten | `country-data` | Normalisierung und Kontinentzuordnung |
| Icons | Lucide React | UI-Symbole |
| Qualität | ESLint 10, Vitest 5 | Linting und automatisierte Tests |

## Architektur

```mermaid
flowchart LR
  source["JHU CSSE: 3 CSV-Zeitreihen"] --> fetch["Browser-Fetch + Papa Parse"]
  fetch --> normalize["Datumsvalidierung, Aggregation und Alignment"]
  normalize --> model["Typisiertes CovidDataset"]
  model --> analytics["Kennzahlen, Trends, Rankings und CSV"]
  analytics --> app["React-Dashboard"]
  geo["world-atlas + country-data"] --> map["Weltkarte"]
  app --> views["Übersicht · Zeitverlauf · Heatmap · Karte · Länder · Quellen"]
  map --> views
```

### Datenfluss

1. `src/data/covid.ts` lädt die Zeitreihen für bestätigte Fälle, Todesfälle und Genesene parallel von GitHub Raw.
2. Papa Parse liest die CSV-Dateien. Datumsheader werden validiert; mehrere Provinz- oder Bundesstaatszeilen werden je Land aggregiert und Zeitachsen aufeinander ausgerichtet.
3. Die Anwendung leitet tägliche Neu-Meldungen aus den Differenzen kumulierter Werte ab. „Aktive Fälle“ werden aus bestätigten Fällen abzüglich Todesfällen und Genesenen berechnet.
4. Reine Funktionen in `src/data/analytics.ts` berechnen Kennzahlen, Trends, Vergleiche, Rankings und CSV-Exporte.
5. `src/App.tsx` hält globale Filter und Navigationszustand. Die umfangreicheren Chart-, Heatmap- und Kartenkomponenten werden bei Bedarf lazy geladen; Darstellungsoptionen verbleiben jeweils in ihrer Visualisierungskomponente.

Es gibt keinen eigenen Server, keine Datenbank und keine API-Schicht. Der Browser ruft die Datenquelle direkt über HTTPS ab. Netzwerk- und CSV-Fehler werden in der Oberfläche angezeigt.

## Projektstruktur

```text
.
├── docs/
│   └── screenshots/              # README-Showcase der React-App
├── legacy/                       # Archivierte frühere Streamlit-Anwendung
│   ├── covid_dashboard.py
│   ├── requirements.txt
│   └── screen_*.png
├── src/
│   ├── components/
│   │   ├── ComparisonChart.tsx   # Länder- und Kontinentvergleich
│   │   ├── HeatmapPanel.tsx      # Zeit-/Ländermatrix
│   │   ├── SpreadMap.tsx         # Interaktive Weltkarte
│   │   └── TrendChart.tsx        # Einzelne Zeitreihe
│   ├── data/
│   │   ├── analytics.ts          # Aggregationen, Rankings und CSV
│   │   ├── analytics.test.ts
│   │   ├── covid.ts              # Abruf, Parsing und Aufbereitung
│   │   ├── covid.test.ts
│   │   ├── geography.ts          # Länderabgleich und Geografie-Helfer
│   │   └── geography.test.ts
│   ├── types/
│   │   └── world-atlas.d.ts      # Typdeklaration für world-atlas
│   ├── App.tsx                   # App-Zustand, Navigation und Seitenkomposition
│   ├── main.tsx                  # React-Einstiegspunkt
│   ├── styles.css                # Designsystem und responsive Layouts
│   └── types.ts                  # Gemeinsame Domänentypen
├── index.html
├── package.json
├── package-lock.json
├── eslint.config.js
├── tsconfig*.json
├── vite.config.ts
└── vitest.config.ts
```

## Daten, Methodik und Grenzen

- **Quelle:** [CSSE COVID-19 Data Repository](https://github.com/CSSEGISandData/COVID-19), Johns Hopkins University.
- **Zeitraum:** 22. Januar 2020 bis 9. März 2023. Das Archiv wurde eingestellt; neuere Werte werden nicht geliefert.
- **Netzwerk:** Die CSV-Dateien werden zur Laufzeit direkt vom Browser geladen. Für den ersten Datenabruf ist eine Internetverbindung erforderlich.
- **Tageswerte:** Neue Fälle sind Differenzen kumulierter Werte. Nachträgliche Korrekturen können deshalb negative Tageswerte erzeugen.
- **Aktive Fälle:** Rechnerische Ableitung aus bestätigten Fällen, Todesfällen und Genesenen; die Genesenen-Zeitreihe ist in späteren Jahren lückenhaft.
- **Vergleichbarkeit:** Erfassungs- und Meldeverfahren unterscheiden sich nach Land und Zeitraum. Internationale Vergleiche sind daher nur eingeschränkt belastbar.
- **Einsatzgrenze:** Die Anwendung ist ausschließlich zur explorativen Auswertung historischer Daten gedacht und kein medizinisches Entscheidungsinstrument.

Die Quelldaten sind laut Repository unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) verfügbar. Beachte die dortigen Attributionsbedingungen. Die hier beschriebene Projektlizenz ersetzt keine Lizenzbedingungen der Daten, Bibliotheken oder Kartendaten.

## Tests und Qualität

Die Vitest-Suites prüfen die CSV-/Datumsverarbeitung, Analytics und Geografie-Helfer. Die Tests laufen lokal und benötigen keinen Live-Aufruf der Datenquelle.

```bash
npm run lint
npm test
npm run build
```

## Lizenz

Der eigene Projektcode und die zugehörige Dokumentation stehen unter der **COVID Insights Test- und Evaluierungslizenz** in [`LICENSE`](LICENSE). Sie erlaubt ausschließlich private, nichtkommerzielle Prüf-, Lern- und Testzwecke. Kommerzielle Nutzung und produktiver Einsatz sind nicht gestattet. Diese projektspezifische Lizenz ist keine OSI-anerkannte Open-Source-Lizenz.

Die Lizenz bezieht sich nicht auf die separat lizenzierten Quelldaten, Drittanbieterpakete oder Kartendaten. Für diese gelten die jeweiligen Originalbedingungen. Der Lizenztext ist eine projektspezifische Vorlage und keine Rechtsberatung.
