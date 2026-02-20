# 🏗️ Architektur

Technische Dokumentation der internen Architektur des Pixel Character Creator 2D.

---

## Übersicht

```
┌─────────────────────────────────────────────────────┐
│                     index.html                       │
│  ┌──────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Tool │  │    Canvas     │  │   Right Panel     │  │
│  │Panel │  │  Container    │  │  ┌─────────────┐  │  │
│  │      │  │ ┌──────────┐  │  │  │ Color Picker│  │  │
│  │  ✏️  │  │ │main-cvs  │  │  │  │ Palette     │  │  │
│  │  🧹  │  │ │overlay   │  │  │  │ Alpha       │  │  │
│  │  🪣  │  │ │grid      │  │  │  ├─────────────┤  │  │
│  │  📏  │  │ └──────────┘  │  │  │ Layers      │  │  │
│  │  ...│  │               │  │  │ 👁 Ebene 2  │  │  │
│  └──────┘  └──────────────┘  │  │ 👁 Ebene 1  │  │  │
│                               │  └─────────────┘  │  │
│  ┌────────────────────────────┴───────────────────┘  │
│  │              Timeline (Frames)                    │
│  │  ▶ ⏹ FPS:8 🧅  [F1][F2][F3][+ Frame]           │
│  └───────────────────────────────────────────────────│
└─────────────────────────────────────────────────────┘
```

---

## Modul-Architektur

Das Projekt verwendet das **Revealing Module Pattern** mit IIFEs. Jedes Modul ist eine selbstständige Einheit mit klar definierter öffentlicher API.

```
┌─────────┐     ┌──────────┐     ┌─────────┐
│  app.js │────▶│  ui.js   │────▶│ Canvas  │
│  (Main) │     │(Renderer)│     │  DOM    │
└────┬────┘     └──────────┘     └─────────┘
     │
     ├──────────▶ DrawingEngine (drawing.js)
     │                │
     ├──────────▶ Tools (tools.js)
     │
     ├──────────▶ Animation (animation.js)
     │
     ├──────────▶ LayerManager (layer.js)
     │
     ├──────────▶ History (history.js)
     │
     ├──────────▶ ExportManager (export.js)
     │
     └──────────▶ Utils (utils.js)
```

### Lade-Reihenfolge (wichtig!)

```html
<script src="js/utils.js"></script>      <!-- 1. Basis-Utilities -->
<script src="js/history.js"></script>    <!-- 2. Undo/Redo (nutzt Utils) -->
<script src="js/layer.js"></script>      <!-- 3. Ebenen (nutzt Utils) -->
<script src="js/drawing.js"></script>    <!-- 4. Zeichnen (nutzt Utils, LayerManager) -->
<script src="js/tools.js"></script>      <!-- 5. Werkzeuge (nutzt History) -->
<script src="js/animation.js"></script>  <!-- 6. Animation (nutzt Utils, LayerManager) -->
<script src="js/export.js"></script>     <!-- 7. Export (nutzt Utils, LayerManager) -->
<script src="js/ui.js"></script>         <!-- 8. UI-Rendering (nutzt alle Module) -->
<script src="js/app.js"></script>        <!-- 9. Hauptapp (bindet alles zusammen) -->
```

---

## Datenmodell

### Application State (`app`)

```javascript
var app = {
    // Canvas
    canvasWidth: 64,          // Pixel-Breite des Kunstwerks
    canvasHeight: 64,         // Pixel-Höhe des Kunstwerks
    zoom: 8,                  // Aktueller Zoom-Faktor (1-32)
    panX: 0,                  // Horizontaler Pan-Offset
    panY: 0,                  // Vertikaler Pan-Offset
    showGrid: true,           // Pixel-Gitter anzeigen

    // Werkzeuge
    currentTool: 'pencil',    // Aktives Werkzeug
    brushSize: 1,             // Pinselgröße (1-4)
    mirrorMode: false,        // Symmetrisches Zeichnen

    // Farben
    primaryColor: '#000000',  // Primärfarbe (Hex)
    secondaryColor: '#fff',   // Sekundärfarbe (Hex)
    alpha: 255,               // Deckkraft (0-255)
    palette: [...],           // Array von Hex-Farbwerten

    // Frames & Ebenen
    frames: [...],            // Array von Frame-Objekten
    currentFrame: 0,          // Index des aktiven Frames
    currentLayer: 0,          // Index der aktiven Ebene
    fps: 8,                   // Animations-Geschwindigkeit

    // Temporär
    shapePreview: null,       // Canvas für Shape-Vorschau
    selectionRect: null,      // Aktive Auswahl {x, y, w, h}

    // Callbacks
    onColorChange: fn,        // Wird bei Farbänderung aufgerufen
    onToolChange: fn,         // Wird bei Werkzeugwechsel aufgerufen
    onStateChange: fn         // Wird bei State-Change aufgerufen
};
```

### Frame-Struktur

```javascript
frame = {
    layers: [
        {
            name: 'Ebene 1',       // Anzeigename
            visible: true,          // Sichtbarkeit
            opacity: 100,           // Deckkraft (0-100)
            canvas: HTMLCanvasElement // Off-Screen Canvas mit Pixel-Daten
        },
        // ... weitere Ebenen
    ]
};
```

### Undo/Redo Snapshot

```javascript
snapshot = {
    frames: [...],              // Deep-Copy aller Frames (canvas als Kopie)
    currentFrame: 0,
    currentLayer: 0,
    canvasWidth: 64,
    canvasHeight: 64
};
```

---

## Module im Detail

### `utils.js` — Hilfsfunktionen

| Funktion | Beschreibung |
|----------|-------------|
| `hexToRgba(hex, alpha)` | Konvertiert Hex-Farbe zu RGBA-Array `[r,g,b,a]` |
| `rgbaToHex(r, g, b)` | Konvertiert RGB zu Hex-String |
| `colorsEqual(a, b)` | Vergleicht zwei RGBA-Arrays |
| `createCanvas(w, h)` | Erstellt Off-Screen Canvas |
| `copyCanvas(src)` | Deep-Copy eines Canvas |
| `clearCanvas(canvas)` | Canvas komplett löschen |
| `getPixel(imageData, x, y)` | Pixel-Farbwert lesen |
| `setPixel(imageData, x, y, color)` | Pixel-Farbwert setzen |
| `bresenhamLine(x0, y0, x1, y1)` | Bresenham-Linie → Punkt-Array |
| `bresenhamCircle(cx, cy, r)` | Bresenham-Kreis → Punkt-Array |
| `rectPoints(x0, y0, x1, y1, filled)` | Rechteck-Punkte |
| `floodFill(imageData, x, y, color)` | Stack-basierter Flood-Fill |
| `downloadFile(dataUrl, filename)` | Datei-Download auslösen |
| `clamp(v, min, max)` | Wert begrenzen |

**Algorithmen-Details:**

- **Bresenham-Linie**: Integer-Arithmetik, kein Anti-Aliasing, pixel-perfekt
- **Bresenham-Kreis**: Midpoint Circle Algorithm mit 8-facher Symmetrie
- **Flood-Fill**: Stack-basiert (nicht rekursiv) um Stack-Overflow bei großen Flächen zu vermeiden

---

### `history.js` — Undo/Redo

**Prinzip**: Snapshot-basiertes System. Vor jeder zeichnerischen Aktion wird der komplette Zustand aller Frames und Ebenen als Deep-Copy gespeichert.

```
Undo-Stack:  [Snapshot1, Snapshot2, Snapshot3]  ← saveState()
Redo-Stack:  [Snapshot4]                         ← nach undo()
```

| Funktion | Beschreibung |
|----------|-------------|
| `saveState(app)` | Aktuellen Zustand auf Undo-Stack pushen |
| `undo(app)` | Letzten Zustand wiederherstellen |
| `redo(app)` | Undo rückgängig machen |
| `clear()` | Beide Stacks leeren |
| `canUndo()` / `canRedo()` | Prüfen ob Undo/Redo möglich |

**Limitierung**: `MAX_HISTORY = 50` Snapshots. Bei großen Canvas-Größen (128×128+) kann der Speicherverbrauch signifikant sein.

---

### `layer.js` — Ebenen-Management

| Funktion | Beschreibung |
|----------|-------------|
| `createLayer(name, w, h)` | Neue leere Ebene erstellen |
| `addLayer(app)` | Ebene zum aktuellen Frame hinzufügen |
| `deleteLayer(app)` | Aktive Ebene löschen (min. 1 muss bleiben) |
| `mergeDown(app)` | Aktive Ebene mit darunterliegender zusammenfügen |
| `moveLayer(app, from, to)` | Ebenen-Reihenfolge ändern |
| `getCurrentLayer(app)` | Aktive Ebene abrufen |
| `compositeLayers(frame, w, h)` | Alle sichtbaren Ebenen zu einem Canvas zusammenführen |

**Compositing**: Ebenen werden von Index 0 (unten) bis n (oben) übereinander gezeichnet. Unsichtbare Ebenen werden übersprungen. Die `globalAlpha`-Property des Canvas-Context wird für die Deckkraft verwendet.

---

### `drawing.js` — Zeichen-Engine

**Pointer Events**: Verwendet die [Pointer Events API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) für einheitliche Behandlung von Maus, Touch und Stylus (Apple Pencil).

```
pointerdown → startDraw()
pointermove → moveDraw()
pointerup   → endDraw()
```

| Funktion | Beschreibung |
|----------|-------------|
| `screenToPixel(app, clientX, clientY)` | Bildschirm- zu Pixel-Koordinaten |
| `startDraw(app, x, y, pressure)` | Zeichenvorgang starten |
| `moveDraw(app, x, y, pressure)` | Zeichenvorgang fortsetzen |
| `endDraw(app, x, y)` | Zeichenvorgang beenden |
| `fill(app, x, y, color)` | Flood-Fill ausführen |
| `pickColor(app, x, y)` | Farbe an Position aufnehmen |

**Koordinaten-Umrechnung**:
```
pixelX = floor((clientX - canvasRect.left) / (displayWidth / canvasWidth))
pixelY = floor((clientY - canvasRect.top) / (displayHeight / canvasHeight))
```

**Shape-Tools** (Linie, Rechteck, Kreis): Während des Zeichnens wird eine Vorschau auf einem separaten Canvas gerendert (`shapePreview`). Erst beim Loslassen (`endDraw`) wird die Form auf die aktive Ebene committed.

---

### `tools.js` — Werkzeug-Definitionen

Zentrale Definition aller verfügbaren Werkzeuge mit Shortcuts und Cursor-Typen.

```javascript
tools = {
    pencil:     { name: 'Stift',       cursor: 'crosshair',  shortcut: 'b' },
    eraser:     { name: 'Radierer',    cursor: 'crosshair',  shortcut: 'e' },
    bucket:     { name: 'Füllen',      cursor: 'crosshair',  shortcut: 'g' },
    // ...
};
```

**Spiegel-Modus** (`mirror`): Kein eigenes Werkzeug, sondern ein Toggle. Wenn aktiv, werden bei jedem gezeichneten Pixel automatisch die gespiegelten Koordinaten berechnet: `mirrorX = canvasWidth - 1 - x`.

---

### `animation.js` — Animationssystem

| Funktion | Beschreibung |
|----------|-------------|
| `createFrame(app)` | Neuen leeren Frame erstellen |
| `addFrame(app)` | Frame zur Timeline hinzufügen |
| `duplicateFrame(app)` | Aktuellen Frame duplizieren (Deep-Copy) |
| `deleteFrame(app)` | Frame löschen (min. 1 muss bleiben) |
| `selectFrame(app, index)` | Frame auswählen |
| `play(app, fps, callback)` | Animation abspielen |
| `stop()` | Animation stoppen |
| `toggleOnionSkinning()` | Onion-Skinning ein/ausschalten |
| `renderOnionSkin(app, ctx)` | Onion-Skin auf Overlay zeichnen |

**Onion Skinning**: Rendert den vorherigen Frame mit 25% und den nächsten mit 15% Deckkraft auf das Overlay-Canvas.

**Playback**: Verwendet `setInterval` mit `1000/fps` Intervall. Bei jedem Tick wird `currentFrame` inkrementiert und per Modulo geloopt.

---

### `export.js` — Export-System

#### PNG-Export
Verwendet `compositeLayers()` und skaliert mit `drawImage()` bei deaktiviertem `imageSmoothingEnabled`.

#### Spritesheet-Export
Berechnet ein optimales Grid-Layout (`cols × rows`) und zeichnet alle Frames nebeneinander.

#### GIF-Export
**Eigener GIF89a-Encoder** — komplett in Vanilla JS ohne externe Libraries:

1. **Farbreduktion**: Quantisierung auf max. 255 Farben + 1 Transparenzfarbe
2. **Global Color Table**: Gemeinsame Palette für alle Frames
3. **LZW-Kompression**: Standard-GIF-LZW mit variabler Code-Größe (bis 12 Bit)
4. **Netscape Extension**: Für Loop-Wiedergabe (unendlich)
5. **Graphic Control Extension**: Delay pro Frame, Transparenz-Flag

```
GIF89a Header → Screen Descriptor → Global Color Table →
Netscape Extension → [Frame1: GCE + Image + LZW] →
[Frame2: GCE + Image + LZW] → ... → Trailer (0x3B)
```

#### Projekt-IO
- **Speichern**: Serialisiert alle Frames/Ebenen als JSON. Canvas-Daten werden als `toDataURL('image/png')` base64 gespeichert.
- **Laden**: Deserialisiert JSON und lädt Canvas-Daten asynchron über `Image.onload`.

---

### `ui.js` — UI-Rendering

| Funktion | Beschreibung |
|----------|-------------|
| `renderMainCanvas(app)` | Hauptcanvas rendern (Checkerboard + Layers + Shape-Preview) |
| `renderOverlay(app)` | Overlay rendern (Onion Skin, Mirror-Line, Selection) |
| `renderGrid(app)` | Pixel-Grid rendern (ab 4x Zoom) |
| `updateCanvasScale(app)` | CSS-Transform für Zoom + Pan aktualisieren |
| `updateLayers(app)` | Ebenen-Panel neu aufbauen |
| `updateTimeline(app)` | Frame-Thumbnails aktualisieren |
| `updateColors(app)` | Farbauswahl-UI synchronisieren |
| `updatePalette(app)` | Farbpalette rendern |
| `updateTools(app)` | Werkzeug-Buttons Aktiv-Status setzen |
| `updatePreview(app)` | Vorschau-Fenster aktualisieren |
| `renderAll(app)` | Alles neu rendern |

**Canvas-Stack** (Z-Order):
1. `main-canvas` — Die eigentlichen Pixel (z-index: auto)
2. `overlay-canvas` — Onion Skin, Mirror-Line (z-index: 2, pointer-events: none)
3. `grid-canvas` — Pixel-Gitter (z-index: 3, pointer-events: none, opacity: 0.3)

**Zoom/Pan**: Per CSS `transform: translate()` und `width/height` auf allen drei Canvas-Elementen gleichzeitig.

---

### `app.js` — Haupt-Applikation

Initialisiert den Application State, bindet alle Event-Listener und verbindet die Module.

**Event-Handling für Touch/Stylus**:
```
Pointer Events (pointerdown/move/up) → Zeichnen
Touch Events (2 Finger) → Pinch-to-Zoom
Wheel Events → Mausrad-Zoom
Keyboard Events → Shortcuts
```

**Render-Pipeline**: Verwendet `requestAnimationFrame` mit Debouncing — egal wie viele `pointermove`-Events pro Frame ankommen, es wird maximal einmal pro Frame gerendert.

---

## Canvas-Rendering-Pipeline

```
1. Pointer Event eintritt
       │
2. screenToPixel() → Pixel-Koordinaten berechnen
       │
3. drawPoints() → Pixel auf Layer-Canvas setzen
       │
4. requestAnimationFrame (debounced)
       │
5. renderMainCanvas()
       ├── Checkerboard-Hintergrund zeichnen
       ├── Für jede sichtbare Ebene:
       │     ctx.globalAlpha = layer.opacity
       │     ctx.drawImage(layer.canvas)
       └── Shape-Preview zeichnen (falls aktiv)
       │
6. renderOverlay()
       ├── Onion Skin rendern
       ├── Mirror-Linie zeichnen
       └── Selection-Rect zeichnen
       │
7. updateCanvasScale()
       └── CSS transform + width/height für Zoom
```

---

## Deployment

### Docker

```dockerfile
FROM nginx:alpine          # ~5MB Base-Image
COPY nginx.conf            # Gzip, Caching
COPY src/ → /usr/share/nginx/html/
EXPOSE 80
```

**Image-Größe**: ~10MB (Nginx Alpine + statische Dateien)

### Nginx-Konfiguration

- **Gzip**: Aktiviert für JS, CSS, JSON, SVG
- **Caching**: Assets (JS/CSS/PNG) → 1h Cache, HTML → No-Cache
- **SPA-Fallback**: `try_files $uri $uri/ /index.html`

---

## Bekannte Limitierungen

1. **Speicherverbrauch**: Jeder Undo-Schritt speichert alle Frames als Canvas-Kopie. Bei 128×128 mit vielen Frames kann das RAM-intensiv werden.
2. **GIF-Qualität**: Der GIF-Encoder quantisiert auf 255 Farben, was bei komplexen Farbverläufen zu Banding führen kann.
3. **Kein Offline-Mode**: Ohne Server keine Funktion (könnte mit Service Worker gelöst werden).
4. **Keine Multi-Touch-Gesten beim Zeichnen**: Während des Zeichnens mit dem Apple Pencil sind keine gleichzeitigen Touch-Gesten möglich.
5. **ES5-Syntax**: Bewusste Entscheidung für maximale Kompatibilität, aber einige moderne Patterns (async/await, Klassen) sind nicht verfügbar.
