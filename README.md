# LILY.exe — a small digital garden

Eine interaktive digitale Blumenwelt fürs Handy. Eine weiße Lilie wächst aus dem Boden, entfaltet sich Blatt für Blatt, bewegt sich im digitalen Wind und reagiert auf Berührungen. Kein Bild, kein Video: Die ganze Pflanze wird in Echtzeit berechnet (Three.js / WebGL2), mit automatischem 2D-Fallback.

---

## Inhalt

1. [Was passiert auf der Seite](#was-passiert-auf-der-seite)
2. [Veröffentlichen mit GitHub Pages (Schritt für Schritt)](#veröffentlichen-mit-github-pages-schritt-für-schritt)
3. [Den Link über Snapchat verschicken](#den-link-über-snapchat-verschicken)
4. [Später etwas ändern](#später-etwas-ändern)
5. [Lokal am PC ansehen und testen](#lokal-am-pc-ansehen-und-testen)
6. [Technik und Aufbau](#technik-und-aufbau)
7. [Browser-Hinweise und bekannte Grenzen](#browser-hinweise-und-bekannte-grenzen)
8. [Lizenzen](#lizenzen)

---

## Was passiert auf der Seite

| Bildschirm | Inhalt |
|---|---|
| **1 · Intro** | Dunkler Bildschirm, „LILY.exe“, „A small digital garden.“, eine dünne Ladelinie (zeigt echten Ladefortschritt), dann der Knopf **[ START EXPERIENCE ]**. |
| **2 · Übergang** | Der Hintergrund wird waldgrün, Lichtpartikel erscheinen, ein warmer Lichtschein entsteht, die Kamera fährt langsam nach oben. |
| **3 · The Bloom** | Phase 1 Stängel · 2 Blätter · 3 Knospe (reift von grün nach weiß, neigt sich zur Betrachterin) · 4 die sechs Blütenblätter öffnen sich nacheinander, Staubblätter erscheinen · 5 volle Form · 6 die Blume bewegt sich im Wind. Dauer bis zur fertigen Blüte: ca. 17 Sekunden. |

**Bedienung (alles per Touch, nichts braucht „Hover“):**

- **Blüte antippen:** Die getroffenen Blütenblätter federn nach, die Blüte wippt, kleine Lichtpartikel steigen auf (mit Ton: ein leiser Glockenton).
- **Daneben tippen:** ein paar Lichtpunkte an der Stelle und ein Hauch Wind.
- **Wischen:** dreht die Blume (mit Schwung); nach einer Weile kehrt sie sanft in die Ausgangsansicht zurück.
- **SETTINGS** (einziger Knopf, unten): der Baukasten.
  - **Lily:** Bestie (Standard), Casa Blanca, Stargazer, Tiger Lily, Easter Lily, Martagon, Black Beauty, Sunray. Die Blume verwandelt sich fließend.
  - **Color:** Blütenfarbe, Mitte, Spitzen, Sprenkel (Farbwähler), Sprenkel-Menge, Glitzer.
  - **Form:** Open, Curl, Width, Length, Ruffle, Size, Nod (Kopf hängen lassen), Leaves (4–14 Blätter).
  - **Scene:** Stimmung (Night, Dawn, Moon, Mist), Wind, Glow, Particles, Sound (startet **nie** von selbst).
  - **Regrow:** lässt die Lilie mit dem aktuellen Aussehen neu wachsen.
  - Die Einstellungen bleiben auf dem Gerät gespeichert. Wer etwas ändert, sieht die gewählte Art gestrichelt markiert („eigene Variante“).
- Tastatur: Tab erreicht alle Knöpfe, Enter auf der Blume „berührt“ sie, Esc schließt die Settings.

---

## Veröffentlichen mit GitHub Pages (Schritt für Schritt)

GitHub Pages ist kostenlos, braucht keine Kreditkarte und liefert automatisch HTTPS. Du brauchst nur ein kostenloses GitHub-Konto. Das Bauen der Seite übernimmt GitHub selbst (Datei `.github/workflows/deploy.yml`), du musst am PC nichts installieren.

### 1. GitHub öffnen

1. Gehe im Browser auf **https://github.com**.
2. Noch kein Konto? Rechts oben auf **Sign up** und den Schritten folgen (E-Mail bestätigen). Sonst **Sign in**.

### 2. Ein Repository erstellen

1. Rechts oben auf das **+** → **New repository**.
2. **Repository name:** `lily-exe` (der Name wird Teil des Links).
3. **Public** auswählen. (Pages ist im kostenlosen Konto nur für öffentliche Repositories verfügbar.)
4. Keine Häkchen bei README, .gitignore oder License setzen.
5. **Create repository** klicken.

### 3. GitHub Pages einschalten (einmalig, vor dem Hochladen)

1. Im neuen Repository oben auf **Settings** (Zahnrad).
2. Links in der Leiste auf **Pages**.
3. Unter **Build and deployment** → **Source** die Auswahl **GitHub Actions** wählen. Fertig, speichern ist nicht nötig.

### 4. Die Projektdateien hochladen

1. Zurück auf die Startseite des Repositories (oben auf **Code**).
2. Auf den Link **uploading an existing file** klicken (oder **Add file → Upload files**).
3. Öffne im Windows-Explorer den Projektordner `16 LILY EXE`.
4. Markiere **alles außer** den Ordnern `node_modules`, `dist` und `qa-output`. Hochgeladen werden also:
   `.github`, `public`, `src`, `tools`, `.gitignore`, `index.html`, `package.json`, `package-lock.json`, `README.md`, `vite.config.js` (und `CLAUDE.md`, wenn vorhanden).
5. Ziehe die markierten Dateien und Ordner in das Browserfenster. Warten, bis alle Dateien in der Liste stehen.
6. Unten auf **Commit changes** klicken.

> **Falls der Ordner `.github` nicht mit hochgeladen wurde** (prüfen: auf der Code-Seite muss ein Ordner `.github` stehen):
> **Add file → Create new file**, als Namen genau `.github/workflows/deploy.yml` eintippen (die Schrägstriche legen die Ordner an), den Inhalt der gleichnamigen Datei aus dem Projektordner hineinkopieren, **Commit changes**.

### 5. Warten und die Website finden

1. Oben auf den Reiter **Actions**. Dort läuft „Deploy to GitHub Pages“ (gelber Punkt = läuft, grüner Haken = fertig, rotes X = Fehler, siehe unten). Das dauert meist 1–2 Minuten.
2. Wenn der Haken grün ist: **Settings → Pages**. Oben steht **„Your site is live at …“** mit dem Link, z. B.
   **`https://DEIN-NAME.github.io/lily-exe/`**
   Der Link steht auch im fertigen Actions-Lauf beim Schritt „deploy“.

### 6. Den Link auf dem Smartphone testen

1. Den Link vom PC aufs Handy bringen (z. B. als Notiz an dich selbst schicken).
2. Am Handy öffnen: Intro erscheint → **START EXPERIENCE** → die Lilie wächst.
3. Antippen, WIND, SOUND, RESET ausprobieren. Für Ton: am iPhone den **Stumm-Schalter ausschalten** (Web-Audio folgt diesem Schalter).
4. Am besten genau so testen, wie sie es öffnen wird: den Link in Snapchat an dich selbst senden und dort antippen.

### Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Actions-Lauf rot bei „deploy“ oder „configure-pages“ | Schritt 3 vergessen. **Settings → Pages → Source: GitHub Actions**, dann in **Actions** den Lauf öffnen → **Re-run all jobs**. |
| Unter Actions steht gar kein Lauf | Der Ordner `.github` fehlt, siehe Hinweis in Schritt 4. |
| Seite zeigt 404 | 1–2 Minuten warten. Der Link muss mit `/lily-exe/` enden (Repository-Name). |
| Alte Version wird angezeigt | Seite neu laden. Die Link-Vorschau in Snapchat kann einige Zeit zwischengespeichert bleiben. |

---

## Den Link über Snapchat verschicken

1. Snapchat öffnen → **Chat** mit deiner Freundin.
2. Den Link (`https://DEIN-NAME.github.io/lily-exe/`) in das Textfeld einfügen und senden. Snapchat zeigt eine Vorschaukarte mit dem Lilienbild (`public/og-image.png`).
3. Alternativ als Snap: Snap aufnehmen → rechts das **Büroklammer-Symbol (Link)** → Link einfügen → senden.
4. Sie tippt den Link an, die Seite öffnet sich im Snapchat-Browser. Das ist getestet und vorgesehen.

---

## Später etwas ändern

**Am einfachsten direkt auf GitHub (ohne Programme):**

1. Im Repository die Datei öffnen, z. B. `src/config.js`.
2. Rechts oben auf den **Stift** (Edit) klicken, ändern, **Commit changes**.
3. GitHub baut und veröffentlicht automatisch neu (Reiter **Actions**, 1–2 Minuten). Der Link bleibt derselbe.

**Was man wo ändert:**

| Wunsch | Datei | Stelle |
|---|---|---|
| Lilienarten, „Bestie“, Stimmungen (Farben, Formwerte) | `src/core/looks.js` | `SPECIES`, `MOODS` |
| Texte (Titel, Untertitel, Knopf, Hinweis, Phasen-Namen) | `src/config.js` | `TEXT` |
| Farben der Oberfläche | `src/style.css` | `:root { --black … }` |
| Tempo der Phasen (Sekunden) | `src/config.js` | `TIMING` |
| Windstärke | `src/config.js` | `WIND` |
| Partikelmenge / Qualitätsstufen | `src/config.js` | `QUALITY` |
| Geometrie der Lilie (wie die Formwerte wirken) | `src/core/PlantModel.js` | `_writePetal` |
| Licht, Schatten, Bloom, Farbabstimmung | `src/render/Stage3D.js`, `src/render/shaders.js` | `_applyLook`, `compositeFrag` |
| Link-Vorschaubild | `public/og-image.png` | 1200 × 630 px, oder neu erzeugen: `node tools/qa.mjs social` |

**Mit Git am PC (für später, optional):** Mit *GitHub Desktop* (kostenlos) kann man den Projektordner als Repository öffnen. Änderungen erscheinen dort, dann **Commit to main** und **Push origin**. Danach veröffentlicht GitHub automatisch.

---

## Lokal am PC ansehen und testen

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.19.

```powershell
npm install
```

```powershell
npm run dev
```

Die Konsole zeigt zwei Adressen. `Local` ist für den PC, `Network` öffnet die Seite auf dem Handy im selben WLAN.

```powershell
npm run build
```

Erzeugt den fertigen Ordner `dist/` (das, was GitHub veröffentlicht).

**Automatischer Test** (headless Edge/Chrome, stumm, ändert nichts außerhalb des Projekts):

```powershell
npm run build; npm run qa
```

Er prüft 7 Bildschirmgrößen (320×568 bis 1440×900), den kompletten Ablauf in Echtzeit, Touch, alle Knöpfe, reduzierte Bewegung, Snapchat-Kennungen (iOS/Android), den 2D-Fallback, einen Browser ganz ohne WebGL und den Speicher nach mehreren Resets. Ergebnis: `qa-output/report.json` plus Screenshots.

Nützliche Adress-Zusätze zum Ausprobieren: `?renderer=2d` (2D-Fallback erzwingen), `?t=15` (direkt zu Sekunde 15), `?quality=low`, `?motion=reduce`, `?debug` (Debug-Zugriff über `window.__LILY`).

---

## Technik und Aufbau

- **Vite** (Build), **three.js** (WebGL2-Darstellung, wird erst nach dem Intro nachgeladen), **GSAP** (eine Zeitachse für alle Phasen; pausier- und zurücksetzbar), selbst gehostete Schriften (Cormorant Garamond, IBM Plex Mono).
- Die Lilie ist **prozedural**: Jedes Blütenblatt, jedes Blatt und der Stängel sind parametrische Flächen, die jeden Frame neu berechnet werden. Dadurch sind alle sechs Blütenblätter einzeln animierbar, reagieren einzeln auf Berührung und Wind und verwandeln sich fließend zwischen den Lilienarten.
- **Grafik-Pipeline:** Schattenkarte vom Hauptlicht (weiche Schatten der Blütenblätter aufeinander) → HDR-Szene mit Kantenglättung (MSAA) → Bloom (Glühen) → Komposition mit filmischer Tonwertkurve, Farbabstimmung je Stimmung, Vignette und feinem Korn.
- **Blütenblätter:** eigener Shader mit Adern, Papillen (kleine Erhebungen), Sprenkeln und Perlglitzer als echtes Relief (Bump-Mapping), Durchscheinen in der Blütenfarbe, Randlicht und wachsigem Glanz. Der Hintergrund hat unscharfe Garten-Lichter (Bokeh). Der Stängel steigt aus Bodennebel auf.
- Qualität passt sich dem Gerät an (Kantenglättung, Schattenauflösung, Bloom-Stufen, Pixeldichte, Partikel).

```
src/
├── main.js                     Start, Hauptschleife, Fallback-Logik
├── config.js                   Texte, Farben, Zeiten, Qualitätsstufen
├── style.css                   Oberfläche (Mobile First, Safe Areas, 100dvh)
├── core/
│   ├── looks.js                Lilienarten (inkl. Bestie), Stimmungen, Settings-Schema
│   ├── LookController.js       aktuelle Einstellungen, fließendes Überblenden, Speichern
│   ├── PlantModel.js           Geometrie der Lilie (unabhängig vom Renderer)
│   ├── PlantSim.js             Wind, Federn, Trägheit, Touch-Impulse
│   ├── CameraRig.js            Kamera je Bildformat + Projektion für Touch
│   └── state.js                animierbare Werte der Blüte
├── controllers/
│   ├── AnimationController.js  GSAP-Zeitachse Phase 1–6
│   ├── FlowerController.js     verbindet Zustand, Physik, Geometrie; Treffertest
│   ├── ParticleController.js   Lichtpartikel und Touch-Funken
│   ├── InteractionController.js Touch, Maus, Tastatur
│   ├── AudioController.js      synthetischer Klang (nur nach Tipp)
│   ├── UIController.js         Intro, Ladebalken, SETTINGS-Knopf und -Panel
│   ├── SettingsPanel.js        der Baukasten (Arten, Farben, Form, Szene)
│   └── PerformanceController.js Qualitätsstufe + automatisches Herunterregeln
├── render/
│   ├── Stage3D.js              WebGL2 / three.js
│   ├── Stage2D.js              Canvas-2D-Fallback (gleiche Lilie, facettiert)
│   ├── shaders.js              GLSL
│   └── textures.js             prozedurale Texturen
└── utils/
    ├── math.js                 Easing, Federn, Rauschen
    └── device.js               Geräte- und WebGL-Erkennung
```

**Leistung:** Qualitätsstufe nach Gerät (Pixeldichte, Partikelzahl, Geometrie-Auflösung). Wenn die Bildrate fällt, wird stufenweise heruntergeregelt: Pixeldichte → Partikel → 30 fps. Im Hintergrund-Tab läuft nichts. Bei Verlust des WebGL-Kontexts (z. B. Speicherdruck auf iOS) wechselt die Seite automatisch auf 2D.

---

## Browser-Hinweise und bekannte Grenzen

- **iPhone (Safari und Snapchat):** WebGL2 ab iOS 15. Ältere Geräte bekommen automatisch die 2D-Version. Ton nur bei ausgeschaltetem Stumm-Schalter.
- **„Bewegung reduzieren“** (iOS/Android/Windows): Die Lilie wächst trotzdem, aber die Kamera bleibt ruhig, Parallaxe aus, Wind und Touch-Reaktionen sind deutlich sanfter.
- **Getestet** wurde automatisiert in Microsoft Edge (Chromium) mit Handy-Emulation, inklusive Snapchat-Kennungen. **Nicht** auf echten iPhones/Android-Geräten und nicht in der echten Snapchat-App getestet. Bitte vor dem Verschicken einmal selbst am Handy öffnen (Schritt 6).
- Firefox und Safari am Desktop: nicht automatisiert getestet. Die Seite nutzt nur Standard-WebGL2 und Canvas, Probleme sind dort nicht zu erwarten.

---

## Lizenzen

- three.js: MIT · GSAP: kostenlose Standardlizenz (seit 2025 für alle Zwecke frei) · Cormorant Garamond und IBM Plex Mono: SIL Open Font License.
- Keine fremden Bilder, Videos oder Klänge: Lilie, Texturen, Vorschaubild und Ton werden vom Code selbst erzeugt.
