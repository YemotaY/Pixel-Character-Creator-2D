/**
 * @module App
 * @description Haupt-Applikation und Entry-Point. Initialisiert den Application State,
 * bindet alle Event-Listener (Pointer, Touch, Keyboard, UI-Buttons) und verbindet
 * alle Module. Implementiert die Render-Pipeline mit requestAnimationFrame-Debouncing.
 * @depends Utils, History, LayerManager, DrawingEngine, Tools, Animation, ExportManager, UI
 */
'use strict';

(function() {
    /* ========================
     * Application State
     * ======================== */
    var app = {
        canvasWidth: 64,
        canvasHeight: 64,
        zoom: 8,
        panX: 0,
        panY: 0,
        showGrid: true,
        currentTool: 'pencil',
        brushSize: 1,
        primaryColor: '#000000',
        secondaryColor: '#ffffff',
        alpha: 255,
        mirrorMode: false,
        frames: [],
        currentFrame: 0,
        currentLayer: 0,
        fps: 8,
        palette: [
            '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00',
            '#ff00ff', '#00ffff', '#ff8800', '#8800ff', '#ff0088', '#00ff88',
            '#333333', '#666666', '#999999', '#cccccc',
            '#880000', '#008800', '#000088', '#888800',
            '#884400', '#448800', '#004488', '#440088',
            '#ffcccc', '#ccffcc', '#ccccff', '#ffffcc',
            '#ffdead', '#deb887', '#8b4513', '#d2691e'
        ],
        shapePreview: null,
        selectionRect: null,
        onColorChange: null,
        onToolChange: null,
        onStateChange: null
    };

    /* ========================
     * Initialization
     * ======================== */
    function init() {
        // Create first frame with one layer
        var frame = Animation.createFrame(app);
        app.frames.push(frame);

        DrawingEngine.init(app);

        // Callbacks
        app.onColorChange = function() {
            UI.updateColors(app);
        };
        app.onToolChange = function() {
            UI.updateTools(app);
        };
        app.onStateChange = function() {
            UI.renderAll(app);
        };

        // Set up event listeners
        setupCanvasEvents();
        setupToolEvents();
        setupColorEvents();
        setupLayerEvents();
        setupTimelineEvents();
        setupMenuEvents();
        setupExportEvents();
        setupPreviewEvents();
        setupZoomEvents();

        Tools.setupKeyboardShortcuts(app);

        // Calculate initial zoom to fit container
        fitZoom();

        // Initial render
        UI.renderAll(app);
        UI.updatePalette(app);
    }

    /**
     * Calculate zoom to fit canvas in container
     */
    function fitZoom() {
        var container = document.getElementById('canvas-container');
        var cw = container.clientWidth;
        var ch = container.clientHeight;
        var zx = Math.floor(cw / app.canvasWidth);
        var zy = Math.floor(ch / app.canvasHeight);
        app.zoom = Math.max(1, Math.min(zx, zy) - 1);
        app.panX = 0;
        app.panY = 0;
    }

    /* ========================
     * Canvas Pointer Events (Touch + Stylus + Mouse)
     * ======================== */
    function setupCanvasEvents() {
        var mainCanvas = document.getElementById('main-canvas');

        // Use pointer events for Apple Pencil support
        mainCanvas.addEventListener('pointerdown', onPointerDown, { passive: false });
        mainCanvas.addEventListener('pointermove', onPointerMove, { passive: false });
        mainCanvas.addEventListener('pointerup', onPointerUp, { passive: false });
        mainCanvas.addEventListener('pointerleave', onPointerUp, { passive: false });
        mainCanvas.addEventListener('pointercancel', onPointerUp, { passive: false });

        // Prevent default touch behavior to avoid scrolling
        mainCanvas.addEventListener('touchstart', function(e) { e.preventDefault(); }, { passive: false });
        mainCanvas.addEventListener('touchmove', function(e) { e.preventDefault(); }, { passive: false });

        // Prevent context menu
        mainCanvas.addEventListener('contextmenu', function(e) { e.preventDefault(); });

        // Pinch zoom on container
        var container = document.getElementById('canvas-container');
        var lastPinchDist = 0;

        container.addEventListener('touchstart', function(e) {
            if (e.touches.length === 2) {
                e.preventDefault();
                var dx = e.touches[0].clientX - e.touches[1].clientX;
                var dy = e.touches[0].clientY - e.touches[1].clientY;
                lastPinchDist = Math.sqrt(dx * dx + dy * dy);
            }
        }, { passive: false });

        container.addEventListener('touchmove', function(e) {
            if (e.touches.length === 2) {
                e.preventDefault();
                var dx = e.touches[0].clientX - e.touches[1].clientX;
                var dy = e.touches[0].clientY - e.touches[1].clientY;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var delta = dist - lastPinchDist;

                if (Math.abs(delta) > 10) {
                    if (delta > 0) {
                        app.zoom = Math.min(32, app.zoom + 1);
                    } else {
                        app.zoom = Math.max(1, app.zoom - 1);
                    }
                    lastPinchDist = dist;
                    UI.renderAll(app);
                }
            }
        }, { passive: false });

        // Mouse wheel zoom
        container.addEventListener('wheel', function(e) {
            e.preventDefault();
            if (e.deltaY < 0) {
                app.zoom = Math.min(32, app.zoom + 1);
            } else {
                app.zoom = Math.max(1, app.zoom - 1);
            }
            UI.renderAll(app);
        }, { passive: false });
    }

    function onPointerDown(e) {
        e.preventDefault();

        // Ignore touch for drawing (use only stylus and mouse)
        // But also allow finger drawing if no stylus
        if (e.pointerType === 'touch' && app.currentTool !== 'move') {
            // Two-finger gestures handled separately
            // Single touch = draw
        }

        var pixel = DrawingEngine.screenToPixel(app, e.clientX, e.clientY);

        // Right click or secondary button = secondary color / eraser
        if (e.button === 2 || e.button === 5) {
            var tmpColor = app.primaryColor;
            app.primaryColor = app.secondaryColor;
            DrawingEngine.startDraw(app, pixel.x, pixel.y, e.pressure);
            app.primaryColor = tmpColor;
        } else {
            DrawingEngine.startDraw(app, pixel.x, pixel.y, e.pressure);
        }

        requestRender();
    }

    function onPointerMove(e) {
        e.preventDefault();

        if (!DrawingEngine.getIsDrawing()) return;

        var pixel = DrawingEngine.screenToPixel(app, e.clientX, e.clientY);
        DrawingEngine.moveDraw(app, pixel.x, pixel.y, e.pressure);
        requestRender();
    }

    function onPointerUp(e) {
        e.preventDefault();
        var pixel = DrawingEngine.screenToPixel(app, e.clientX, e.clientY);
        DrawingEngine.endDraw(app, pixel.x, pixel.y);
        requestRender();
    }

    var renderRequested = false;
    function requestRender() {
        if (!renderRequested) {
            renderRequested = true;
            requestAnimationFrame(function() {
                renderRequested = false;
                UI.renderMainCanvas(app);
                UI.renderOverlay(app);
                UI.updatePreview(app);
            });
        }
    }

    /* ========================
     * Tool Events
     * ======================== */
    function setupToolEvents() {
        var toolBtns = document.querySelectorAll('.tool-btn');
        for (var i = 0; i < toolBtns.length; i++) {
            toolBtns[i].addEventListener('click', function(e) {
                var tool = this.getAttribute('data-tool');
                Tools.setTool(app, tool);
                UI.updateTools(app);
            });
        }

        var sizeBtns = document.querySelectorAll('.brush-size-btn');
        for (var i = 0; i < sizeBtns.length; i++) {
            sizeBtns[i].addEventListener('click', function() {
                app.brushSize = parseInt(this.getAttribute('data-size'));
                UI.updateTools(app);
            });
        }
    }

    /* ========================
     * Color Events
     * ======================== */
    function setupColorEvents() {
        document.getElementById('color-picker').addEventListener('input', function(e) {
            app.primaryColor = e.target.value;
            UI.updateColors(app);
        });

        document.getElementById('alpha-slider').addEventListener('input', function(e) {
            app.alpha = parseInt(e.target.value);
        });

        document.getElementById('btn-swap-colors').addEventListener('click', function() {
            var tmp = app.primaryColor;
            app.primaryColor = app.secondaryColor;
            app.secondaryColor = tmp;
            UI.updateColors(app);
        });

        document.getElementById('color-primary').addEventListener('click', function() {
            document.getElementById('color-picker').click();
        });

        document.getElementById('color-secondary').addEventListener('click', function() {
            var tmp = app.primaryColor;
            app.primaryColor = app.secondaryColor;
            app.secondaryColor = tmp;
            UI.updateColors(app);
            document.getElementById('color-picker').click();
        });

        document.getElementById('btn-add-color').addEventListener('click', function() {
            if (app.palette.indexOf(app.primaryColor) === -1) {
                app.palette.push(app.primaryColor);
                UI.updatePalette(app);
            }
        });
    }

    /* ========================
     * Layer Events
     * ======================== */
    function setupLayerEvents() {
        document.getElementById('btn-add-layer').addEventListener('click', function() {
            History.saveState(app);
            LayerManager.addLayer(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-delete-layer').addEventListener('click', function() {
            History.saveState(app);
            LayerManager.deleteLayer(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-merge-layer').addEventListener('click', function() {
            History.saveState(app);
            LayerManager.mergeDown(app);
            UI.renderAll(app);
        });
    }

    /* ========================
     * Timeline Events
     * ======================== */
    function setupTimelineEvents() {
        document.getElementById('btn-add-frame').addEventListener('click', function() {
            History.saveState(app);
            Animation.addFrame(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-dup-frame').addEventListener('click', function() {
            History.saveState(app);
            Animation.duplicateFrame(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-del-frame').addEventListener('click', function() {
            History.saveState(app);
            Animation.deleteFrame(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-stop').addEventListener('click', function() {
            Animation.stop();
            document.getElementById('btn-play').textContent = '▶';
        });

        document.getElementById('btn-play').addEventListener('click', function() {
            if (Animation.getIsPlaying()) {
                Animation.stop();
                this.textContent = '▶';
            } else {
                var fps = parseInt(document.getElementById('fps-input').value) || 8;
                app.fps = fps;
                Animation.play(app, fps, function() {
                    UI.renderAll(app);
                });
                this.textContent = '⏸';
            }
        });

        document.getElementById('btn-onion').addEventListener('click', function() {
            var isOn = Animation.toggleOnionSkinning();
            this.classList.toggle('active', isOn);
            UI.renderOverlay(app);
        });
    }

    /* ========================
     * Menu Events
     * ======================== */
    function setupMenuEvents() {
        document.getElementById('btn-menu').addEventListener('click', function() {
            document.getElementById('menu-overlay').classList.remove('hidden');
        });

        document.getElementById('btn-close-menu').addEventListener('click', function() {
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        document.getElementById('menu-overlay').addEventListener('click', function(e) {
            if (e.target === this) this.classList.add('hidden');
        });

        // New project
        document.getElementById('btn-new').addEventListener('click', function() {
            document.getElementById('menu-overlay').classList.add('hidden');
            document.getElementById('new-dialog').classList.remove('hidden');
        });

        // Template buttons in new dialog
        var templateBtns = document.querySelectorAll('.template-btn');
        for (var i = 0; i < templateBtns.length; i++) {
            templateBtns[i].addEventListener('click', function() {
                var w = parseInt(this.getAttribute('data-w'));
                var h = parseInt(this.getAttribute('data-h'));
                document.getElementById('new-width').value = w;
                document.getElementById('new-height').value = h;
                // Update active state
                var all = document.querySelectorAll('.template-btn');
                for (var j = 0; j < all.length; j++) all[j].classList.remove('active');
                this.classList.add('active');
            });
        }

        document.getElementById('btn-create-new').addEventListener('click', function() {
            var w = parseInt(document.getElementById('new-width').value) || 64;
            var h = parseInt(document.getElementById('new-height').value) || 64;
            createNewProject(w, h);
            document.getElementById('new-dialog').classList.add('hidden');
        });

        document.getElementById('btn-cancel-new').addEventListener('click', function() {
            document.getElementById('new-dialog').classList.add('hidden');
        });

        // Size presets in menu
        var sizePresets = document.querySelectorAll('.size-preset');
        for (var i = 0; i < sizePresets.length; i++) {
            sizePresets[i].addEventListener('click', function() {
                var w = parseInt(this.getAttribute('data-w'));
                var h = parseInt(this.getAttribute('data-h'));
                document.getElementById('custom-width').value = w;
                document.getElementById('custom-height').value = h;
                var all = document.querySelectorAll('.size-preset');
                for (var j = 0; j < all.length; j++) all[j].classList.remove('active');
                this.classList.add('active');
            });
        }

        document.getElementById('btn-apply-size').addEventListener('click', function() {
            var w = parseInt(document.getElementById('custom-width').value) || 64;
            var h = parseInt(document.getElementById('custom-height').value) || 64;
            resizeCanvas(w, h);
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        // Save/Load project
        document.getElementById('btn-save-project').addEventListener('click', function() {
            ExportManager.saveProject(app);
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        document.getElementById('btn-load-project').addEventListener('click', function() {
            document.getElementById('file-input').click();
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        document.getElementById('file-input').addEventListener('change', function(e) {
            var file = e.target.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function(ev) {
                ExportManager.loadProject(app, ev.target.result, function() {
                    fitZoom();
                    History.clear();
                    DrawingEngine.init(app);
                    UI.renderAll(app);
                    UI.updatePalette(app);
                });
            };
            reader.readAsText(file);
            e.target.value = '';
        });

        // Export buttons in menu
        document.getElementById('btn-export-png').addEventListener('click', function() {
            ExportManager.exportPNG(app, 1);
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        document.getElementById('btn-export-sprite').addEventListener('click', function() {
            ExportManager.exportSpritesheet(app, 1);
            document.getElementById('menu-overlay').classList.add('hidden');
        });

        document.getElementById('btn-export-gif').addEventListener('click', function() {
            ExportManager.exportGIF(app, 1);
            document.getElementById('menu-overlay').classList.add('hidden');
        });
    }

    /* ========================
     * Export Dialog Events
     * ======================== */
    function setupExportEvents() {
        document.getElementById('btn-export').addEventListener('click', function() {
            showExportDialog();
        });

        document.getElementById('btn-do-export').addEventListener('click', function() {
            var scale = parseInt(document.getElementById('export-scale').value) || 1;
            ExportManager.exportPNG(app, scale);
            document.getElementById('export-dialog').classList.add('hidden');
        });

        document.getElementById('btn-cancel-export').addEventListener('click', function() {
            document.getElementById('export-dialog').classList.add('hidden');
        });

        document.getElementById('export-dialog').addEventListener('click', function(e) {
            if (e.target === this) this.classList.add('hidden');
        });

        document.getElementById('export-scale').addEventListener('change', function() {
            updateExportPreview();
        });
    }

    function showExportDialog() {
        document.getElementById('export-dialog').classList.remove('hidden');
        updateExportPreview();
    }

    function updateExportPreview() {
        var scale = parseInt(document.getElementById('export-scale').value) || 1;
        var canvas = document.getElementById('export-preview-canvas');
        canvas.width = app.canvasWidth * scale;
        canvas.height = app.canvasHeight * scale;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        var frame = app.frames[app.currentFrame];
        var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);
        ctx.drawImage(composite, 0, 0, canvas.width, canvas.height);
    }

    /* ========================
     * Preview Events
     * ======================== */
    function setupPreviewEvents() {
        document.getElementById('btn-preview').addEventListener('click', function() {
            var previewWin = document.getElementById('preview-window');
            previewWin.classList.toggle('hidden');
            UI.updatePreview(app);
        });

        document.getElementById('btn-close-preview').addEventListener('click', function() {
            document.getElementById('preview-window').classList.add('hidden');
        });

        document.getElementById('preview-scale').addEventListener('change', function() {
            UI.updatePreview(app);
        });
    }

    /* ========================
     * Zoom Events
     * ======================== */
    function setupZoomEvents() {
        document.getElementById('btn-zoom-in').addEventListener('click', function() {
            app.zoom = Math.min(32, app.zoom + 1);
            UI.renderAll(app);
        });

        document.getElementById('btn-zoom-out').addEventListener('click', function() {
            app.zoom = Math.max(1, app.zoom - 1);
            UI.renderAll(app);
        });

        document.getElementById('btn-grid').addEventListener('click', function() {
            app.showGrid = !app.showGrid;
            this.classList.toggle('active', app.showGrid);
            UI.renderGrid(app);
        });

        document.getElementById('btn-undo').addEventListener('click', function() {
            History.undo(app);
            UI.renderAll(app);
        });

        document.getElementById('btn-redo').addEventListener('click', function() {
            History.redo(app);
            UI.renderAll(app);
        });
    }

    /* ========================
     * Helper Functions
     * ======================== */
    function createNewProject(w, h) {
        app.canvasWidth = w;
        app.canvasHeight = h;
        app.frames = [];
        app.currentFrame = 0;
        app.currentLayer = 0;
        app.panX = 0;
        app.panY = 0;

        var frame = Animation.createFrame(app);
        app.frames.push(frame);

        History.clear();
        DrawingEngine.init(app);
        fitZoom();
        UI.renderAll(app);
    }

    function resizeCanvas(newW, newH) {
        History.saveState(app);

        for (var f = 0; f < app.frames.length; f++) {
            for (var l = 0; l < app.frames[f].layers.length; l++) {
                var layer = app.frames[f].layers[l];
                var newCanvas = Utils.createCanvas(newW, newH);
                newCanvas.getContext('2d').drawImage(layer.canvas, 0, 0);
                layer.canvas = newCanvas;
            }
        }

        app.canvasWidth = newW;
        app.canvasHeight = newH;
        DrawingEngine.init(app);
        fitZoom();
        UI.renderAll(app);
    }

    /* ========================
     * Start
     * ======================== */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
