// Canvas rendering engine

import { ROAD_WIDTH, COLORS, SCALE } from '../utils/constants.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawGrid(spacing = 50) {
        this.ctx.strokeStyle = COLORS.GRID;
        this.ctx.lineWidth = 0.5;
        
        for (let x = 0; x < this.canvas.width; x += spacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.canvas.height; y += spacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawRoad(road, intersections = []) {
        const points = road.curvePoints.length > 0 ? road.curvePoints : road.points;
        
        if (points.length < 2) return;
        
        // Draw road surface
        this.ctx.strokeStyle = COLORS.ROAD;
        this.ctx.lineWidth = ROAD_WIDTH;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.beginPath();
        points.forEach((point, i) => {
            if (i === 0) this.ctx.moveTo(point.x, point.y);
            else this.ctx.lineTo(point.x, point.y);
        });
        this.ctx.stroke();
        
        // Draw center line (we'll mask intersections separately)
        this.ctx.strokeStyle = COLORS.CENTER_LINE;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);
        this.ctx.beginPath();
        points.forEach((point, i) => {
            if (i === 0) this.ctx.moveTo(point.x, point.y);
            else this.ctx.lineTo(point.x, point.y);
        });
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }
    
    drawIntersections(intersections) {
        // Draw intersection squares
        for (const inter of intersections) {
            const size = ROAD_WIDTH;
            
            // Clear the center area of the intersection (draw over center lines)
            this.ctx.fillStyle = COLORS.ROAD;
            this.ctx.fillRect(
                inter.x - size / 2,
                inter.y - size / 2,
                size,
                size
            );
            
            // Draw subtle corner markings
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.lineWidth = 1;
            
            // Draw a subtle square outline
            this.ctx.strokeRect(
                inter.x - size / 2,
                inter.y - size / 2,
                size,
                size
            );
        }
    }

    drawRoadEndpoints(roads) {
        this.ctx.fillStyle = COLORS.CENTER_LINE;
        roads.forEach(road => {
            road.getEndpoints().forEach(point => {
                this.ctx.beginPath();
                this.ctx.arc(point.x, point.y, 10, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.strokeStyle = COLORS.CONTROL_NODE;
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            });
        });
    }

    drawEditHandles(road, selected = false) {
        // Draw endpoint nodes
        this.ctx.fillStyle = selected ? COLORS.SELECTED : COLORS.ENDPOINT;
        road.points.forEach(point => {
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 8, 0, 2 * Math.PI);
            this.ctx.fill();
        });
        
        // Draw control nodes
        if (road.controlNodes) {
            road.controlNodes.forEach((node, i) => {
                // Draw guide lines
                this.ctx.strokeStyle = 'rgba(255, 165, 0, 0.3)';
                this.ctx.lineWidth = 1;
                this.ctx.setLineDash([3, 3]);
                this.ctx.beginPath();
                this.ctx.moveTo(road.points[i].x, road.points[i].y);
                this.ctx.lineTo(node.x, node.y);
                this.ctx.lineTo(road.points[i + 1].x, road.points[i + 1].y);
                this.ctx.stroke();
                this.ctx.setLineDash([]);
                
                // Draw control node
                this.ctx.fillStyle = COLORS.CONTROL_NODE;
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, 6, 0, 2 * Math.PI);
                this.ctx.fill();
            });
        }
    }

    drawPlot(plot, isDragging = false) {
        plot.subdivisions.forEach(subplot => {
            // Draw borders
            this.ctx.strokeStyle = COLORS.PLOT;
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            subplot.forEach((point, i) => {
                if (i === 0) this.ctx.moveTo(point.x, point.y);
                else this.ctx.lineTo(point.x, point.y);
            });
            this.ctx.closePath();
            this.ctx.stroke();
            
            // Fill
            this.ctx.fillStyle = COLORS.PLOT_FILL;
            this.ctx.fill();
            
            // Calculate and display area
            let area = 0;
            const n = subplot.length;
            for (let i = 0; i < n; i++) {
                const j = (i + 1) % n;
                area += subplot[i].x * subplot[j].y;
                area -= subplot[j].x * subplot[i].y;
            }
            area = Math.abs(area / 2) / (SCALE * SCALE);
            
            // Find center
            let centerX = 0, centerY = 0;
            subplot.forEach(point => {
                centerX += point.x;
                centerY += point.y;
            });
            centerX /= subplot.length;
            centerY /= subplot.length;
            
            // Draw area text
            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 11px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`${Math.round(area)}m²`, centerX, centerY);
        });
    }

    drawPlotPreview(points, isDragging = false) {
        // Draw points
        this.ctx.fillStyle = '#FF5722';
        points.forEach((point, i) => {
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 5, 0, 2 * Math.PI);
            this.ctx.fill();
            
            // Add labels
            this.ctx.fillStyle = '#000';
            this.ctx.font = '12px Arial';
            this.ctx.fillText(i + 1, point.x + 10, point.y - 10);
            this.ctx.fillStyle = '#FF5722';
        });
        
        // Draw lines between points
        if (points.length > 1) {
            this.ctx.strokeStyle = '#FF5722';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            points.forEach((point, i) => {
                if (i === 0) this.ctx.moveTo(point.x, point.y);
                else this.ctx.lineTo(point.x, point.y);
            });
            if (points.length === 4) {
                this.ctx.closePath();
            }
            this.ctx.stroke();
        }
    }

    drawGhostRoad(start, end, control = null, isCurveForward = false) {
        // Use different style for curve mode's forward distance preview
        if (isCurveForward) {
            this.ctx.strokeStyle = 'rgba(138, 43, 226, 0.4)'; // Purple tint for curve mode
            this.ctx.setLineDash([15, 5]); // Dashed line to show it's curve mode
        } else {
            this.ctx.strokeStyle = 'rgba(85, 85, 85, 0.4)'; // Gray for normal
        }
        this.ctx.lineWidth = ROAD_WIDTH;
        this.ctx.lineCap = 'round';
        
        if (control) {
            // Draw bezier curve
            this.ctx.beginPath();
            const steps = 30;
            for (let t = 0; t <= steps; t++) {
                const ratio = t / steps;
                const mt = 1 - ratio;
                const x = mt * mt * start.x + 
                         2 * mt * ratio * control.x + 
                         ratio * ratio * end.x;
                const y = mt * mt * start.y + 
                         2 * mt * ratio * control.y + 
                         ratio * ratio * end.y;
                
                if (t === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
            }
            this.ctx.stroke();
            
            // Draw control point
            this.ctx.fillStyle = 'rgba(255, 165, 0, 0.6)';
            this.ctx.beginPath();
            this.ctx.arc(control.x, control.y, 6, 0, 2 * Math.PI);
            this.ctx.fill();
        } else {
            // Draw straight line
            this.ctx.beginPath();
            this.ctx.moveTo(start.x, start.y);
            this.ctx.lineTo(end.x, end.y);
            this.ctx.stroke();
        }
        
        // Reset line dash if it was set
        if (isCurveForward) {
            this.ctx.setLineDash([]);
        }
    }
}