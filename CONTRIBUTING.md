# Contributing / Beitragen

Vielen Dank für dein Interesse am Pixel Character Creator 2D! 🎨

## 🌍 Sprache

Die Projektdokumentation ist auf Deutsch. Code-Kommentare und Commit-Messages können auf Deutsch oder Englisch sein.

---

## 🚀 Schnellstart für Entwickler

### Voraussetzungen

- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/)
- Ein Texteditor (VS Code empfohlen)
- Git

### Setup

```bash
# 1. Fork erstellen (auf GitHub)

# 2. Dein Fork klonen
git clone https://github.com/DEIN-USERNAME/pixel-character-creator-2d.git
cd pixel-character-creator-2d

# 3. Container starten
docker compose up -d

# 4. Im Browser öffnen
open http://localhost:8080
```

### Entwicklungs-Workflow

```bash
# Änderungen an src/ machen

# Container neu bauen
docker compose up -d --build

# Browser neuladen (Hard Refresh: Ctrl+Shift+R)
```

> 💡 **Tipp**: Für schnelleres Entwickeln kannst du auch direkt einen lokalen Webserver nutzen:
> ```bash
> cd src && python3 -m http.server 8080
> ```

---

## 📋 Wie kann ich beitragen?

### 🐛 Bug melden

1. Prüfe zuerst die [existierenden Issues](../../issues)
2. Erstelle ein [neues Issue](../../issues/new?template=bug_report.md)
3. Beschreibe das Problem so detailliert wie möglich:
   - Was hast du erwartet?
   - Was ist passiert?
   - Welches Gerät/Browser?
   - Schritte zum Reproduzieren

### 💡 Feature vorschlagen

1. Prüfe die [Roadmap](README.md#-roadmap) und existierende Issues
2. Erstelle ein [Feature Request](../../issues/new?template=feature_request.md)
3. Beschreibe den Anwendungsfall

### 🔧 Code beitragen

1. **Issue suchen** — Suche ein Issue mit dem Label `good first issue` oder `help wanted`
2. **Fork erstellen** — Klicke auf "Fork" auf GitHub
3. **Branch erstellen** — `git checkout -b feature/mein-feature`
4. **Änderungen machen** — Siehe Coding-Guidelines unten
5. **Testen** — Stelle sicher, dass alles funktioniert
6. **Commit** — `git commit -m "feat: Beschreibung der Änderung"`
7. **Push** — `git push origin feature/mein-feature`
8. **Pull Request** — Erstelle einen PR gegen den `main`-Branch

---

## 📐 Coding-Guidelines

### Grundregeln

- **Vanilla JavaScript** — Keine Frameworks, keine npm-Packages, keine Build-Tools
- **ES5-kompatibel** — Verwende `var` statt `let`/`const`, keine Arrow-Functions, keine Template-Literals
- **IIFE-Module** — Jede Datei ist ein sofort aufgerufener Funktionsausdruck (Revealing Module Pattern)
- **Strict Mode** — Jede Datei beginnt mit `'use strict';`

### Code-Stil

```javascript
/* dateiname.js - Kurze Beschreibung */
'use strict';

var ModuleName = (function() {

    /**
     * Beschreibung der Funktion
     * @param {number} x - Beschreibung
     * @param {number} y - Beschreibung
     * @returns {Object} Beschreibung
     */
    function myFunction(x, y) {
        var result = x + y;
        return { value: result };
    }

    // Öffentliche API
    return {
        myFunction: myFunction
    };
})();
```

### Namenskonventionen

| Element | Konvention | Beispiel |
|---------|-----------|----------|
| Dateien | `kebab-case.js` | `drawing-engine.js` |
| Module | `PascalCase` | `DrawingEngine` |
| Funktionen | `camelCase` | `screenToPixel()` |
| Variablen | `camelCase` | `currentFrame` |
| Konstanten | `UPPER_SNAKE_CASE` | `MAX_HISTORY` |
| CSS-Klassen | `kebab-case` | `.tool-panel` |
| CSS-Variablen | `--kebab-case` | `--bg-dark` |
| HTML-IDs | `kebab-case` | `#main-canvas` |

### Dateistruktur

- **Neue Features** → Eigene JS-Datei in `src/js/`
- **UI-Elemente** → In `src/index.html` hinzufügen
- **Styling** → In `src/css/style.css` (oder neue CSS-Datei)
- **Dokumentation** → In `docs/`

### Wichtige Regeln

1. **Keine externen Abhängigkeiten** — Alles wird selbst implementiert
2. **Touch-Support** — Jedes neue UI-Element muss touch-freundlich sein (min. 44×44px)
3. **Performance** — Verwende `requestAnimationFrame` statt `setInterval` für Rendering
4. **Pixel-Perfect** — Keine Anti-Aliasing-Artefakte (`imageSmoothingEnabled = false`)
5. **Undo-Support** — Jede zeichnerische Aktion muss rückgängig machbar sein

---

## 📝 Commit-Messages

Wir verwenden [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]
```

### Types

| Type | Beschreibung |
|------|-------------|
| `feat` | Neues Feature |
| `fix` | Bug-Fix |
| `docs` | Nur Dokumentation |
| `style` | Formatierung (kein Code-Change) |
| `refactor` | Code-Refactoring |
| `perf` | Performance-Verbesserung |
| `test` | Tests hinzufügen/ändern |
| `chore` | Build, CI, Dependencies |

### Beispiele

```
feat(tools): Dithering-Brush hinzufügen
fix(export): GIF-Encoder Transparenz-Bug beheben
docs(readme): iPad-Setup-Anleitung ergänzen
refactor(drawing): Bresenham-Algorithmus optimieren
```

---

## 🧪 Testen

Da wir keine Test-Frameworks verwenden, testen wir manuell:

### Checkliste vor dem PR

- [ ] **Zeichnen** — Stift, Radierer, Fülleimer funktionieren
- [ ] **Shapes** — Linie, Rechteck, Kreis zeichnen korrekt
- [ ] **Ebenen** — Hinzufügen, Löschen, Sichtbarkeit, Merge funktionieren
- [ ] **Animation** — Frames hinzufügen/löschen, Play/Stop, Onion Skinning
- [ ] **Export** — PNG, Spritesheet, GIF, Projekt speichern/laden
- [ ] **Undo/Redo** — Mindestens 5 Aktionen rückgängig/wiederholen
- [ ] **Zoom** — Mausrad-Zoom, Pinch-Zoom (Touch)
- [ ] **Touch** — Auf Touch-Gerät getestet (oder Chrome DevTools Touch-Simulation)
- [ ] **Responsive** — Bei verschiedenen Fenstergrößen kein Layout-Bruch
- [ ] **Keine Console-Errors** — Browser-Konsole ist sauber

### Browser-Kompabilität

Bitte teste in mindestens einem:
- Safari (iPad) — **Primäres Zielgerät**
- Chrome (Desktop)
- Firefox (Desktop)

---

## 🏷️ Issue-Labels

| Label | Beschreibung |
|-------|-------------|
| `bug` | Fehler im bestehenden Code |
| `feature` | Neues Feature |
| `enhancement` | Verbesserung eines bestehenden Features |
| `good first issue` | Guter Einstieg für neue Contributors |
| `help wanted` | Hilfe erwünscht |
| `documentation` | Dokumentation |
| `ipad` | iPad/Touch-spezifisch |
| `performance` | Performance-Thema |
| `export` | Export-Funktionen |
| `animation` | Animations-System |

---

## ❓ Fragen?

Erstelle ein [Issue](../../issues) mit dem Label `question` oder starte eine [Discussion](../../discussions).

---

Vielen Dank für jeden Beitrag! 🙏
