/**
 * @module Utils
 * @description Zentrale Hilfsfunktionen: Farbkonvertierung, Canvas-Operationen,
 * Bresenham-Algorithmen (Linie, Kreis), Flood-Fill und Datei-Download.
 * Keine Abhängigkeiten zu anderen Modulen.
 */
'use strict';

var Utils = (function() {
    /**
     * Konvertiert einen Hex-Farbwert zu einem RGBA-Array.
     * @param {string} hex - Hex-Farbe (z.B. '#ff0000' oder '#f00')
     * @param {number} [alpha=255] - Alpha-Wert (0-255)
     * @returns {number[]} RGBA-Array [r, g, b, a]
     */
    function hexToRgba(hex, alpha) {
        if (alpha === undefined) alpha = 255;
        hex = hex.replace('#', '');
        if (hex.length === 3) {
            hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
        }
        return [
            parseInt(hex.substring(0, 2), 16),
            parseInt(hex.substring(2, 4), 16),
            parseInt(hex.substring(4, 6), 16),
            alpha
        ];
    }

    /**
     * Konvertiert RGB-Werte zu einem Hex-Farbstring.
     * @param {number} r - Rot (0-255)
     * @param {number} g - Grün (0-255)
     * @param {number} b - Blau (0-255)
     * @returns {string} Hex-Farbstring (z.B. '#ff0000')
     */
    function rgbaToHex(r, g, b) {
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    /**
     * Vergleicht zwei RGBA-Farb-Arrays auf Gleichheit.
     * @param {number[]} a - Erste Farbe [r, g, b, a]
     * @param {number[]} b - Zweite Farbe [r, g, b, a]
     * @returns {boolean} true wenn identisch
     */
    function colorsEqual(a, b) {
        return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
    }

    /**
     * Erstellt ein neues Off-Screen Canvas-Element.
     * @param {number} w - Breite in Pixeln
     * @param {number} h - Höhe in Pixeln
     * @returns {HTMLCanvasElement}
     */
    function createCanvas(w, h) {
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    /**
     * Erstellt eine pixelgenaue Deep-Copy eines Canvas.
     * @param {HTMLCanvasElement} src - Quell-Canvas
     * @returns {HTMLCanvasElement} Neues Canvas mit identischem Inhalt
     */
    function copyCanvas(src) {
        var dst = createCanvas(src.width, src.height);
        dst.getContext('2d').drawImage(src, 0, 0);
        return dst;
    }

    /**
     * Löscht den gesamten Inhalt eines Canvas.
     * @param {HTMLCanvasElement} canvas
     */
    function clearCanvas(canvas) {
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }

    /**
     * Liest den Farbwert eines Pixels aus ImageData.
     * @param {ImageData} imageData - Canvas ImageData
     * @param {number} x - X-Koordinate
     * @param {number} y - Y-Koordinate
     * @returns {number[]} RGBA-Array [r, g, b, a]
     */
    function getPixel(imageData, x, y) {
        var idx = (y * imageData.width + x) * 4;
        return [
            imageData.data[idx],
            imageData.data[idx + 1],
            imageData.data[idx + 2],
            imageData.data[idx + 3]
        ];
    }

    /**
     * Setzt den Farbwert eines Pixels in ImageData.
     * @param {ImageData} imageData - Canvas ImageData
     * @param {number} x - X-Koordinate
     * @param {number} y - Y-Koordinate
     * @param {number[]} color - RGBA-Array [r, g, b, a]
     */
    function setPixel(imageData, x, y, color) {
        var idx = (y * imageData.width + x) * 4;
        imageData.data[idx] = color[0];
        imageData.data[idx + 1] = color[1];
        imageData.data[idx + 2] = color[2];
        imageData.data[idx + 3] = color[3];
    }

    /**
     * Bresenham-Linienalgorithmus. Berechnet alle Pixel-Punkte
     * zwischen zwei Koordinaten ohne Anti-Aliasing.
     * @param {number} x0 - Start X
     * @param {number} y0 - Start Y
     * @param {number} x1 - Ende X
     * @param {number} y1 - Ende Y
     * @returns {Object[]} Array von Punkt-Objekten {x, y}
     * @see https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm
     */
    function bresenhamLine(x0, y0, x1, y1) {
        var points = [];
        var dx = Math.abs(x1 - x0);
        var dy = Math.abs(y1 - y0);
        var sx = x0 < x1 ? 1 : -1;
        var sy = y0 < y1 ? 1 : -1;
        var err = dx - dy;

        while (true) {
            points.push({x: x0, y: y0});
            if (x0 === x1 && y0 === y1) break;
            var e2 = 2 * err;
            if (e2 > -dy) { err -= dy; x0 += sx; }
            if (e2 < dx) { err += dx; y0 += sy; }
        }
        return points;
    }

    /**
     * Bresenham-Kreisalgorithmus (Midpoint Circle).
     * Nutzt 8-fache Symmetrie für effiziente Berechnung.
     * @param {number} cx - Mittelpunkt X
     * @param {number} cy - Mittelpunkt Y
     * @param {number} r - Radius in Pixeln
     * @returns {Object[]} Array von Punkt-Objekten {x, y}
     * @see https://en.wikipedia.org/wiki/Midpoint_circle_algorithm
     */
    function bresenhamCircle(cx, cy, r) {
        var points = [];
        var x = 0;
        var y = r;
        var d = 3 - 2 * r;

        function addCirclePoints(cx, cy, x, y) {
            points.push({x: cx+x, y: cy+y});
            points.push({x: cx-x, y: cy+y});
            points.push({x: cx+x, y: cy-y});
            points.push({x: cx-x, y: cy-y});
            points.push({x: cx+y, y: cy+x});
            points.push({x: cx-y, y: cy+x});
            points.push({x: cx+y, y: cy-x});
            points.push({x: cx-y, y: cy-x});
        }

        while (y >= x) {
            addCirclePoints(cx, cy, x, y);
            x++;
            if (d > 0) {
                y--;
                d = d + 4 * (x - y) + 10;
            } else {
                d = d + 4 * x + 6;
            }
        }
        return points;
    }

    /**
     * Berechnet alle Pixel-Punkte eines Rechtecks.
     * @param {number} x0 - Erste Ecke X
     * @param {number} y0 - Erste Ecke Y
     * @param {number} x1 - Zweite Ecke X
     * @param {number} y1 - Zweite Ecke Y
     * @param {boolean} filled - Gefüllt (true) oder nur Umriss (false)
     * @returns {Object[]} Array von Punkt-Objekten {x, y}
     */
    function rectPoints(x0, y0, x1, y1, filled) {
        var points = [];
        var minX = Math.min(x0, x1);
        var maxX = Math.max(x0, x1);
        var minY = Math.min(y0, y1);
        var maxY = Math.max(y0, y1);

        if (filled) {
            for (var y = minY; y <= maxY; y++) {
                for (var x = minX; x <= maxX; x++) {
                    points.push({x: x, y: y});
                }
            }
        } else {
            for (var x = minX; x <= maxX; x++) {
                points.push({x: x, y: minY});
                points.push({x: x, y: maxY});
            }
            for (var y = minY + 1; y < maxY; y++) {
                points.push({x: minX, y: y});
                points.push({x: maxX, y: y});
            }
        }
        return points;
    }

    /**
     * Stack-basierter Flood-Fill-Algorithmus.
     * Füllt zusammenhängende Pixel gleicher Farbe ab der Startposition.
     * Verwendet Stack statt Rekursion um Stack-Overflow zu vermeiden.
     * @param {ImageData} imageData - Canvas ImageData (wird in-place modifiziert)
     * @param {number} startX - Start X
     * @param {number} startY - Start Y
     * @param {number[]} fillColor - Füllfarbe als RGBA-Array
     */
    function floodFill(imageData, startX, startY, fillColor) {
        var w = imageData.width;
        var h = imageData.height;
        var targetColor = getPixel(imageData, startX, startY);

        if (colorsEqual(targetColor, fillColor)) return;

        var stack = [{x: startX, y: startY}];
        var visited = new Uint8Array(w * h);

        while (stack.length > 0) {
            var p = stack.pop();
            var x = p.x;
            var y = p.y;

            if (x < 0 || x >= w || y < 0 || y >= h) continue;

            var vidx = y * w + x;
            if (visited[vidx]) continue;
            visited[vidx] = 1;

            var current = getPixel(imageData, x, y);
            if (!colorsEqual(current, targetColor)) continue;

            setPixel(imageData, x, y, fillColor);

            stack.push({x: x+1, y: y});
            stack.push({x: x-1, y: y});
            stack.push({x: x, y: y+1});
            stack.push({x: x, y: y-1});
        }
    }

    /**
     * Löst einen Datei-Download im Browser aus.
     * @param {string} dataUrl - Data-URL oder Blob-URL der Datei
     * @param {string} filename - Gewünschter Dateiname
     */
    function downloadFile(dataUrl, filename) {
        var a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    /**
     * Begrenzt einen Wert auf ein Min/Max-Intervall.
     * @param {number} v - Eingabewert
     * @param {number} min - Minimaler Wert
     * @param {number} max - Maximaler Wert
     * @returns {number} Begrenzter Wert
     */
    function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    return {
        hexToRgba: hexToRgba,
        rgbaToHex: rgbaToHex,
        colorsEqual: colorsEqual,
        createCanvas: createCanvas,
        copyCanvas: copyCanvas,
        clearCanvas: clearCanvas,
        getPixel: getPixel,
        setPixel: setPixel,
        bresenhamLine: bresenhamLine,
        bresenhamCircle: bresenhamCircle,
        rectPoints: rectPoints,
        floodFill: floodFill,
        downloadFile: downloadFile,
        clamp: clamp
    };
})();
