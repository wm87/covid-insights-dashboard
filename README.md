# COVID Insights

**Ein responsives Analyse-Dashboard für historische COVID-19-Zeitreihen.**

COVID Insights macht globale und länderspezifische Verläufe in Charts, Heatmap und Weltkarte explorierbar. Der Fokus liegt auf nachvollziehbaren Kennzahlen, sichtbaren Datenlimits und einer Oberfläche, die auf Desktop und Mobilgeräten funktioniert.

> **Historisches Archiv, kein Live-Monitoring.** Die Zeitreihen des Johns-Hopkins-CSSE-Archivs enden am **9. März 2023**. Diese Anwendung ist weder ein aktueller Lagebericht noch für medizinische oder klinische Entscheidungen bestimmt.

## Einblicke

### Übersicht

![Übersicht mit Kennzahlen, Verlauf und Länderrangliste](docs/screenshots/overview-desktop.png)

### Verlauf im Vergleich

![Neue Fälle pro Tag für fünf Länder im 7-Tage-Mittel](docs/screenshots/trends-desktop.png)

### Weltkarte

![Weltkarte mit bestätigten Fällen je Land](docs/screenshots/world-map-desktop.png)

### Heatmap

![Heatmap der neuen Fälle je Land und Woche](docs/screenshots/heatmap-desktop.png)

### Auf dem Handy

![Übersicht für Deutschland auf dem Handy](docs/screenshots/overview-mobile.png)

## Warum dieses Projekt?

Historische Fallzahlen sind leicht misszuverstehen, wenn Datenstand, Meldekorrekturen und methodische Grenzen nicht sichtbar sind. COVID Insights stellt deshalb nicht nur Kurven dar: Es verbindet Zeit, Geografie und Kennzahlen mit direkter Quellenangabe und erklärt, was die Daten aussagen – und was nicht.

Das Projekt ist zugleich ein technisches Beispiel für eine typisierte, clientseitige Datenpipeline und mehrere interaktive Visualisierungen ohne eigenes Backend.

## Funktionsumfang

| Ansicht       | Was du dort findest                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| **Übersicht** | Kennzahlen, Verlauf und Rangliste, weltweit oder für ein Land                                           |
| **Verlauf**   | Bis zu acht Länder oder alle Kontinente im Vergleich                                                    |
| **Heatmap**   | Wochenwerte der 20 Länder mit den höchsten Zahlen, vier Farbschemata, lineare oder logarithmische Skala |
| **Karte**     | Flächen, Kreise oder Punkte, nach Land oder Kontinent, mit Zeitleiste zum Abspielen                     |
| **Länder**    | Vollständige, durchsuchbare Rangliste für den gewählten Tag                                             |
| **Quellen**   | Herkunft, Methodik und Grenzen der Daten                                                                |

Land, Kennzahl und Zeitraum gelten für alle Ansichten und stehen in der Adresse. Jede Auswahl lässt
sich deshalb als Link teilen, zum Beispiel `?view=trends&metric=deaths&compare=DE,FR,IT`. Die Daten
der Auswahl lassen sich als CSV exportieren, und jedes Diagramm gibt es auch als Tabelle.

## Schnellstart

Benötigt werden Node.js **22.22.2+**, **24.15+** oder **26+** und eine Internetverbindung für die
Daten. API-Schlüssel oder eine `.env`-Datei gibt es nicht.

```bash
npm ci
npm run dev
```

| Befehl                     | Zweck                                                       |
| -------------------------- | ----------------------------------------------------------- |
| `npm run dev`              | Entwicklungsserver                                          |
| `npm run build`            | Typen prüfen und Produktionsdateien in `dist/` erzeugen     |
| `npm run preview`          | Produktionsbuild lokal ansehen                              |
| `npm run check`            | Format, Lint, Typen und Tests mit Abdeckung                 |
| `npm run test:e2e`         | Browser-Tests am Produktionsbuild, inklusive WCAG-Prüfung   |
| `npm run docs:screenshots` | Bilder für dieses README neu erzeugen, nach `npm run build` |

## Technik

| Bereich             | Eingesetzt                                                          |
| ------------------- | ------------------------------------------------------------------- |
| Oberfläche          | React 19, TypeScript 7, CSS mit Cascade Layers und Design-Tokens    |
| Diagramme und Karte | Recharts 3, D3 Geo, TopoJSON                                        |
| Daten               | Papa Parse, eigene Ländertabelle mit ISO-Codes                      |
| Build               | Vite 8                                                              |
| Qualität            | ESLint 10 mit Typinformationen, Prettier, Vitest 5, Playwright, axe |

```text
src/
├── app/        Zustand in der URL, Navigation, Filter
├── features/   Die sechs Ansichten
├── domain/     Archiv laden und prüfen, Länder, Auswertung. Ohne React
├── ui/         Wiederverwendbare Bausteine und Diagrammteile
├── lib/        Formate, Farben, Download
└── styles/     Tokens, Grundlagen, Layout, Komponenten
e2e/            Browser-Tests
legacy/         Frühere Streamlit-Anwendung
```

Aufbau und Entscheidungen beschreibt [docs/architecture.md](docs/architecture.md). Regeln für
Änderungen stehen in [CONTRIBUTING.md](CONTRIBUTING.md), Hinweise zur Sicherheit in
[SECURITY.md](SECURITY.md), alle Neuerungen im [CHANGELOG.md](CHANGELOG.md).

## Daten, Methodik und Grenzen

- **Quelle:** [CSSE COVID-19 Data Repository](https://github.com/CSSEGISandData/COVID-19) der Johns
  Hopkins University, festgelegt auf den letzten Commit des Archivs.
- **Zeitraum:** 22. Januar 2020 bis 9. März 2023. Neuere Werte gibt es nicht.
- **Neue Fälle** sind die Differenz zweier Tage. Korrekturen der Länder können negative Werte ergeben.
- **Genesene** wurden nur bis zum 4. August 2021 erfasst, in einigen Ländern kürzer oder nie. Danach
  steht „k. A.“ statt einer Null.
- **Aktive Fälle** sind bestätigte Fälle minus Todesfälle minus Genesene und haben dieselbe Lücke.
- **Summen** über mehrere Länder enthalten nur Länder mit Meldung.
- **Vergleiche** zwischen Ländern sind nur eingeschränkt belastbar, weil sie unterschiedlich testen
  und melden.
- Die Anwendung ist **kein medizinisches Entscheidungsinstrument**.

Die Quelldaten stehen unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die
Projektlizenz ersetzt keine Lizenzbedingungen der Daten, Bibliotheken oder Kartendaten.

## Lizenz

Der eigene Projektcode und die zugehörige Dokumentation stehen unter der **COVID Insights Test- und Evaluierungslizenz** in [`LICENSE`](LICENSE). Sie erlaubt ausschließlich private, nichtkommerzielle Prüf-, Lern- und Testzwecke. Kommerzielle Nutzung und produktiver Einsatz sind nicht gestattet. Diese projektspezifische Lizenz ist keine OSI-anerkannte Open-Source-Lizenz.

Die Lizenz bezieht sich nicht auf die separat lizenzierten Quelldaten, Drittanbieterpakete oder Kartendaten. Für diese gelten die jeweiligen Originalbedingungen. Der Lizenztext ist eine projektspezifische Vorlage und keine Rechtsberatung.
