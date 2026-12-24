# Sicherheit

## Eine Schwachstelle melden

Bitte melde Schwachstellen nicht öffentlich, sondern auf GitHub über **Security → Report a
vulnerability** in diesem Repository.

## Was die Anwendung absichert

- Es gibt keinen Server, keine Anmeldung, keine Cookies und keine gespeicherten Nutzerdaten. Nur die
  Wahl zwischen hell und dunkel merkt sich der Browser selbst (`localStorage`).
- Eine Content Security Policy erlaubt nur eigene Skripte, Stile und Schriften sowie Abrufe von
  `raw.githubusercontent.com`. Trusted Types sind Pflicht. Ein Browser-Test prüft, dass keine andere
  Adresse angesprochen wird.
- Die Quelldaten sind auf einen festen Commit des Archivs festgelegt.
- GitHub Actions sind auf Commit-Hashes festgelegt und laufen mit Leserechten.

## Beim Veröffentlichen beachten

Die Richtlinie steht als `<meta>`-Element in der Seite. Zwei Angaben funktionieren nur als
HTTP-Header und gehören in die Konfiguration des Webservers:

```http
Content-Security-Policy: frame-ancestors 'none'
X-Content-Type-Options: nosniff
```

GitHub Pages erlaubt keine eigenen Header. Für die Live-Demo ist das vertretbar, weil sie weder
Anmeldung noch Formulare mit Folgen enthält.
