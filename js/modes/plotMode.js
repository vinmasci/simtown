// Plot drawing mode

import { Plot } from '../core/plot.js';
import { SNAP_DISTANCE, ROAD_WIDTH } from '../utils/constants.js';
import { distance, projectPointToLine } from '../utils/math.js';

export class PlotMode {
    constructor(roadManager, plotManager, renderer) {
        this.roadManager = roadManager;
        this.plotManager = plotManager;
        this.renderer = renderer;
        this.currentPoints = [];
        this.isDragging = false;
    }

    activate() {
        this.currentPoints = [];
        this.isDragging = false;
    }

    deactivate() {
        this.currentPoints = [];
        this.isDragging = false;
    }

    handleClick(x, y) {
        if (this.currentPoints.length < 3) {
            const snappedPoint = this.snapToRoad({ x, y });
            this.currentPoints.push(snappedPoint);
            
            if (this.currentPoints.length === 3) {
                return 'Now drag to place the 4th point';
            }
            return `Point ${this.currentPoints.length} placed`;
        }
    }

    handleMouseDown(x, y) {
        if (this.currentPoints.length === 3) {
            this.isDragging = true;
            const snappedPoint = this.snapToRoad({ x, y });
            this.currentPoints[3] = snappedPoint;
            return true;
        }
        return false;
    }

    handleMouseMove(x, y) {
        if (this.isDragging && this.currentPoints.length >= 3) {
            const snappedPoint = this.snapToRoad({ x, y });
            this.currentPoints[3] = snappedPoint;
            return true;
        } else if (this.currentPoints.length === 3) {
            // Don't modify the array for preview, just return that we need a redraw
            // The preview will be handled by getPreviewPoint
            return true;
        }
        return false;
    }
    
    getPreviewPoint(x, y) {
        if (this.currentPoints.length === 3 && !this.isDragging) {
            return this.snapToRoad({ x, y });
        }
        return null;
    }

    handleMouseUp(x, y) {
        if (this.isDragging && this.currentPoints.length === 4) {
            const plot = new Plot([...this.currentPoints]);
            this.plotManager.addPlot(plot);
            
            this.currentPoints = [];
            this.isDragging = false;
            return 'Plot created! Click 3 points for next plot';
        }
        this.isDragging = false;
        return null;
    }

    snapToRoad(point) {
        let minDist = SNAP_DISTANCE;
        let snappedPoint = { ...point };
        let bestRoadSegment = null;
        
        const roads = this.roadManager.getRoads();
        
        // First find the closest road center line
        for (let road of roads) {
            const points = road.curvePoints.length > 0 ? road.curvePoints : road.points;
            
            for (let i = 0; i < points.length - 1; i++) {
                const projection = projectPointToLine(point, points[i], points[i + 1]);
                const dist = distance(point, projection);
                
                if (dist < minDist) {
                    minDist = dist;
                    bestRoadSegment = {
                        start: points[i],
                        end: points[i + 1],
                        centerPoint: projection
                    };
                }
            }
        }
        
        // Now snap to the edge of the road
        if (bestRoadSegment) {
            // Calculate the perpendicular direction
            const dx = bestRoadSegment.end.x - bestRoadSegment.start.x;
            const dy = bestRoadSegment.end.y - bestRoadSegment.start.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            
            if (len > 0) {
                // Perpendicular vector (rotated 90 degrees)
                const perpX = -dy / len;
                const perpY = dx / len;
                
                // Determine which side of the road the mouse is on
                const toMouse = {
                    x: point.x - bestRoadSegment.centerPoint.x,
                    y: point.y - bestRoadSegment.centerPoint.y
                };
                
                // Dot product to determine side
                const side = (toMouse.x * perpX + toMouse.y * perpY) > 0 ? 1 : -1;
                
                // Offset to road edge (half of road width)
                const edgeOffset = ROAD_WIDTH / 2;
                
                snappedPoint = {
                    x: bestRoadSegment.centerPoint.x + perpX * edgeOffset * side,
                    y: bestRoadSegment.centerPoint.y + perpY * edgeOffset * side
                };
            } else {
                snappedPoint = bestRoadSegment.centerPoint;
            }
        }
        
        return snappedPoint;
    }

    getCurrentPoints() {
        return this.currentPoints;
    }

    isDraggingActive() {
        return this.isDragging;
    }
}