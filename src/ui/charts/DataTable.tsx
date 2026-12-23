import type { Observation } from "../../domain/types";
import { formatDate, formatNumber } from "../../lib/format";

interface DataTableProps {
  readonly caption: string;
  readonly columns: readonly { readonly key: string; readonly label: string }[];
  readonly rows: readonly {
    readonly date: string;
    readonly values: Readonly<Record<string, Observation>>;
  }[];
}

/** The text alternative of a chart: month-end values, collapsed until somebody needs them. */
export function DataTable({ caption, columns, rows }: DataTableProps) {
  return (
    <details className="data-table">
      <summary>Als Tabelle anzeigen</summary>
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- keyboard scrolling */}
      <div aria-label={caption} className="table-scroll" role="region" tabIndex={0}>
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Datum</th>
              {columns.map(({ key, label }) => (
                <th key={key} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ date, values }) => (
              <tr key={date}>
                <th scope="row">{formatDate(date)}</th>
                {columns.map(({ key }) => (
                  <td key={key}>{formatNumber(values[key] ?? null)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
