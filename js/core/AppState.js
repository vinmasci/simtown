/**
 * Application state management
 */

import { MODES, SCALE } from '../utils/constants.js';

export class AppState {
    constructor() {
        this.roads = [];
        this.plots = [];
        this.currentMode = null;
        this.mousePos = null;
    }

    setMode(mode) {
        this.currentMode = mode;
        this.updateUI();
    }

    addRoad(road) {
        this.roads.push(road);
        this.updateStats();
    }

    addPlot(plot) {
        this.plots.push(plot);
        this.updateStats();
    }

    getRoads() {
        return this.roads;
    }

    getPlots() {
        return this.plots;
    }

    clearAll() {
        this.roads = [];
        this.plots = [];
        this.updateStats();
    }

    updateStats() {
        const roadCount = document.getElementById('roadCount');
        const plotCount = document.getElementById('plotCount');
        const totalLength = document.getElementById('totalLength');

        if (roadCount) roadCount.textContent = this.roads.length;
        if (plotCount) plotCount.textContent = this.plots.length;
        
        if (totalLength) {
            let length = 0;
            this.roads.forEach(road => {
                length += road.getLength(SCALE);
            });
            totalLength.textContent = Math.round(length);
        }
    }

    updateUI() {
        // Update button states
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const btnId = {
            [MODES.ROAD]: 'roadBtn',
            [MODES.CURVE]: 'curveBtn',
            [MODES.EDIT]: 'editBtn',
            [MODES.PLOT]: 'plotBtn'
        }[this.currentMode];
        
        if (btnId) {
            const btn = document.getElementById(btnId);
            if (btn) btn.classList.add('active');
        }
        
        // Update cursor
        const canvas = document.getElementById('canvas');
        if (canvas) {
            canvas.style.cursor = this.currentMode === MODES.EDIT ? 'pointer' : 'crosshair';
        }
        
        // Update status
        const statusMessages = {
            [MODES.ROAD]: 'Click to place straight road points',
            [MODES.CURVE]: 'Click 1: Start | Click 2: Forward (Y) | Click 3: Sideways (X)',
            [MODES.EDIT]: 'Drag points to adjust | Right-click to add nodes',
            [MODES.PLOT]: 'Click 3 points, then drag for 4th point'
        };
        
        this.updateStatus(statusMessages[this.currentMode] || 'Select a mode');
    }

    updateStatus(text) {
        const statusEl = document.getElementById('status');
        if (statusEl) {
            statusEl.textContent = text;
        }
    }
}