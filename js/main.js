// Main application coordinator

import { MODES, SCALE } from './utils/constants.js';
import { Road } from './core/road.js';
import { Plot } from './core/plot.js';
import { IntersectionManager } from './core/intersection.js';
import { Renderer } from './ui/renderer.js';
import { RoadMode } from './modes/roadMode.js';
import { CurveMode } from './modes/curveMode.js';
import { EditMode } from './modes/editMode.js';
import { PlotMode } from './modes/plotMode.js';

class RoadSystem {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.renderer = new Renderer(this.canvas);
        
        // Data managers
        this.roads = [];
        this.plots = [];
        this.intersectionManager = new IntersectionManager();
        
        // Modes
        this.modes = {
            [MODES.ROAD]: new RoadMode(this, this.renderer),
            [MODES.CURVE]: new CurveMode(this, this.renderer),
            [MODES.EDIT]: new EditMode(this, this.renderer),
            [MODES.PLOT]: new PlotMode(this, { addPlot: (p) => this.plots.push(p) }, this.renderer)
        };
        
        this.currentMode = null;
        this.mousePos = null;
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.attachEventListeners();
        this.draw();
    }

    resizeCanvas() {
        const container = document.getElementById('canvas-container');
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        this.draw();
    }

    attachEventListeners() {
        window.addEventListener('resize', () => this.resizeCanvas());
        
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    }

    setMode(mode) {
        if (this.currentMode && this.modes[this.currentMode]) {
            this.modes[this.currentMode].deactivate();
        }
        
        this.currentMode = mode;
        
        // Update UI buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const btnId = {
            [MODES.ROAD]: 'roadBtn',
            [MODES.CURVE]: 'curveBtn',
            [MODES.EDIT]: 'editBtn',
            [MODES.PLOT]: 'plotBtn'
        }[mode];
        
        if (btnId) {
            document.getElementById(btnId).classList.add('active');
        }
        
        // Set cursor
        if (mode === MODES.EDIT) {
            this.canvas.style.cursor = 'pointer';
        } else {
            this.canvas.style.cursor = 'crosshair';
        }
        
        // Update status
        const statusMessages = {
            [MODES.ROAD]: 'Click to place straight road points',
            [MODES.CURVE]: 'Click 1: Start | Click 2: Forward (Y) | Click 3: Sideways (X)',
            [MODES.EDIT]: 'Drag points to adjust | Right-click to add nodes',
            [MODES.PLOT]: 'Click 3 points, then drag for 4th point'
        };
        
        this.updateStatus(statusMessages[mode] || 'Select a mode');
        
        if (this.modes[mode]) {
            this.modes[mode].activate();
        }
        
        this.draw();
    }

    updateStatus(text) {
        const statusEl = document.getElementById('status');
        if (statusEl) {
            statusEl.textContent = text;
        }
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (!this.currentMode || !this.modes[this.currentMode]) return;
        
        const mode = this.modes[this.currentMode];
        if (mode.handleClick) {
            const result = mode.handleClick(x, y);
            if (typeof result === 'string') {
                this.updateStatus(result);
            }
        }
        
        this.updateStats();
        this.draw();
    }

    handleRightClick(e) {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (this.currentMode === MODES.EDIT) {
            const editMode = this.modes[MODES.EDIT];
            if (editMode.handleRightClick) {
                editMode.handleRightClick(x, y);
                this.draw();
            }
        }
        
        return false;
    }

    handleMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (!this.currentMode || !this.modes[this.currentMode]) return;
        
        const mode = this.modes[this.currentMode];
        if (mode.handleMouseDown) {
            mode.handleMouseDown(x, y);
            this.draw();
        }
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.mousePos = { x, y };
        
        if (!this.currentMode || !this.modes[this.currentMode]) return;
        
        const mode = this.modes[this.currentMode];
        if (mode.handleMouseMove) {
            mode.handleMouseMove(x, y);
            this.draw();
        }
    }

    handleMouseUp(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if (!this.currentMode || !this.modes[this.currentMode]) return;
        
        const mode = this.modes[this.currentMode];
        if (mode.handleMouseUp) {
            const result = mode.handleMouseUp(x, y);
            if (typeof result === 'string') {
                this.updateStatus(result);
            }
        }
        
        this.updateStats();
        this.draw();
    }

    handleKeyDown(e) {
        if (e.key === 'Shift') {
            if (this.modes[MODES.ROAD]) this.modes[MODES.ROAD].setShiftPressed(true);
            if (this.modes[MODES.CURVE]) this.modes[MODES.CURVE].setShiftPressed(true);
            this.draw();
        }
        
        if (e.key === 'Escape') {
            // Reset current mode
            if (this.currentMode && this.modes[this.currentMode]) {
                this.modes[this.currentMode].deactivate();
                this.modes[this.currentMode].activate();
                this.draw();
            }
        }
    }

    handleKeyUp(e) {
        if (e.key === 'Shift') {
            if (this.modes[MODES.ROAD]) this.modes[MODES.ROAD].setShiftPressed(false);
            if (this.modes[MODES.CURVE]) this.modes[MODES.CURVE].setShiftPressed(false);
            this.draw();
        }
    }

    // Road management methods for modes to use
    getRoads() {
        return this.roads;
    }

    addRoad(road) {
        this.roads.push(road);
        this.updateStats();
    }

    clearAll() {
        this.roads = [];
        this.plots = [];
        
        // Reset all modes
        Object.values(this.modes).forEach(mode => {
            mode.deactivate();
            mode.activate();
        });
        
        this.updateStats();
        this.draw();
    }

    updateStats() {
        document.getElementById('roadCount').textContent = this.roads.length;
        document.getElementById('plotCount').textContent = this.plots.length;
        
        let totalLength = 0;
        this.roads.forEach(road => {
            totalLength += road.getLength(SCALE);
        });
        document.getElementById('totalLength').textContent = Math.round(totalLength);
    }
    
    findAllIntersectionPoints() {
        const intersections = [];
        const processedNodes = new Set();
        
        // Find nodes that connect 3 or more road segments
        this.roads.forEach(road => {
            road.points.forEach(point => {
                const key = `${Math.round(point.x)},${Math.round(point.y)}`;
                
                if (!processedNodes.has(key)) {
                    // Count how many road segments connect at this point
                    let connectionCount = 0;
                    
                    this.roads.forEach(r => {
                        // Check if this point is at the start or end
                        const endpoints = r.getEndpoints();
                        if ((Math.abs(endpoints[0].x - point.x) < 5 && Math.abs(endpoints[0].y - point.y) < 5) ||
                            (Math.abs(endpoints[1].x - point.x) < 5 && Math.abs(endpoints[1].y - point.y) < 5)) {
                            connectionCount++;
                        }
                        
                        // Check if this point is in the middle of the road
                        for (let i = 1; i < r.points.length - 1; i++) {
                            if (Math.abs(r.points[i].x - point.x) < 5 && Math.abs(r.points[i].y - point.y) < 5) {
                                connectionCount += 2; // Middle points connect two segments
                                break;
                            }
                        }
                    });
                    
                    // If 3 or more segments meet here, it's an intersection
                    if (connectionCount >= 3) {
                        intersections.push({ x: point.x, y: point.y });
                        processedNodes.add(key);
                    }
                }
            });
        });
        
        return intersections;
    }

    draw() {
        this.renderer.clear();
        this.renderer.drawGrid();
        
        // Find all intersection points
        const intersectionPoints = this.findAllIntersectionPoints();
        
        // Draw all roads first (with center lines)
        this.roads.forEach(road => {
            this.renderer.drawRoad(road);
        });
        
        // Then draw intersection squares on top to mask the center lines
        this.renderer.drawIntersections(intersectionPoints);
        
        // Draw edit handles if in edit mode
        if (this.currentMode === MODES.EDIT) {
            this.roads.forEach(road => {
                const editMode = this.modes[MODES.EDIT];
                const isSelected = editMode.getSelectedRoad && editMode.getSelectedRoad() === road;
                this.renderer.drawEditHandles(road, isSelected);
            });
        }
        
        // Draw road endpoints for snapping
        if (this.currentMode === MODES.ROAD || this.currentMode === MODES.CURVE) {
            this.renderer.drawRoadEndpoints(this.roads);
        }
        
        // Draw mode-specific previews
        if (this.currentMode === MODES.CURVE) {
            const curveMode = this.modes[MODES.CURVE];
            const preview = curveMode.getPreviewData(this.mousePos);
            if (preview) {
                if (preview.type === 'curve') {
                    this.renderer.drawGhostRoad(preview.start, preview.end, preview.control);
                } else {
                    // This is the forward distance preview - mark it as curve mode
                    const isCurveForward = curveMode.getClickCount() === 1;
                    this.renderer.drawGhostRoad(preview.start, preview.end, null, isCurveForward);
                }
            }
            
            // Draw placed points
            const points = curveMode.getPoints();
            const ctx = this.renderer.ctx;
            if (points.start) {
                ctx.fillStyle = '#4CAF50';
                ctx.beginPath();
                ctx.arc(points.start.x, points.start.y, 8, 0, 2 * Math.PI);
                ctx.fill();
            }
            if (points.end) {
                ctx.fillStyle = '#4CAF50';
                ctx.beginPath();
                ctx.arc(points.end.x, points.end.y, 8, 0, 2 * Math.PI);
                ctx.fill();
            }
            
            // Show snap highlights for curves
            if (preview && preview.type === 'curve') {
                // Check for endpoint snapping first
                const endpointSnap = curveMode.findNearestEndpoint(preview.end.x, preview.end.y);
                if (endpointSnap) {
                    // Draw endpoint highlight in cyan
                    ctx.strokeStyle = '#00CED1';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(endpointSnap.x, endpointSnap.y, 14, 0, 2 * Math.PI);
                    ctx.stroke();
                    
                    ctx.fillStyle = '#00CED1';
                    ctx.beginPath();
                    ctx.arc(endpointSnap.x, endpointSnap.y, 5, 0, 2 * Math.PI);
                    ctx.fill();
                } else {
                    // Show intersection highlights along the curve
                    const curveIntersections = curveMode.findCurveIntersectionsPreview(preview.end, preview.control);
                    
                    // Draw all intersection points along the curve in gold
                    for (const inter of curveIntersections) {
                        ctx.strokeStyle = '#FFD700';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.arc(inter.point.x, inter.point.y, 12, 0, 2 * Math.PI);
                        ctx.stroke();
                        
                        ctx.fillStyle = '#FFD700';
                        ctx.beginPath();
                        ctx.arc(inter.point.x, inter.point.y, 4, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                }
            }
        }
        
        // Draw current road being created
        if (this.currentMode === MODES.ROAD) {
            const roadMode = this.modes[MODES.ROAD];
            const points = roadMode.getCurrentPoints();
            if (points.length === 1 && this.mousePos) {
                // Show preview for the road being drawn
                const constrainedPoint = roadMode.getConstrainedPreviewPoint(
                    this.mousePos.x, 
                    this.mousePos.y
                );
                // Draw from the first (and only) point to the constrained preview point
                this.renderer.drawGhostRoad(points[0], constrainedPoint);
                
                // Also draw the placed point
                const ctx = this.renderer.ctx;
                ctx.fillStyle = '#4CAF50';
                ctx.beginPath();
                ctx.arc(points[0].x, points[0].y, 6, 0, 2 * Math.PI);
                ctx.fill();
                
                // Check for endpoint snapping first
                const endpointSnap = roadMode.findNearestEndpoint(constrainedPoint.x, constrainedPoint.y);
                if (endpointSnap) {
                    // Draw endpoint highlight in cyan/blue
                    ctx.strokeStyle = '#00CED1';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(endpointSnap.x, endpointSnap.y, 14, 0, 2 * Math.PI);
                    ctx.stroke();
                    
                    ctx.fillStyle = '#00CED1';
                    ctx.beginPath();
                    ctx.arc(endpointSnap.x, endpointSnap.y, 5, 0, 2 * Math.PI);
                    ctx.fill();
                } else {
                    // If not snapping to endpoint, check for intersection
                    const intersectionPoint = roadMode.findNearestIntersection(points[0], constrainedPoint);
                    if (intersectionPoint) {
                        // Draw intersection highlight in gold
                        ctx.strokeStyle = '#FFD700';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.arc(intersectionPoint.x, intersectionPoint.y, 12, 0, 2 * Math.PI);
                        ctx.stroke();
                        
                        ctx.fillStyle = '#FFD700';
                        ctx.beginPath();
                        ctx.arc(intersectionPoint.x, intersectionPoint.y, 4, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                }
            }
        }
        
        // Draw plots
        this.plots.forEach(plot => {
            this.renderer.drawPlot(plot);
        });
        
        // Draw plot preview
        if (this.currentMode === MODES.PLOT) {
            const plotMode = this.modes[MODES.PLOT];
            const points = [...plotMode.getCurrentPoints()]; // Clone the array
            
            // Add preview point if we have 3 points and mouse position
            if (points.length === 3 && this.mousePos && !plotMode.isDraggingActive()) {
                const previewPoint = plotMode.getPreviewPoint(this.mousePos.x, this.mousePos.y);
                if (previewPoint) {
                    points.push(previewPoint);
                }
            }
            
            if (points.length > 0) {
                this.renderer.drawPlotPreview(points, plotMode.isDraggingActive());
                
                if (points.length === 4) {
                    const tempPlot = new Plot(points);
                    this.renderer.drawPlot(tempPlot, plotMode.isDraggingActive());
                }
            }
        }
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    window.roadSystem = new RoadSystem();
    
    // Expose global functions for buttons
    window.setMode = (mode) => window.roadSystem.setMode(mode);
    window.clearAll = () => window.roadSystem.clearAll();
});