<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="" />

# COVID Insights

**Drei Jahre Pandemie in gut einer Minute verstehen, dann selbst erkunden: 201 Länder und Einheiten**

[![Live-Demo](https://img.shields.io/website?url=https%3A%2F%2Fwm87.github.io%2Fcovid-insights-dashboard%2F&label=Live-Demo&up_message=online&down_message=offline&style=flat-square)](https://wm87.github.io/covid-insights-dashboard/)
[![CI](https://img.shields.io/github/actions/workflow/status/wm87/covid-insights-dashboard/ci.yml?branch=main&label=CI&style=flat-square)](https://github.com/wm87/covid-insights-dashboard/actions/workflows/ci.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/wm87/covid-insights-dashboard/codeql.yml?branch=main&label=CodeQL&style=flat-square)](https://github.com/wm87/covid-insights-dashboard/actions/workflows/codeql.yml)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG_2.2_AA-automatisch_gepr%C3%BCft-5667e8?style=flat-square)](e2e/accessibility.spec.ts)
[![Lizenz](https://img.shields.io/badge/Lizenz-Test_und_Evaluierung-5a6478?style=flat-square)](LICENSE)

### [Live-Demo öffnen](https://wm87.github.io/covid-insights-dashboard/)

[Schnellstart](#schnellstart) · [Funktionen](#funktionen) · [Architektur](docs/architecture.md) · [Mitarbeiten](CONTRIBUTING.md) · [Änderungen](CHANGELOG.md)

<a href="https://wm87.github.io/covid-insights-dashboard/">
  <img src="docs/screenshots/story-desktop.png" width="900" alt="Letztes Kapitel der Zeitreise: ein Meer aus 676.472 Lichtern, eines je 1.000 bestätigte Fälle, darüber ein Stern je 1.000 Todesfälle. Ein Klick öffnet die Live-Demo." />
</a>

</div>

> [!IMPORTANT]
> **Historisches Archiv, kein Live-Monitoring.** Die Daten der Johns Hopkins University enden am 9. März 2023. Sie eignen sich nicht für medizinische Entscheidungen.

## Direkt einsteigen

Jede Ansicht hat eine eigene Adresse. Diese Links öffnen die Live-Demo mit fertiger Auswahl:

| Frage                                    | Ansicht                                                                                                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Was ist in den drei Jahren passiert?     | [Zeitreise](https://wm87.github.io/covid-insights-dashboard/)                                                                                                  |
| Wie viel sind 676 Millionen Fälle?       | [Lichtermeer](https://wm87.github.io/covid-insights-dashboard/?view=lights)                                                                                    |
| Wie verlief die Pandemie in Deutschland? | [Übersicht Deutschland](https://wm87.github.io/covid-insights-dashboard/?metric=newConfirmed&country=DE)                                                       |
| Wen traf die Omikron-Welle wann?         | [Vier Länder im Vergleich](https://wm87.github.io/covid-insights-dashboard/?view=trends&metric=newConfirmed&from=2021-12-01&to=2022-05-31&compare=DE,FR,IT,GB) |
| Wo gab es die meisten Todesfälle?        | [Weltkarte](https://wm87.github.io/covid-insights-dashboard/?view=map&metric=deaths)                                                                           |
| Wann hatten die Länder ihre Wellen?      | [Heatmap](https://wm87.github.io/covid-insights-dashboard/?view=heatmap&metric=newConfirmed)                                                                   |
| Wie unterscheiden sich die Kontinente?   | [Kontinente im Verlauf](https://wm87.github.io/covid-insights-dashboard/?view=trends&metric=deaths&group=continent)                                            |

## Funktionen

- **Ein Licht für je 1.000 Fälle:** 676.472 Lichter zeigen, wie viel das ist. Dieselben Lichter werden
  zu Globus, Karte, Welle, Ländern und Meer. Weiße Lichter stehen für die Todesfälle.
- **Zeitreise zum Einstieg:** Die Lichter erzählen die Pandemie in sieben Kapiteln. Anhalten, durch die
  Wellen ziehen und die Erde von Hand drehen geht jederzeit. Alle Zahlen stammen aus dem Archiv, jedes
  Ereignis nennt seine Quelle.
- **Zum Hören:** Auf Wunsch wird aus den Wellen Klang. Er entsteht im Browser aus denselben Zahlen.
- **In einfachen Worten:** Die Übersicht fasst jedes Land in wenigen Sätzen zusammen.
- **Dein Tag, dein Land:** Im Lichtermeer lässt sich jeder Tag und jedes Land wählen und als Bild
  speichern.
- **Sechs Ansichten zum Vertiefen:** Übersicht, Verlauf, Heatmap, Karte, Länder und Quellen, alle mit
  denselben Filtern für Land, Kennzahl und Zeitraum.
- **Hell und dunkel:** Die Anwendung folgt der Einstellung deines Geräts. Ein Schalter oben rechts ändert
  das.
- **Teilbar:** Die Auswahl steht in der Adresse. Links, Lesezeichen und die Zurück-Taste
  funktionieren wie erwartet.
- **Ehrlich bei Lücken:** Nicht gemeldete Werte heißen „k. A.“ und werden nie als null gerechnet.
- **Für alle bedienbar:** Tastatur, Screenreader und Handy. Jedes Diagramm gibt es auch als Tabelle,
  die Linienfarben sind auf Farbfehlsichtigkeit geprüft. Wer
  im Gerät weniger Bewegung eingestellt hat, sieht ruhige Bilder. Schwächere Geräte zeigen weniger
  Lichter, und die Seite sagt, wofür eines steht.
- **Zum Weiterrechnen:** CSV-Export für ein Land oder die ganze Welt.
- **Datensparsam:** Kein Konto, keine Cookies, kein Tracking. Außer der Seite selbst werden nur die
  Quelldaten von GitHub geladen. Gespeichert wird höchstens die Farbwahl, und nur im eigenen Browser.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/lights-countries.png" alt="Lichtermeer in der Form Länder: jede Scheibe ein Land, mit Jahresringen aus den Wellen" /></td>
    <td width="50%"><img src="docs/screenshots/lights-map.png" alt="Lichtermeer in der Form Karte am 8. Mai 2021: Indien leuchtet hell" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Länder</strong>: Wellen als Jahresringe, die Fläche zeigt die Fälle</td>
    <td align="center"><strong>Karte</strong>: 8. Mai 2021, die Welle in Indien</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/overview-desktop.png" alt="Übersicht für Deutschland mit Zusammenfassung, Kennzahlen, Verlauf und Rangliste" /></td>
    <td width="50%"><img src="docs/screenshots/world-map-desktop.png" alt="Weltkarte mit bestätigten Fällen je Land im dunklen Modus" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Übersicht</strong>: das Wichtigste in ganzen Sätzen</td>
    <td align="center"><strong>Karte</strong>: mit Zeitleiste zum Abspielen, hier dunkel</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/trends-desktop.png" alt="Neue Fälle pro Tag für fünf Länder im 7-Tage-Mittel" /></td>
    <td width="50%"><img src="docs/screenshots/heatmap-desktop.png" alt="Heatmap der neuen Fälle je Land und Woche" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Verlauf</strong>: bis zu acht Länder oder alle Kontinente</td>
    <td align="center"><strong>Heatmap</strong>: 20 Länder, Woche für Woche</td>
  </tr>
</table>

<div align="center">
  <img src="docs/screenshots/story-mobile.png" width="260" alt="Die Zeitreise auf dem Handy" />
  <br />
  <strong>Handy</strong>: alles auf einem Bildschirm, Navigation in Daumennähe
</div>

## Schnellstart

Benötigt wird Node.js **22.22.2+**, **24.15+** oder **26+**. API-Schlüssel oder eine `.env`-Datei
gibt es nicht.

```bash
git clone https://github.com/wm87/covid-insights-dashboard.git
cd covid-insights-dashboard
npm ci
npm run dev
```

| Befehl                     | Zweck                                                     |
| -------------------------- | --------------------------------------------------------- |
| `npm run dev`              | Entwicklungsserver starten                                |
| `npm run build`            | Typen prüfen und Produktionsdateien in `dist/` erzeugen   |
| `npm run preview`          | Produktionsbuild lokal ansehen                            |
| `npm run check`            | Format, Lint, Typen und Tests mit Abdeckung               |
| `npm run test:e2e`         | Browser-Tests am Produktionsbuild, inklusive WCAG-Prüfung |
| `npm run docs:screenshots` | Bilder dieser Seite neu erzeugen, nach `npm run build`    |

## Technik

| Bereich             | Eingesetzt                                                          |
| ------------------- | ------------------------------------------------------------------- |
| Oberfläche          | React 19, TypeScript 7, CSS mit Cascade Layers und Design-Tokens    |
| Diagramme und Karte | Recharts 3, D3 Geo, TopoJSON, Lichter mit WebGL 2 ohne Bibliothek   |
| Daten               | Papa Parse, eigene Ländertabelle mit ISO-Codes                      |
| Build               | Vite 8                                                              |
| Qualität            | ESLint 10 mit Typinformationen, Prettier, Vitest 5, Playwright, axe |

Die Anwendung läuft vollständig im Browser. Sie lädt drei CSV-Dateien, prüft sie und rechnet lokal:

```mermaid
flowchart LR
  archive["Johns-Hopkins-Archiv<br/>3 CSV-Dateien"] --> check["Prüfen und<br/>Lücken kennzeichnen"]
  check --> analytics["Auswerten"]
  url["Adresse<br/>Ansicht und Filter"] --> views["Zeitreise und<br/>sechs Ansichten"]
  analytics --> views
```

```text
src/
├── app/        Zustand in der URL, Navigation, Filter
├── features/   Zeitreise, Lichtermeer und Ansichten
├── lights/     Lichter berechnen, zeichnen und hörbar machen
├── domain/     Archiv laden und prüfen, Länder, Auswertung. Ohne React
├── ui/         Wiederverwendbare Bausteine und Diagrammteile
├── lib/        Formate, Farben, Download
└── styles/     Tokens, Grundlagen, Layout, Komponenten
e2e/            Browser-Tests
legacy/         Frühere Streamlit-Anwendung
```

Die Entscheidungen dahinter erklärt [docs/architecture.md](docs/architecture.md).

## Qualität und Veröffentlichung

Jede Änderung durchläuft in der CI Format, Lint, Typprüfung, Tests unter drei Node-Versionen,
Browser-Tests auf Desktop und Handy, eine WCAG-Prüfung aller Ansichten in Hell und Dunkel, CodeQL und eine Prüfung neuer
Abhängigkeiten. Nach einem Push auf `main` geht der getestete Build automatisch als
[Live-Demo](https://wm87.github.io/covid-insights-dashboard/) online. Sicherheitslücken meldest du bitte wie in [SECURITY.md](SECURITY.md)
beschrieben.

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
