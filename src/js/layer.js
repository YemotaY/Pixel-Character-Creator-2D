/**
 * @module LayerManager
 * @description Ebenen-Management für Frames. Unterstützt CRUD-Operationen,
 * Merge-Down und Compositing aller sichtbaren Ebenen zu einem Ergebnis-Canvas.
 * Jede Ebene besitzt ein eigenes Off-Screen Canvas, Sichtbarkeit und Deckkraft.
 * @depends Utils
 */
'use strict';

var LayerManager = (function() {

    function createLayer(name, width, height) {
        var canvas = Utils.createCanvas(width, height);
        return {
            name: name || 'Ebene',
            visible: true,
            opacity: 100,
            canvas: canvas
        };
    }

    function addLayer(app) {
        var frame = app.frames[app.currentFrame];
        var name = 'Ebene ' + (frame.layers.length + 1);
        var layer = createLayer(name, app.canvasWidth, app.canvasHeight);
        frame.layers.push(layer);
        app.currentLayer = frame.layers.length - 1;
        return layer;
    }

    function deleteLayer(app) {
        var frame = app.frames[app.currentFrame];
        if (frame.layers.length <= 1) return false;
        frame.layers.splice(app.currentLayer, 1);
        if (app.currentLayer >= frame.layers.length) {
            app.currentLayer = frame.layers.length - 1;
        }
        return true;
    }

    function mergeDown(app) {
        var frame = app.frames[app.currentFrame];
        if (app.currentLayer <= 0) return false;

        var upper = frame.layers[app.currentLayer];
        var lower = frame.layers[app.currentLayer - 1];

        var ctx = lower.canvas.getContext('2d');
        ctx.globalAlpha = upper.opacity / 100;
        ctx.drawImage(upper.canvas, 0, 0);
        ctx.globalAlpha = 1;

        frame.layers.splice(app.currentLayer, 1);
        app.currentLayer--;
        return true;
    }

    function moveLayer(app, fromIdx, toIdx) {
        var frame = app.frames[app.currentFrame];
        if (toIdx < 0 || toIdx >= frame.layers.length) return false;
        var layer = frame.layers.splice(fromIdx, 1)[0];
        frame.layers.splice(toIdx, 0, layer);
        app.currentLayer = toIdx;
        return true;
    }

    function getCurrentLayer(app) {
        var frame = app.frames[app.currentFrame];
        if (!frame || !frame.layers[app.currentLayer]) return null;
        return frame.layers[app.currentLayer];
    }

    function compositeLayers(frame, width, height) {
        var result = Utils.createCanvas(width, height);
        var ctx = result.getContext('2d');
        for (var i = 0; i < frame.layers.length; i++) {
            var layer = frame.layers[i];
            if (!layer.visible) continue;
            ctx.globalAlpha = layer.opacity / 100;
            ctx.drawImage(layer.canvas, 0, 0);
        }
        ctx.globalAlpha = 1;
        return result;
    }

    return {
        createLayer: createLayer,
        addLayer: addLayer,
        deleteLayer: deleteLayer,
        mergeDown: mergeDown,
        moveLayer: moveLayer,
        getCurrentLayer: getCurrentLayer,
        compositeLayers: compositeLayers
    };
})();
