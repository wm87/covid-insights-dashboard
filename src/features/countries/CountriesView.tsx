import { useMemo, useState } from "react";
import type { ViewProps } from "../../app/viewProps";
import { rankCountries } from "../../domain/analytics";
import { findCountryByArchiveName } from "../../domain/countries";
import { METRIC_INFO } from "../../domain/metrics";
import { formatDate, matchesSearch } from "../../lib/format";
import { CountryRanking } from "../../ui/CountryRanking";
import { PanelHeader } from "../../ui/PanelHeader";
import { SearchField } from "../../ui/SearchField";

export function CountriesView({ dataset, state, range, update }: ViewProps) {
  const [query, setQuery] = useState("");
  const info = METRIC_INFO[state.metric];
  const ranking = useMemo(
    () => rankCountries(dataset, state.metric, range.toIndex),
    [dataset, state.metric, range.toIndex],
  );
  const matches = ranking.filter(({ archiveName }) =>
    matchesSearch(findCountryByArchiveName(archiveName)?.label ?? archiveName, query),
  );
  const missing = dataset.countries.length - ranking.length;

  return (
    <section className="panel">
      <PanelHeader
        description={`${info.label} am ${formatDate(range.to)}`}
        title="Alle Länder nach Wert"
      >
        <SearchField label="Land suchen" onChange={setQuery} value={query} />
      </PanelHeader>
      <p className="caveat" role="status">
        {matches.length} von {ranking.length} Ländern und Einheiten
        {missing > 0 && ` · ${missing} ohne Meldung für diesen Tag`}
      </p>
      {matches.length > 0 ? (
        <CountryRanking
          color={info.color}
          entries={matches}
          maximum={ranking[0]?.value ?? 0}
          onSelect={(code) => {
            update({ country: code });
          }}
          selectedCode={state.country}
        />
      ) : (
        <p className="empty">
          {ranking.length === 0
            ? "Für diesen Tag liegen keine Meldungen vor."
            : "Kein passendes Land gefunden."}
        </p>
      )}
    </section>
  );
}
