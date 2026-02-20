/**
 * @module History
 * @description Snapshot-basiertes Undo/Redo-System.
 * Speichert den kompletten Zustand aller Frames und Ebenen als Deep-Copy.
 * Maximal 50 Undo-Schritte werden vorgehalten.
 * @depends Utils
 */
'use strict';

var History = (function() {
    /** @constant {number} Maximale Anzahl Undo-Schritte */
    var MAX_HISTORY = 50;
    var undoStack = [];
    var redoStack = [];

    /**
     * Save a snapshot of the current state
     * state = { frames: [...], currentFrame: idx, currentLayer: idx }
     * Each frame contains array of layer canvases (as ImageData)
     */
    function saveState(app) {
        var snapshot = captureSnapshot(app);
        undoStack.push(snapshot);
        if (undoStack.length > MAX_HISTORY) {
            undoStack.shift();
        }
        redoStack = [];
    }

    function captureSnapshot(app) {
        var frames = [];
        for (var f = 0; f < app.frames.length; f++) {
            var layers = [];
            for (var l = 0; l < app.frames[f].layers.length; l++) {
                var layer = app.frames[f].layers[l];
                var canvasCopy = Utils.copyCanvas(layer.canvas);
                layers.push({
                    name: layer.name,
                    visible: layer.visible,
                    opacity: layer.opacity,
                    canvas: canvasCopy
                });
            }
            frames.push({ layers: layers });
        }
        return {
            frames: frames,
            currentFrame: app.currentFrame,
            currentLayer: app.currentLayer,
            canvasWidth: app.canvasWidth,
            canvasHeight: app.canvasHeight
        };
    }

    function restoreSnapshot(app, snapshot) {
        app.frames = [];
        for (var f = 0; f < snapshot.frames.length; f++) {
            var layers = [];
            for (var l = 0; l < snapshot.frames[f].layers.length; l++) {
                var src = snapshot.frames[f].layers[l];
                layers.push({
                    name: src.name,
                    visible: src.visible,
                    opacity: src.opacity,
                    canvas: Utils.copyCanvas(src.canvas)
                });
            }
            app.frames.push({ layers: layers });
        }
        app.currentFrame = snapshot.currentFrame;
        app.currentLayer = snapshot.currentLayer;
        app.canvasWidth = snapshot.canvasWidth;
        app.canvasHeight = snapshot.canvasHeight;
    }

    function undo(app) {
        if (undoStack.length === 0) return false;
        var currentSnapshot = captureSnapshot(app);
        redoStack.push(currentSnapshot);
        var snapshot = undoStack.pop();
        restoreSnapshot(app, snapshot);
        return true;
    }

    function redo(app) {
        if (redoStack.length === 0) return false;
        var currentSnapshot = captureSnapshot(app);
        undoStack.push(currentSnapshot);
        var snapshot = redoStack.pop();
        restoreSnapshot(app, snapshot);
        return true;
    }

    function clear() {
        undoStack = [];
        redoStack = [];
    }

    function canUndo() { return undoStack.length > 0; }
    function canRedo() { return redoStack.length > 0; }

    return {
        saveState: saveState,
        undo: undo,
        redo: redo,
        clear: clear,
        canUndo: canUndo,
        canRedo: canRedo
    };
})();
