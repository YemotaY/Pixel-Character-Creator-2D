/**
 * @module Animation
 * @description Frame-basiertes Animationssystem. Verwaltet die Timeline mit Frames,
 * unterstützt Play/Stop mit einstellbaren FPS, Onion Skinning (vorheriger/nächster
 * Frame halbtransparent einblenden), Frame-Duplizierung und -Verwaltung.
 * @depends Utils, LayerManager
 */
'use strict';

var Animation = (function() {
    var isPlaying = false;
    var playInterval = null;
    var onionSkinning = false;

    function createFrame(app) {
        var frame = { layers: [] };
        var layer = LayerManager.createLayer('Ebene 1', app.canvasWidth, app.canvasHeight);
        frame.layers.push(layer);
        return frame;
    }

    function addFrame(app) {
        var frame = createFrame(app);
        app.frames.push(frame);
        app.currentFrame = app.frames.length - 1;
        app.currentLayer = 0;
    }

    function duplicateFrame(app) {
        var src = app.frames[app.currentFrame];
        var frame = { layers: [] };
        for (var i = 0; i < src.layers.length; i++) {
            var srcLayer = src.layers[i];
            frame.layers.push({
                name: srcLayer.name,
                visible: srcLayer.visible,
                opacity: srcLayer.opacity,
                canvas: Utils.copyCanvas(srcLayer.canvas)
            });
        }
        app.frames.splice(app.currentFrame + 1, 0, frame);
        app.currentFrame++;
    }

    function deleteFrame(app) {
        if (app.frames.length <= 1) return false;
        app.frames.splice(app.currentFrame, 1);
        if (app.currentFrame >= app.frames.length) {
            app.currentFrame = app.frames.length - 1;
        }
        return true;
    }

    function selectFrame(app, index) {
        if (index >= 0 && index < app.frames.length) {
            app.currentFrame = index;
            app.currentLayer = Math.min(app.currentLayer, app.frames[app.currentFrame].layers.length - 1);
        }
    }

    function play(app, fps, renderCallback) {
        if (isPlaying) return;
        isPlaying = true;
        var interval = 1000 / fps;
        playInterval = setInterval(function() {
            app.currentFrame = (app.currentFrame + 1) % app.frames.length;
            if (renderCallback) renderCallback();
        }, interval);
    }

    function stop() {
        isPlaying = false;
        if (playInterval) {
            clearInterval(playInterval);
            playInterval = null;
        }
    }

    function getIsPlaying() {
        return isPlaying;
    }

    function toggleOnionSkinning() {
        onionSkinning = !onionSkinning;
        return onionSkinning;
    }

    function getOnionSkinning() {
        return onionSkinning;
    }

    /**
     * Render onion skin overlay
     */
    function renderOnionSkin(app, overlayCtx) {
        if (!onionSkinning) return;

        overlayCtx.clearRect(0, 0, app.canvasWidth, app.canvasHeight);

        // Previous frame
        if (app.currentFrame > 0) {
            var prevFrame = app.frames[app.currentFrame - 1];
            var prevComposite = LayerManager.compositeLayers(prevFrame, app.canvasWidth, app.canvasHeight);
            overlayCtx.globalAlpha = 0.25;
            overlayCtx.drawImage(prevComposite, 0, 0);
        }

        // Next frame
        if (app.currentFrame < app.frames.length - 1) {
            var nextFrame = app.frames[app.currentFrame + 1];
            var nextComposite = LayerManager.compositeLayers(nextFrame, app.canvasWidth, app.canvasHeight);
            overlayCtx.globalAlpha = 0.15;
            overlayCtx.drawImage(nextComposite, 0, 0);
        }

        overlayCtx.globalAlpha = 1;
    }

    return {
        createFrame: createFrame,
        addFrame: addFrame,
        duplicateFrame: duplicateFrame,
        deleteFrame: deleteFrame,
        selectFrame: selectFrame,
        play: play,
        stop: stop,
        getIsPlaying: getIsPlaying,
        toggleOnionSkinning: toggleOnionSkinning,
        getOnionSkinning: getOnionSkinning,
        renderOnionSkin: renderOnionSkin
    };
})();
