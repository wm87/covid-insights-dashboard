import type { ViewProps } from "../../app/viewProps";
import { CHAPTERS } from "../story/chapters";
import { formatDate, formatNumber } from "../../lib/format";
import { PanelHeader } from "../../ui/PanelHeader";

export function SourcesView({ dataset }: ViewProps) {
  return (
    <div className="sources-grid">
      <section className="panel prose">
        <PanelHeader title="Herkunft der Daten" />
        <p>
          Das Dashboard zeigt historische Zeitreihen aus dem COVID-19 Data Repository des Center for
          Systems Science and Engineering (CSSE) der Johns Hopkins University. Dein Browser lädt die
          drei Quelldateien direkt von GitHub, festgelegt auf den letzten Stand des Archivs.
        </p>
        <dl className="facts">
          <div>
            <dt>Erster Tag</dt>
            <dd>{formatDate(dataset.dates[0] ?? "")}</dd>
          </div>
          <div>
            <dt>Letzter Tag</dt>
            <dd>{formatDate(dataset.dates.at(-1) ?? "")}</dd>
          </div>
          <div>
            <dt>Länder und Einheiten</dt>
            <dd>{formatNumber(dataset.countries.length)}</dd>
          </div>
        </dl>
        <p>
          <a href="https://github.com/CSSEGISandData/COVID-19">Datenarchiv auf GitHub</a>
          {" · "}
          <a href="https://creativecommons.org/licenses/by/4.0/deed.de">Datenlizenz CC BY 4.0</a>
        </p>
        <h3>Ereignisse der Zeitreise</h3>
        <ul>
          {CHAPTERS.flatMap(({ date, title, source }) =>
            source
              ? [
                  <li key={date}>
                    {title}, {formatDate(date)}: <a href={source.url}>{source.label}</a>
                  </li>,
                ]
              : [],
          )}
        </ul>
      </section>

      <section className="panel prose">
        <PanelHeader title="Methodik und Grenzen" />
        <ul>
          <li>Provinzen und Bundesstaaten sind je Land zusammengefasst.</li>
          <li>
            Neue Fälle sind die Differenz zweier Tage. Korrekturen der Länder können deshalb
            negative Tageswerte ergeben.
          </li>
          <li>Aktive Fälle sind bestätigte Fälle minus Todesfälle minus Genesene.</li>
          <li>
            Genesene wurden nur bis zum 4. August 2021 erfasst, in einigen Ländern kürzer oder nie.
            Danach zeigt das Dashboard „k. A.“ statt einer Null, auch bei den aktiven Fällen.
          </li>
          <li>
            Summen über mehrere Länder enthalten nur Länder mit Meldung. Bei Genesenen und aktiven
            Fällen liegen sie deshalb zu niedrig.
          </li>
          <li>Kontinente folgen der Einteilung der Vereinten Nationen (UN M49).</li>
          <li>
            Im Lichtermeer zählt jedes Land für sich, angebrochene Tausend fallen weg. Wo ein Licht
            innerhalb seines Landes liegt, ist Zufall, denn das Archiv nennt keine Orte.
          </li>
          <li>Ein Fall ist nicht dasselbe wie ein Mensch: Viele haben sich mehrmals angesteckt.</li>
          <li>
            Länder testen und melden unterschiedlich. Vergleiche sind nur eingeschränkt belastbar.
          </li>
          <li>Die Daten eignen sich nicht für medizinische Entscheidungen.</li>
        </ul>
      </section>
    </div>
  );
}
