# Mitarbeiten

## Einrichten

```bash
npm ci
npm run dev
```

Benötigt wird Node.js 22.22.2+, 24.15+ oder 26+. Die CI verwendet die Version aus `.nvmrc`.

## Vor jedem Pull Request

```bash
npm run check      # Format, Lint, Typen, Tests mit Abdeckung
npm run test:e2e   # Produktionsbuild im Browser, inklusive WCAG-Prüfung
```

Die Browser-Tests nutzen lokal das installierte Chrome. Einen anderen Browser wählst du mit
`PLAYWRIGHT_CHANNEL`, zum Beispiel `msedge`.

## Regeln

- **Fehlende Werte sind `null`, nie `0`.** Das Archiv hat Lücken, und eine Null wäre eine Aussage.
- **Fachlogik gehört nach `src/domain`** und kennt weder React noch den Browser. So bleibt sie ohne
  Oberfläche testbar.
- **Filter und Ansicht stehen in der URL**, nicht in zusätzlichem React-Zustand.
- **Farben kommen aus `tokens.css`, `metrics.ts` oder `color.ts`.** Die Reihenfolge der Linienfarben
  ist auf Farbfehlsichtigkeit geprüft. Eine neunte Farbe gibt es bewusst nicht.
- **Neue Länder oder Namen** trägst du in `src/domain/countries.ts` ein. Die Tests prüfen, ob jede
  Fläche der Karte zugeordnet ist.
- **Ein behobener Fehler bekommt einen Test**, der ohne die Korrektur fehlschlägt.
