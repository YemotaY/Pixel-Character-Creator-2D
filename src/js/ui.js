/**
 * @module UI
 * @description UI-Rendering-Engine. Rendert den Canvas-Stack (Main, Overlay, Grid),
 * aktualisiert alle UI-Panels (Ebenen, Timeline, Farben, Werkzeuge, Vorschau).
 * Verwaltet Zoom/Pan über CSS-Transforms auf den Canvas-Elementen.
 * @depends Utils, LayerManager, Animation
 */
'use strict';

var UI = (function() {

    /**
     * Render the main canvas with all layers composited
     */
    function renderMainCanvas(app) {
        var mainCanvas = document.getElementById('main-canvas');
        var ctx = mainCanvas.getContext('2d');
        var frame = app.frames[app.currentFrame];

        // Resize canvas element if needed
        mainCanvas.width = app.canvasWidth;
        mainCanvas.height = app.canvasHeight;

        ctx.clearRect(0, 0, app.canvasWidth, app.canvasHeight);

        // Draw checkerboard background for transparency
        var checkSize = 1;
        for (var y = 0; y < app.canvasHeight; y++) {
            for (var x = 0; x < app.canvasWidth; x++) {
                if ((x + y) % 2 === 0) {
                    ctx.fillStyle = '#cccccc';
                } else {
                    ctx.fillStyle = '#999999';
                }
                ctx.fillRect(x, y, checkSize, checkSize);
            }
        }

        // Draw layers
        for (var i = 0; i < frame.layers.length; i++) {
            var layer = frame.layers[i];
            if (!layer.visible) continue;
            ctx.globalAlpha = layer.opacity / 100;
            ctx.drawImage(layer.canvas, 0, 0);
        }
        ctx.globalAlpha = 1;

        // Draw shape preview
        if (app.shapePreview) {
            ctx.drawImage(app.shapePreview, 0, 0);
        }

        // Scale on screen
        updateCanvasScale(app);
    }

    /**
     * Render overlay (onion skin, selection, mirror line)
     */
    function renderOverlay(app) {
        var overlayCanvas = document.getElementById('overlay-canvas');
        overlayCanvas.width = app.canvasWidth;
        overlayCanvas.height = app.canvasHeight;
        var ctx = overlayCanvas.getContext('2d');

        ctx.clearRect(0, 0, app.canvasWidth, app.canvasHeight);

        // Onion skinning
        Animation.renderOnionSkin(app, ctx);

        // Mirror line
        if (app.mirrorMode) {
            ctx.strokeStyle = 'rgba(233, 69, 96, 0.6)';
            ctx.lineWidth = 1 / app.zoom;
            ctx.setLineDash([2 / app.zoom, 2 / app.zoom]);
            var mx = app.canvasWidth / 2;
            ctx.beginPath();
            ctx.moveTo(mx, 0);
            ctx.lineTo(mx, app.canvasHeight);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Selection rect
        if (app.selectionRect) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.lineWidth = 1 / app.zoom;
            ctx.setLineDash([3 / app.zoom, 3 / app.zoom]);
            ctx.strokeRect(
                app.selectionRect.x,
                app.selectionRect.y,
                app.selectionRect.w,
                app.selectionRect.h
            );
            ctx.setLineDash([]);
        }

        updateCanvasScale(app);
    }

    /**
     * Render grid
     */
    function renderGrid(app) {
        var gridCanvas = document.getElementById('grid-canvas');
        gridCanvas.width = app.canvasWidth;
        gridCanvas.height = app.canvasHeight;

        if (!app.showGrid) {
            return;
        }

        var ctx = gridCanvas.getContext('2d');
        ctx.clearRect(0, 0, app.canvasWidth, app.canvasHeight);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 0.5 / app.zoom;

        // Only show grid when zoomed in enough
        if (app.zoom >= 4) {
            for (var x = 0; x <= app.canvasWidth; x++) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, app.canvasHeight);
                ctx.stroke();
            }
            for (var y = 0; y <= app.canvasHeight; y++) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(app.canvasWidth, y);
                ctx.stroke();
            }
        }

        updateCanvasScale(app);
    }

    /**
     * Update canvas scale/position
     */
    function updateCanvasScale(app) {
        var container = document.getElementById('canvas-container');
        var mainCanvas = document.getElementById('main-canvas');
        var overlayCanvas = document.getElementById('overlay-canvas');
        var gridCanvas = document.getElementById('grid-canvas');

        var displayW = app.canvasWidth * app.zoom;
        var displayH = app.canvasHeight * app.zoom;

        var panX = app.panX || 0;
        var panY = app.panY || 0;

        var style = 'width:' + displayW + 'px;height:' + displayH + 'px;' +
                    'left:50%;top:50%;' +
                    'transform:translate(calc(-50% + ' + panX + 'px), calc(-50% + ' + panY + 'px));';

        mainCanvas.style.cssText = style + 'image-rendering:pixelated;position:absolute;';
        overlayCanvas.style.cssText = style + 'image-rendering:pixelated;position:absolute;pointer-events:none;z-index:2;';
        gridCanvas.style.cssText = style + 'image-rendering:pixelated;position:absolute;pointer-events:none;z-index:3;opacity:0.3;';
    }

    /**
     * Update layers panel
     */
    function updateLayers(app) {
        var list = document.getElementById('layers-list');
        list.innerHTML = '';

        var frame = app.frames[app.currentFrame];
        // Render layers top-to-bottom (last layer = top)
        for (var i = frame.layers.length - 1; i >= 0; i--) {
            var layer = frame.layers[i];
            var item = document.createElement('div');
            item.className = 'layer-item' + (i === app.currentLayer ? ' active' : '');
            item.setAttribute('data-index', i);

            // Thumbnail
            var thumb = document.createElement('canvas');
            thumb.width = 28;
            thumb.height = 28;
            var thumbCtx = thumb.getContext('2d');
            thumbCtx.imageSmoothingEnabled = false;
            thumbCtx.drawImage(layer.canvas, 0, 0, 28, 28);

            // Name
            var nameSpan = document.createElement('span');
            nameSpan.className = 'layer-name';
            nameSpan.textContent = layer.name;

            // Visibility toggle
            var visBtn = document.createElement('button');
            visBtn.className = 'layer-visibility';
            visBtn.textContent = layer.visible ? '👁' : '🚫';
            visBtn.setAttribute('data-index', i);

            // Opacity input
            var opacityInput = document.createElement('input');
            opacityInput.className = 'layer-opacity';
            opacityInput.type = 'number';
            opacityInput.min = 0;
            opacityInput.max = 100;
            opacityInput.value = layer.opacity;
            opacityInput.setAttribute('data-index', i);

            item.appendChild(thumb);
            item.appendChild(nameSpan);
            item.appendChild(opacityInput);
            item.appendChild(visBtn);

            (function(idx) {
                item.addEventListener('click', function(e) {
                    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
                    app.currentLayer = idx;
                    updateLayers(app);
                });

                visBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    frame.layers[idx].visible = !frame.layers[idx].visible;
                    renderMainCanvas(app);
                    updateLayers(app);
                });

                opacityInput.addEventListener('change', function(e) {
                    e.stopPropagation();
                    var val = parseInt(e.target.value);
                    if (!isNaN(val)) {
                        frame.layers[idx].opacity = Utils.clamp(val, 0, 100);
                        renderMainCanvas(app);
                    }
                });

                opacityInput.addEventListener('click', function(e) {
                    e.stopPropagation();
                });
            })(i);

            list.appendChild(item);
        }
    }

    /**
     * Update timeline frames
     */
    function updateTimeline(app) {
        var container = document.getElementById('frames-container');
        container.innerHTML = '';

        for (var i = 0; i < app.frames.length; i++) {
            var frame = app.frames[i];
            var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);

            var thumb = document.createElement('div');
            thumb.className = 'frame-thumb' + (i === app.currentFrame ? ' active' : '');
            thumb.style.position = 'relative';
            thumb.setAttribute('data-index', i);

            var canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.borderRadius = '4px';
            canvas.style.imageRendering = 'pixelated';
            var ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;

            // Checkerboard
            for (var y = 0; y < 64; y += 4) {
                for (var x = 0; x < 64; x += 4) {
                    ctx.fillStyle = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0 ? '#444' : '#333';
                    ctx.fillRect(x, y, 4, 4);
                }
            }
            ctx.drawImage(composite, 0, 0, 64, 64);

            var num = document.createElement('span');
            num.className = 'frame-thumb-number';
            num.textContent = (i + 1);

            thumb.appendChild(canvas);
            thumb.appendChild(num);

            (function(idx) {
                thumb.addEventListener('click', function() {
                    Animation.selectFrame(app, idx);
                    renderAll(app);
                });
            })(i);

            container.appendChild(thumb);
        }

        document.getElementById('frame-counter').textContent =
            (app.currentFrame + 1) + '/' + app.frames.length;
    }

    /**
     * Update color UI
     */
    function updateColors(app) {
        document.getElementById('color-primary').style.background = app.primaryColor;
        document.getElementById('color-secondary').style.background = app.secondaryColor;
        document.getElementById('color-picker').value = app.primaryColor;
        document.getElementById('alpha-slider').value = app.alpha;
    }

    /**
     * Update palette
     */
    function updatePalette(app) {
        var paletteEl = document.getElementById('palette');
        paletteEl.innerHTML = '';

        for (var i = 0; i < app.palette.length; i++) {
            var swatch = document.createElement('div');
            swatch.className = 'palette-color';
            swatch.style.background = app.palette[i];
            swatch.setAttribute('data-color', app.palette[i]);
            swatch.setAttribute('data-index', i);

            (function(color, idx) {
                swatch.addEventListener('click', function(e) {
                    app.primaryColor = color;
                    updateColors(app);
                });
                swatch.addEventListener('contextmenu', function(e) {
                    e.preventDefault();
                    // Long press / right click removes from palette
                    app.palette.splice(idx, 1);
                    updatePalette(app);
                });
            })(app.palette[i], i);

            paletteEl.appendChild(swatch);
        }
    }

    /**
     * Update tool UI
     */
    function updateTools(app) {
        var toolBtns = document.querySelectorAll('.tool-btn');
        for (var i = 0; i < toolBtns.length; i++) {
            var btn = toolBtns[i];
            var tool = btn.getAttribute('data-tool');
            if (tool === 'mirror') {
                btn.classList.toggle('active', app.mirrorMode);
            } else {
                btn.classList.toggle('active', tool === app.currentTool);
            }
        }

        var sizeBtns = document.querySelectorAll('.brush-size-btn');
        for (var i = 0; i < sizeBtns.length; i++) {
            var size = parseInt(sizeBtns[i].getAttribute('data-size'));
            sizeBtns[i].classList.toggle('active', size === app.brushSize);
        }

        document.getElementById('zoom-display').textContent = app.zoom + 'x';
    }

    /**
     * Update preview window
     */
    function updatePreview(app) {
        var previewWin = document.getElementById('preview-window');
        if (previewWin.classList.contains('hidden')) return;

        var scale = parseInt(document.getElementById('preview-scale').value) || 4;
        var previewCanvas = document.getElementById('preview-canvas');
        previewCanvas.width = app.canvasWidth * scale;
        previewCanvas.height = app.canvasHeight * scale;

        var ctx = previewCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        var frame = app.frames[app.currentFrame];
        var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);
        ctx.drawImage(composite, 0, 0, app.canvasWidth * scale, app.canvasHeight * scale);
    }

    /**
     * Render everything
     */
    function renderAll(app) {
        renderMainCanvas(app);
        renderOverlay(app);
        renderGrid(app);
        updateLayers(app);
        updateTimeline(app);
        updateColors(app);
        updateTools(app);
        updatePreview(app);
    }

    return {
        renderMainCanvas: renderMainCanvas,
        renderOverlay: renderOverlay,
        renderGrid: renderGrid,
        updateCanvasScale: updateCanvasScale,
        updateLayers: updateLayers,
        updateTimeline: updateTimeline,
        updateColors: updateColors,
        updatePalette: updatePalette,
        updateTools: updateTools,
        updatePreview: updatePreview,
        renderAll: renderAll
    };
})();
