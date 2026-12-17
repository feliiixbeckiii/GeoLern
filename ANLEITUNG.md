# GeoLern – Einrichtung

## 1. App online stellen (GitHub Pages, kostenlos)
1. Auf https://github.com ein kostenloses Konto anlegen.
2. Oben rechts „+" → „New repository" → Name z. B. `geolern` → **Public** → „Create repository".
3. „uploading an existing file" anklicken und **alle Dateien aus diesem Ordner** hochladen → „Commit changes".
4. Im Repository: **Settings → Pages** → Source: „Deploy from a branch" → Branch `main`, Ordner `/ (root)` → Save.
5. Nach 1–2 Minuten ist die App erreichbar unter: `https://DEINNAME.github.io/geolern/`

## 2. Google-Drive-Sync einrichten (einmalig, ca. 10 Minuten)
1. https://console.cloud.google.com öffnen (mit deinem privaten Google-Konto) → neues Projekt „GeoLern".
2. **APIs & Dienste → Bibliothek** → „Google Drive API" suchen → **Aktivieren**.
3. **APIs & Dienste → OAuth-Zustimmungsbildschirm** (bzw. „Google Auth Platform"):
   - Nutzertyp **Extern**, App-Name „GeoLern", deine E-Mail eintragen.
   - Unter **Testnutzer / Zielgruppe** deine eigene Gmail-Adresse hinzufügen.
4. **APIs & Dienste → Anmeldedaten → Anmeldedaten erstellen → OAuth-Client-ID**:
   - Anwendungstyp: **Webanwendung**
   - **Autorisierte JavaScript-Quellen:** `https://DEINNAME.github.io`
   - Erstellen → die **Client-ID** (endet auf `.apps.googleusercontent.com`) kopieren.
5. In GeoLern: **Mehr → Google OAuth Client-ID** einfügen → „Jetzt synchronisieren".
6. Auf jedem weiteren Gerät: App öffnen, Client-ID eintragen, synchronisieren.

Hinweise:
- Die App nutzt nur den versteckten App-Ordner in Drive (Berechtigung `drive.appdata`) – sie sieht deine übrigen Drive-Dateien nicht.
- Da die Google-App im „Testmodus" läuft, zeigt Google bei der Anmeldung einen Warnhinweis („Google hat diese App nicht überprüft"). Über „Weiter" bestätigen – es ist deine eigene App.
- Synchronisiert wird per Knopfdruck. Am besten: Vor dem Lernen synchronisieren, danach wieder.

## 3. Als App installieren
- **iPhone/iPad:** In Safari öffnen → Teilen → „Zum Home-Bildschirm"
- **Android:** In Chrome öffnen → Menü ⋮ → „App installieren"
- **Windows:** In Edge/Chrome öffnen → Symbol „App installieren" in der Adressleiste

## Dateien
- `index.html` – Oberfläche · `app.js` – Funktionen · `data.js` – Module, Erdzeitalter, Minerale, Gesteine, Glossar
- `sw.js` – Offline-Funktion · `manifest.json` + Icons – Installation als App
