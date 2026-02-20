# Changelog

Alle wesentlichen Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
und dieses Projekt folgt [Semantic Versioning](https://semver.org/lang/de/).

---

## [1.0.0] - 2026-02-20

### 🎉 Erstveröffentlichung

#### Hinzugefügt

- **Zeichenwerkzeuge**: Stift, Radierer, Fülleimer, Linie, Rechteck, Kreis, Pipette, Auswahl, Verschieben
- **Spiegel-Modus**: Symmetrisches Zeichnen entlang der Y-Achse
- **Brush-Größen**: 1–4 Pixel einstellbar
- **Farbsystem**: Color-Picker, Alpha-Regler, Primär-/Sekundärfarbe, Farbpalette mit 30+ Farben
- **Ebenen-System**: Mehrere Ebenen pro Frame, Sichtbarkeit, Deckkraft, Zusammenfügen
- **Animation**: Frame-basierte Timeline, Play/Stop mit einstellbaren FPS (1–60)
- **Onion Skinning**: Vorherige/nächste Frames halbtransparent anzeigen
- **Frame-Management**: Hinzufügen, Duplizieren, Löschen
- **Undo/Redo**: 50 Schritte History
- **Zoom**: 1x–32x, Mausrad + Pinch-to-Zoom
- **Pixel-Grid**: Ein-/ausschaltbar, automatisch ab 4x Zoom
- **Live-Vorschau**: Schwebendes Fenster mit einstellbarer Skalierung
- **Export PNG**: Einzelframe mit wählbarer Skalierung (1x–16x)
- **Export Spritesheet**: Alle Frames als Atlas-Bild
- **Export GIF**: Animiertes GIF mit eigenem LZW-Encoder (keine externe Library)
- **Projekt speichern/laden**: JSON-Format mit allen Frames, Ebenen und Palette
- **Canvas-Größen**: 16×16, 32×32, 64×64, 128×128, frei wählbar bis 512×512
- **iPad/Apple Pencil**: Volle Pointer-Events-Unterstützung, Pinch-to-Zoom, Touch-optimiertes UI
- **Tastaturkürzel**: Vollständige Shortcut-Unterstützung für alle Werkzeuge
- **Docker-Deployment**: Nginx Alpine Container, docker-compose ready
- **Dark Theme**: Augenfreundliches dunkles UI-Design
- **Responsive Layout**: Angepasst für iPad und Desktop

#### Technologie

- 100% Vanilla JavaScript (ES5-kompatibel)
- Keine externen Abhängigkeiten
- HTML5 Canvas API
- Pointer Events API
- Docker + Nginx Alpine

---

## [Unreleased]

### Geplant

- Benutzerdefinierte Paletten importieren/exportieren
- Drag & Drop für Ebenen-Neuordnung
- PWA mit Offline-Support
- Pixel-Art-Filter (Outline, Dithering, Shadow)
- Referenzbild-Overlay
- Tilemap-Editor-Modus
