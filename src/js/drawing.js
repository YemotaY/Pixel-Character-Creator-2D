/**
 * @module DrawingEngine
 * @description Kern-Zeichen-Engine mit Pointer Events API (Apple Pencil, Touch, Maus).
 * Verwaltet den Zeichen-Zustand (isDrawing, letzte Position), koordiniert Werkzeug-Aktionen
 * und übersetzt Bildschirm-Koordinaten in Pixel-Koordinaten.
 * Unterstützt: Stift, Radierer, Füllen, Linie, Rechteck, Kreis, Pipette, Auswahl, Spiegel.
 * @depends Utils, LayerManager, History
 */
'use strict';

var DrawingEngine = (function() {
    var isDrawing = false;
    var lastX = -1;
    var lastY = -1;
    var startX = -1;
    var startY = -1;
    var shapePreviewCanvas = null;
    var pressure = 1.0;
    var selectionRect = null;
    var selectionData = null;
    var selectionCanvas = null;

    function init(app) {
        shapePreviewCanvas = Utils.createCanvas(app.canvasWidth, app.canvasHeight);
    }

    /**
     * Convert screen coordinates to pixel coordinates
     */
    function screenToPixel(app, clientX, clientY) {
        var container = document.getElementById('canvas-container');
        var canvas = document.getElementById('main-canvas');
        var rect = canvas.getBoundingClientRect();

        var x = (clientX - rect.left) / (rect.width / app.canvasWidth);
        var y = (clientY - rect.top) / (rect.height / app.canvasHeight);

        return {
            x: Math.floor(x),
            y: Math.floor(y)
        };
    }

    /**
     * Draw a brush stroke at position
     */
    function drawBrush(ctx, x, y, color, size, imageData) {
        var half = Math.floor(size / 2);
        for (var dy = -half; dy < size - half; dy++) {
            for (var dx = -half; dx < size - half; dx++) {
                var px = x + dx;
                var py = y + dy;
                if (px >= 0 && px < imageData.width && py >= 0 && py < imageData.height) {
                    Utils.setPixel(imageData, px, py, color);
                }
            }
        }
    }

    /**
     * Draw points on the current layer
     */
    function drawPoints(app, points, color, size) {
        var layer = LayerManager.getCurrentLayer(app);
        if (!layer) return;

        var ctx = layer.canvas.getContext('2d');
        var imageData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);

        for (var i = 0; i < points.length; i++) {
            var p = points[i];
            if (p.x >= 0 && p.x < app.canvasWidth && p.y >= 0 && p.y < app.canvasHeight) {
                drawBrush(ctx, p.x, p.y, color, size, imageData);

                // Mirror mode
                if (app.mirrorMode) {
                    var mx = app.canvasWidth - 1 - p.x;
                    drawBrush(ctx, mx, p.y, color, size, imageData);
                }
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Erase points
     */
    function erasePoints(app, points, size) {
        var layer = LayerManager.getCurrentLayer(app);
        if (!layer) return;

        var ctx = layer.canvas.getContext('2d');
        var imageData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
        var transparent = [0, 0, 0, 0];

        for (var i = 0; i < points.length; i++) {
            var p = points[i];
            drawBrush(ctx, p.x, p.y, transparent, size, imageData);
            if (app.mirrorMode) {
                var mx = app.canvasWidth - 1 - p.x;
                drawBrush(ctx, mx, p.y, transparent, size, imageData);
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Fill at position
     */
    function fill(app, x, y, color) {
        var layer = LayerManager.getCurrentLayer(app);
        if (!layer) return;
        if (x < 0 || x >= app.canvasWidth || y < 0 || y >= app.canvasHeight) return;

        var ctx = layer.canvas.getContext('2d');
        var imageData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
        Utils.floodFill(imageData, x, y, color);
        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Eyedropper - pick color at position
     */
    function pickColor(app, x, y) {
        var frame = app.frames[app.currentFrame];
        var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);
        var ctx = composite.getContext('2d');
        var imageData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
        if (x < 0 || x >= app.canvasWidth || y < 0 || y >= app.canvasHeight) return null;
        var color = Utils.getPixel(imageData, x, y);
        return color;
    }

    /**
     * Start drawing interaction
     */
    function startDraw(app, x, y, pointerPressure) {
        isDrawing = true;
        lastX = x;
        lastY = y;
        startX = x;
        startY = y;
        pressure = pointerPressure || 1.0;

        var tool = app.currentTool;
        var color = Utils.hexToRgba(app.primaryColor, app.alpha);
        var size = app.brushSize;

        if (tool === 'pencil') {
            History.saveState(app);
            drawPoints(app, [{x: x, y: y}], color, size);
        } else if (tool === 'eraser') {
            History.saveState(app);
            erasePoints(app, [{x: x, y: y}], size);
        } else if (tool === 'bucket') {
            History.saveState(app);
            fill(app, x, y, color);
        } else if (tool === 'eyedropper') {
            var pickedColor = pickColor(app, x, y);
            if (pickedColor && pickedColor[3] > 0) {
                app.primaryColor = Utils.rgbaToHex(pickedColor[0], pickedColor[1], pickedColor[2]);
                app.alpha = pickedColor[3];
                if (app.onColorChange) app.onColorChange();
            }
        } else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
            History.saveState(app);
            shapePreviewCanvas.width = app.canvasWidth;
            shapePreviewCanvas.height = app.canvasHeight;
        } else if (tool === 'select') {
            selectionRect = null;
            selectionData = null;
        } else if (tool === 'move') {
            // pan
        }
    }

    /**
     * Continue drawing interaction
     */
    function moveDraw(app, x, y, pointerPressure) {
        if (!isDrawing) return;
        pressure = pointerPressure || pressure;

        var tool = app.currentTool;
        var color = Utils.hexToRgba(app.primaryColor, app.alpha);
        var size = app.brushSize;

        if (tool === 'pencil') {
            var points = Utils.bresenhamLine(lastX, lastY, x, y);
            drawPoints(app, points, color, size);
            lastX = x;
            lastY = y;
        } else if (tool === 'eraser') {
            var points = Utils.bresenhamLine(lastX, lastY, x, y);
            erasePoints(app, points, size);
            lastX = x;
            lastY = y;
        } else if (tool === 'line') {
            // preview on overlay
            Utils.clearCanvas(shapePreviewCanvas);
            var ctx = shapePreviewCanvas.getContext('2d');
            var imgData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
            var pts = Utils.bresenhamLine(startX, startY, x, y);
            for (var i = 0; i < pts.length; i++) {
                var p = pts[i];
                if (p.x >= 0 && p.x < app.canvasWidth && p.y >= 0 && p.y < app.canvasHeight) {
                    Utils.setPixel(imgData, p.x, p.y, color);
                }
            }
            ctx.putImageData(imgData, 0, 0);
            app.shapePreview = shapePreviewCanvas;
        } else if (tool === 'rect') {
            Utils.clearCanvas(shapePreviewCanvas);
            var ctx = shapePreviewCanvas.getContext('2d');
            var imgData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
            var pts = Utils.rectPoints(startX, startY, x, y, false);
            for (var i = 0; i < pts.length; i++) {
                var p = pts[i];
                if (p.x >= 0 && p.x < app.canvasWidth && p.y >= 0 && p.y < app.canvasHeight) {
                    Utils.setPixel(imgData, p.x, p.y, color);
                }
            }
            ctx.putImageData(imgData, 0, 0);
            app.shapePreview = shapePreviewCanvas;
        } else if (tool === 'circle') {
            Utils.clearCanvas(shapePreviewCanvas);
            var ctx = shapePreviewCanvas.getContext('2d');
            var imgData = ctx.getImageData(0, 0, app.canvasWidth, app.canvasHeight);
            var r = Math.round(Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2)));
            var pts = Utils.bresenhamCircle(startX, startY, r);
            for (var i = 0; i < pts.length; i++) {
                var p = pts[i];
                if (p.x >= 0 && p.x < app.canvasWidth && p.y >= 0 && p.y < app.canvasHeight) {
                    Utils.setPixel(imgData, p.x, p.y, color);
                }
            }
            ctx.putImageData(imgData, 0, 0);
            app.shapePreview = shapePreviewCanvas;
        } else if (tool === 'select') {
            selectionRect = {
                x: Math.min(startX, x),
                y: Math.min(startY, y),
                w: Math.abs(x - startX) + 1,
                h: Math.abs(y - startY) + 1
            };
            app.selectionRect = selectionRect;
        } else if (tool === 'move') {
            var dx = x - lastX;
            var dy = y - lastY;
            app.panX = (app.panX || 0) + dx;
            app.panY = (app.panY || 0) + dy;
            lastX = x;
            lastY = y;
        }
    }

    /**
     * End drawing interaction
     */
    function endDraw(app, x, y) {
        if (!isDrawing) return;
        isDrawing = false;

        var tool = app.currentTool;
        var color = Utils.hexToRgba(app.primaryColor, app.alpha);

        if (tool === 'line' || tool === 'rect' || tool === 'circle') {
            // Commit shape to layer
            var layer = LayerManager.getCurrentLayer(app);
            if (layer && shapePreviewCanvas) {
                var ctx = layer.canvas.getContext('2d');
                ctx.drawImage(shapePreviewCanvas, 0, 0);
                Utils.clearCanvas(shapePreviewCanvas);
                app.shapePreview = null;
            }
        }

        lastX = -1;
        lastY = -1;
    }

    function getIsDrawing() {
        return isDrawing;
    }

    return {
        init: init,
        screenToPixel: screenToPixel,
        startDraw: startDraw,
        moveDraw: moveDraw,
        endDraw: endDraw,
        getIsDrawing: getIsDrawing,
        fill: fill,
        pickColor: pickColor
    };
})();
