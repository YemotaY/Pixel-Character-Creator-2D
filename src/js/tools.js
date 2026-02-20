/**
 * @module Tools
 * @description Zentrale Werkzeug-Definitionen mit Cursor-Typen und Tastaturkürzeln.
 * Verwaltet den aktiven Werkzeug-Zustand und Keyboard-Event-Handler.
 * @depends History
 */
'use strict';

var Tools = (function() {
    var tools = {
        pencil:     { name: 'Stift',       cursor: 'crosshair',  shortcut: 'b' },
        eraser:     { name: 'Radierer',    cursor: 'crosshair',  shortcut: 'e' },
        bucket:     { name: 'Füllen',      cursor: 'crosshair',  shortcut: 'g' },
        line:       { name: 'Linie',       cursor: 'crosshair',  shortcut: 'l' },
        rect:       { name: 'Rechteck',    cursor: 'crosshair',  shortcut: 'r' },
        circle:     { name: 'Kreis',       cursor: 'crosshair',  shortcut: 'c' },
        select:     { name: 'Auswahl',     cursor: 'crosshair',  shortcut: 's' },
        move:       { name: 'Verschieben', cursor: 'grab',       shortcut: 'v' },
        eyedropper: { name: 'Pipette',     cursor: 'crosshair',  shortcut: 'i' },
        mirror:     { name: 'Spiegel',     cursor: 'default',    shortcut: 'm' }
    };

    function setTool(app, toolName) {
        if (toolName === 'mirror') {
            app.mirrorMode = !app.mirrorMode;
            return;
        }
        if (tools[toolName]) {
            app.currentTool = toolName;
            var container = document.getElementById('canvas-container');
            container.style.cursor = tools[toolName].cursor;
        }
    }

    function getTool(name) {
        return tools[name] || null;
    }

    function setupKeyboardShortcuts(app) {
        document.addEventListener('keydown', function(e) {
            // Don't trigger shortcuts when typing in inputs
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            var key = e.key.toLowerCase();

            // Tool shortcuts
            for (var toolName in tools) {
                if (tools[toolName].shortcut === key) {
                    setTool(app, toolName);
                    if (app.onToolChange) app.onToolChange();
                    e.preventDefault();
                    return;
                }
            }

            // Undo/Redo
            if ((e.ctrlKey || e.metaKey) && key === 'z') {
                if (e.shiftKey) {
                    History.redo(app);
                } else {
                    History.undo(app);
                }
                if (app.onStateChange) app.onStateChange();
                e.preventDefault();
                return;
            }

            // Brush size
            if (key === '[') {
                app.brushSize = Math.max(1, app.brushSize - 1);
                if (app.onToolChange) app.onToolChange();
            }
            if (key === ']') {
                app.brushSize = Math.min(16, app.brushSize + 1);
                if (app.onToolChange) app.onToolChange();
            }

            // Swap colors
            if (key === 'x') {
                var tmp = app.primaryColor;
                app.primaryColor = app.secondaryColor;
                app.secondaryColor = tmp;
                if (app.onColorChange) app.onColorChange();
            }
        });
    }

    return {
        setTool: setTool,
        getTool: getTool,
        setupKeyboardShortcuts: setupKeyboardShortcuts
    };
})();
