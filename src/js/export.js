/**
 * @module ExportManager
 * @description Export-System für PNG, Spritesheet, animiertes GIF und Projekt-IO.
 * Enthält einen vollständigen GIF89a-Encoder mit LZW-Kompression (keine externe Library).
 * Projekt-Speicherung als JSON mit base64-codierten Canvas-Daten.
 * @depends Utils, LayerManager
 */
'use strict';

var ExportManager = (function() {

    /**
     * Export current frame as PNG
     */
    function exportPNG(app, scale) {
        scale = scale || 1;
        var frame = app.frames[app.currentFrame];
        var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);

        var exportCanvas = Utils.createCanvas(app.canvasWidth * scale, app.canvasHeight * scale);
        var ctx = exportCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(composite, 0, 0, app.canvasWidth * scale, app.canvasHeight * scale);

        var dataUrl = exportCanvas.toDataURL('image/png');
        Utils.downloadFile(dataUrl, 'character_' + Date.now() + '.png');
    }

    /**
     * Export all frames as spritesheet
     */
    function exportSpritesheet(app, scale) {
        scale = scale || 1;
        var cols = Math.ceil(Math.sqrt(app.frames.length));
        var rows = Math.ceil(app.frames.length / cols);

        var sheetW = app.canvasWidth * cols * scale;
        var sheetH = app.canvasHeight * rows * scale;

        var sheet = Utils.createCanvas(sheetW, sheetH);
        var ctx = sheet.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        for (var i = 0; i < app.frames.length; i++) {
            var frame = app.frames[i];
            var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);
            var col = i % cols;
            var row = Math.floor(i / cols);
            ctx.drawImage(
                composite,
                col * app.canvasWidth * scale,
                row * app.canvasHeight * scale,
                app.canvasWidth * scale,
                app.canvasHeight * scale
            );
        }

        var dataUrl = sheet.toDataURL('image/png');
        Utils.downloadFile(dataUrl, 'spritesheet_' + Date.now() + '.png');
    }

    /**
     * Export as animated GIF (simple implementation using canvas frames)
     * Since we're vanilla JS, we'll create a simple frame-by-frame download
     */
    function exportGIF(app, scale) {
        scale = scale || 1;
        // Simple GIF encoder - we'll use a basic approach
        // Create frames and export as individual PNGs in a zip-like approach
        // For true GIF, we implement a minimal GIF encoder

        var frames = [];
        for (var i = 0; i < app.frames.length; i++) {
            var frame = app.frames[i];
            var composite = LayerManager.compositeLayers(frame, app.canvasWidth, app.canvasHeight);
            var exportCanvas = Utils.createCanvas(app.canvasWidth * scale, app.canvasHeight * scale);
            var ctx = exportCanvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(composite, 0, 0, app.canvasWidth * scale, app.canvasHeight * scale);
            frames.push(exportCanvas);
        }

        // Use minimal GIF89a encoder
        var gif = encodeGIF(frames, app.fps || 8);
        var blob = new Blob([gif], { type: 'image/gif' });
        var url = URL.createObjectURL(blob);
        Utils.downloadFile(url, 'animation_' + Date.now() + '.gif');
        setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }

    /**
     * Minimal GIF89a encoder
     */
    function encodeGIF(frames, fps) {
        var width = frames[0].width;
        var height = frames[0].height;
        var delay = Math.round(100 / fps); // in 1/100th sec

        var buffer = [];

        function writeByte(b) { buffer.push(b & 0xFF); }
        function writeShort(s) { writeByte(s & 0xFF); writeByte((s >> 8) & 0xFF); }
        function writeString(s) { for (var i = 0; i < s.length; i++) writeByte(s.charCodeAt(i)); }
        function writeBytes(arr) { for (var i = 0; i < arr.length; i++) writeByte(arr[i]); }

        // Build global color table from all frames
        var colorMap = {};
        var colorTable = [];
        var allFramePixels = [];

        for (var f = 0; f < frames.length; f++) {
            var ctx = frames[f].getContext('2d');
            var imageData = ctx.getImageData(0, 0, width, height);
            var data = imageData.data;
            var framePixels = [];

            for (var i = 0; i < data.length; i += 4) {
                var r = data[i];
                var g = data[i + 1];
                var b = data[i + 2];
                var a = data[i + 3];

                // Quantize to reduce colors
                r = (r >> 2) << 2;
                g = (g >> 2) << 2;
                b = (b >> 2) << 2;

                var key;
                if (a < 128) {
                    key = 'transparent';
                } else {
                    key = r + ',' + g + ',' + b;
                }

                if (colorMap[key] === undefined) {
                    if (colorTable.length < 255) {
                        colorMap[key] = colorTable.length;
                        if (key === 'transparent') {
                            colorTable.push([0, 0, 0]);
                        } else {
                            colorTable.push([r, g, b]);
                        }
                    } else {
                        // Find closest
                        colorMap[key] = 0;
                    }
                }
                framePixels.push(colorMap[key]);
            }
            allFramePixels.push(framePixels);
        }

        // Ensure transparent color index
        var transparentIndex = colorMap['transparent'] !== undefined ? colorMap['transparent'] : -1;

        // Pad color table to power of 2
        var tableSize = 2;
        while (tableSize < colorTable.length) tableSize *= 2;
        tableSize = Math.max(tableSize, 4);
        while (colorTable.length < tableSize) colorTable.push([0, 0, 0]);

        var paletteBits = Math.log2(tableSize);

        // GIF Header
        writeString('GIF89a');

        // Logical Screen Descriptor
        writeShort(width);
        writeShort(height);
        writeByte(0x80 | ((paletteBits - 1) & 7) | (((paletteBits - 1) & 7) << 4)); // GCT flag
        writeByte(0); // background color index
        writeByte(0); // pixel aspect ratio

        // Global Color Table
        for (var i = 0; i < tableSize; i++) {
            writeByte(colorTable[i][0]);
            writeByte(colorTable[i][1]);
            writeByte(colorTable[i][2]);
        }

        // Netscape extension for looping
        writeByte(0x21); // Extension
        writeByte(0xFF); // App extension
        writeByte(11);   // Block size
        writeString('NETSCAPE2.0');
        writeByte(3);    // Sub-block size
        writeByte(1);    // Loop sub-block ID
        writeShort(0);   // Loop count (0 = infinite)
        writeByte(0);    // Block terminator

        // Write frames
        for (var f = 0; f < allFramePixels.length; f++) {
            // Graphic Control Extension
            writeByte(0x21); // Extension
            writeByte(0xF9); // Graphic control
            writeByte(4);    // Block size
            writeByte(transparentIndex >= 0 ? 0x09 : 0x08); // Disposal + transparent flag
            writeShort(delay);
            writeByte(transparentIndex >= 0 ? transparentIndex : 0);
            writeByte(0);    // Terminator

            // Image Descriptor
            writeByte(0x2C);
            writeShort(0);   // Left
            writeShort(0);   // Top
            writeShort(width);
            writeShort(height);
            writeByte(0);    // No local color table

            // LZW encode
            var minCodeSize = Math.max(2, paletteBits);
            writeByte(minCodeSize);

            var pixels = allFramePixels[f];
            var encoded = lzwEncode(pixels, minCodeSize);

            // Write sub-blocks
            var pos = 0;
            while (pos < encoded.length) {
                var blockSize = Math.min(255, encoded.length - pos);
                writeByte(blockSize);
                for (var j = 0; j < blockSize; j++) {
                    writeByte(encoded[pos + j]);
                }
                pos += blockSize;
            }
            writeByte(0); // Block terminator
        }

        // Trailer
        writeByte(0x3B);

        return new Uint8Array(buffer);
    }

    /**
     * LZW encoding for GIF
     */
    function lzwEncode(pixels, minCodeSize) {
        var clearCode = 1 << minCodeSize;
        var eoiCode = clearCode + 1;
        var codeSize = minCodeSize + 1;
        var nextCode = eoiCode + 1;
        var maxCode = (1 << codeSize);

        var output = [];
        var bitBuffer = 0;
        var bitCount = 0;

        function writeCode(code) {
            bitBuffer |= (code << bitCount);
            bitCount += codeSize;
            while (bitCount >= 8) {
                output.push(bitBuffer & 0xFF);
                bitBuffer >>= 8;
                bitCount -= 8;
            }
        }

        // Initialize code table
        var codeTable = {};
        for (var i = 0; i < clearCode; i++) {
            codeTable[String(i)] = i;
        }

        writeCode(clearCode);

        var prefix = String(pixels[0]);

        for (var i = 1; i < pixels.length; i++) {
            var suffix = String(pixels[i]);
            var combined = prefix + ',' + suffix;

            if (codeTable[combined] !== undefined) {
                prefix = combined;
            } else {
                writeCode(codeTable[prefix]);

                if (nextCode < 4096) {
                    codeTable[combined] = nextCode++;
                    if (nextCode > maxCode && codeSize < 12) {
                        codeSize++;
                        maxCode = 1 << codeSize;
                    }
                } else {
                    // Reset
                    writeCode(clearCode);
                    codeTable = {};
                    for (var j = 0; j < clearCode; j++) {
                        codeTable[String(j)] = j;
                    }
                    nextCode = eoiCode + 1;
                    codeSize = minCodeSize + 1;
                    maxCode = 1 << codeSize;
                }

                prefix = suffix;
            }
        }

        writeCode(codeTable[prefix]);
        writeCode(eoiCode);

        // Flush remaining bits
        if (bitCount > 0) {
            output.push(bitBuffer & 0xFF);
        }

        return output;
    }

    /**
     * Save project as JSON
     */
    function saveProject(app) {
        var project = {
            version: 1,
            canvasWidth: app.canvasWidth,
            canvasHeight: app.canvasHeight,
            currentFrame: app.currentFrame,
            currentLayer: app.currentLayer,
            primaryColor: app.primaryColor,
            secondaryColor: app.secondaryColor,
            palette: app.palette.slice(),
            fps: app.fps,
            frames: []
        };

        for (var f = 0; f < app.frames.length; f++) {
            var frame = { layers: [] };
            for (var l = 0; l < app.frames[f].layers.length; l++) {
                var layer = app.frames[f].layers[l];
                frame.layers.push({
                    name: layer.name,
                    visible: layer.visible,
                    opacity: layer.opacity,
                    data: layer.canvas.toDataURL('image/png')
                });
            }
            project.frames.push(frame);
        }

        var json = JSON.stringify(project);
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        Utils.downloadFile(url, 'character_project_' + Date.now() + '.json');
        setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }

    /**
     * Load project from JSON
     */
    function loadProject(app, jsonString, callback) {
        try {
            var project = JSON.parse(jsonString);
            app.canvasWidth = project.canvasWidth;
            app.canvasHeight = project.canvasHeight;
            app.primaryColor = project.primaryColor || '#000000';
            app.secondaryColor = project.secondaryColor || '#ffffff';
            app.palette = project.palette || [];
            app.fps = project.fps || 8;
            app.frames = [];

            var totalLayers = 0;
            var loadedLayers = 0;

            for (var f = 0; f < project.frames.length; f++) {
                totalLayers += project.frames[f].layers.length;
            }

            for (var f = 0; f < project.frames.length; f++) {
                var frame = { layers: [] };
                app.frames.push(frame);

                for (var l = 0; l < project.frames[f].layers.length; l++) {
                    (function(frameIdx, layerIdx, layerData) {
                        var img = new Image();
                        img.onload = function() {
                            var canvas = Utils.createCanvas(app.canvasWidth, app.canvasHeight);
                            canvas.getContext('2d').drawImage(img, 0, 0);
                            app.frames[frameIdx].layers[layerIdx] = {
                                name: layerData.name,
                                visible: layerData.visible,
                                opacity: layerData.opacity,
                                canvas: canvas
                            };
                            loadedLayers++;
                            if (loadedLayers === totalLayers && callback) {
                                app.currentFrame = project.currentFrame || 0;
                                app.currentLayer = project.currentLayer || 0;
                                callback();
                            }
                        };
                        img.src = layerData.data;

                        // Placeholder until loaded
                        frame.layers.push({
                            name: layerData.name,
                            visible: layerData.visible,
                            opacity: layerData.opacity,
                            canvas: Utils.createCanvas(app.canvasWidth, app.canvasHeight)
                        });
                    })(f, l, project.frames[f].layers[l]);
                }
            }
        } catch (e) {
            console.error('Failed to load project:', e);
            alert('Fehler beim Laden des Projekts: ' + e.message);
        }
    }

    return {
        exportPNG: exportPNG,
        exportSpritesheet: exportSpritesheet,
        exportGIF: exportGIF,
        saveProject: saveProject,
        loadProject: loadProject
    };
})();
