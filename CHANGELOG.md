# Änderungen

Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/).

## [Unveröffentlicht]

### Behoben

- „Aktive Fälle“ waren ab August 2021 um ein Vielfaches zu hoch, weil fehlende Genesenen-Meldungen
  als null Genesene zählten. Nicht gemeldete Werte erscheinen jetzt als „k. A.“ und bleiben im
  CSV-Export leer.
- Südsudan und die Salomonen fehlten auf der Weltkarte. Bosnien und Herzegowina, Kosovo, Taiwan,
  Timor-Leste und die Vatikanstadt waren keinem Kontinent zugeordnet.
- Ein Datum außerhalb des Archivs setzte alle Kennzahlen auf null.
- Das 7-Tage-Mittel ignorierte am Anfang eines Zeitraums die Tage davor.
- Die Suche im Ländervergleich zeigte falsche Rangnummern.
- Zeitachsen wiederholten bei kurzen Zeiträumen denselben Monat.
- „Daten neu laden“ war während des Ladens nicht mit der Tastatur erreichbar.
- Auf Tablets nahm die Navigation zu viel Platz ein, auf kleinen Handys ragten Beschriftungen heraus.
- In der Zeitreise lief das Datum über dem Text weiter, während der Text noch vom Kapitel sprach. Jetzt
  gehört das Kapiteldatum zum Text und das laufende Datum zu den Zahlen.
- Der Regler der Zeitreise sprang durch Rundungsfehler an manchen Tagen auf den Vortag zurück.
- Kurz nach einer Veröffentlichung zeigten schon geöffnete oder zwischengespeicherte Seiten statt
  mancher Ansichten nur eine Fehlermeldung. Jetzt laden sie sich einmal selbst neu.
- Suchfelder reagierten nur in der Mitte auf Tippen und Klicken.
- Auf Handys mit weniger als 375 Pixeln Breite lagen manche Knöpfe und das Suchfeld der Länderauswahl
  teilweise außerhalb des Bildschirms.
- In dunklen Zellen der Heatmap blitzten Reste der verborgenen Zahlen auf.
- Auf manchen Bildschirmen und beim Vergrößern zogen sich helle Linien durch die Heatmap.
- Auf Tablets zeigte der Weg von der Zeitreise zu den Lichtern nur ein Symbol statt der Beschriftung.
- Auf mittelgroßen Bildschirmen nutzten Zeitverlauf und Ländervergleich nur die halbe Breite.

### Hinzugefügt

- Lichtermeer: Jedes Licht steht für 1.000 bestätigte Fälle, jedes weiße für 1.000 Todesfälle. Die
  Lichter tragen die Zeitreise und lassen sich in einer eigenen Ansicht zu Globus, Karte, Welle, Ländern
  und Meer formen, für jeden Tag und jedes Land.
- Klang aus den Daten, auf Wunsch zuschaltbar, und Bilder des Lichtermeers zum Speichern.
- Zeitreise als Einstieg: Ein Globus erzählt die Pandemie in sieben Kapiteln, mit Belegen für jedes
  Ereignis. Links mit Filtern öffnen weiterhin die Übersicht.
- Zusammenfassung in ganzen Sätzen und kleine Verlaufslinien in der Übersicht.
- Dunkler Modus nach Einstellung des Geräts, dazu ein Schalter für die eigene Wahl.
- Sanfte Übergänge zwischen den Ansichten.
- Ansicht und Filter stehen in der Adresse: Links lassen sich teilen, die Zurück-Taste funktioniert.
- Deutsche Ländernamen, Werte als Tabelle unter jedem Diagramm, Tooltips in Karte und Heatmap.
- Bedienung per Tastatur und Screenreader nach WCAG 2.2 AA, automatisch geprüft.
- Wiederholung bei Netzwerkfehlern und eine verständliche Meldung, wenn eine Ansicht abstürzt.
- Tests für Fachlogik, App und Browser, CI, CodeQL und Dependabot.
- Live-Demo auf GitHub Pages, automatisch veröffentlicht nach bestandenen Tests.

### Geändert

- Übersicht und Verlauf öffnen schneller. Diagramme messen nicht mehr die Beschriftung jedes einzelnen
  Tages, und Summen über alle Länder entstehen in einem Durchgang.
- Die Archivdateien werden schon mit der Seite angefordert statt erst nach dem Start der Anwendung.
- Alle Abhängigkeiten auf dem neuesten Stand, darunter TypeScript 7 und Lucide 1.
- `App.tsx` ist in Fachlogik, App-Schicht, Ansichten und Bausteine aufgeteilt.
- Kontinente folgen UN M49. Zypern und Georgien zählen dadurch zu Asien.
- Das 7-Tage-Mittel gibt es nur noch für Tageswerte. Auf aufsummierten Zahlen sagt es nichts aus.
- Der Ländervergleich ist auf acht Länder begrenzt, mit geprüften Farben für Farbfehlsichtige.
- Schriften liegen in der Anwendung, statt von Google geladen zu werden.
- Archivierte Streamlit-Anwendung auf aktuelle Python-Pakete gehoben.

### Entfernt

- `country-data` und `react-simple-maps`, ersetzt durch eine geprüfte Ländertabelle und D3.
- Profil-Schaltfläche und Nutzeranzeige ohne Funktion.
- Gespeicherte Webseite von Natural Earth in `legacy`, die beim Öffnen unverschlüsselt Skripte nachlud.
  Ein Link auf die Originalseite ersetzt sie.
- Ungenutzte Python-Pakete der archivierten Anwendung, darunter `orjson` mit bekannten
  Sicherheitslücken ohne verfügbare Korrektur.
