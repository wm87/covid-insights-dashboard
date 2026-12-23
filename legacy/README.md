# Archivierte Streamlit-Version

Die frühere Python-/Streamlit-Anwendung und ihre Originaldateien sind hier archiviert. Im Dezember 2026 wurden nur die Abhängigkeiten und vier veraltete Aufrufe aktualisiert. Die aktive Anwendung befindet sich im Projektstamm und verwendet React, TypeScript und Vite.

Die Anwendung lässt sich mit den Python-Abhängigkeiten aus `requirements.txt` in diesem Verzeichnis starten (geprüft mit Python 3.14 und 3.15): `streamlit run covid_dashboard.py`. Die Pfade zum Natural-Earth-Shapefile bleiben innerhalb dieses Verzeichnisses erhalten.

## Kartendaten

Die Ländergrenzen (`ne_10m_admin_0_countries.*`, Version 5.1.1) stammen von [Natural Earth, Admin 0 – Countries, 1:10m](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/). Sie sind [gemeinfrei](https://www.naturalearthdata.com/about/terms-of-use/).
