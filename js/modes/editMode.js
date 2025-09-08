// Edit mode for adjusting roads

import { distance, projectPointToLine } from '../utils/math.js';

export class EditMode {
    constructor(roadManager, renderer) {
        this.roadManager = roadManager;
        this.renderer = renderer;
        this.selectedRoad = null;
        this.selectedPointIndex = -1;
        this.selectedControlIndex = -1;
        this.isDragging = false;
    }

    activate() {
        this.selectedRoad = null;
        this.selectedPointIndex = -1;
        this.selectedControlIndex = -1;
        this.isDragging = false;
    }

    deactivate() {
        this.selectedRoad = null;
        this.isDragging = false;
    }

    handleMouseDown(x, y) {
        const roads = this.roadManager.getRoads();
        
        // Check control nodes first
        for (let road of roads) {
            if (road.controlNodes) {
                for (let i = 0; i < road.controlNodes.length; i++) {
                    const node = road.controlNodes[i];
                    if (distance({ x, y }, node) < 10) {
                        this.selectedRoad = road;
                        this.selectedControlIndex = i;
                        this.isDragging = true;
                        return 'control';
                    }
                }
            }
        }
        
        // Check regular points
        for (let road of roads) {
            for (let i = 0; i < road.points.length; i++) {
                const point = road.points[i];
                if (distance({ x, y }, point) < 15) {
                    this.selectedRoad = road;
                    this.selectedPointIndex = i;
                    this.isDragging = true;
                    return 'point';
                }
            }
        }
        
        return null;
    }

    handleMouseMove(x, y) {
        if (!this.isDragging || !this.selectedRoad) return;
        
        if (this.selectedControlIndex >= 0) {
            // Moving control node
            this.selectedRoad.controlNodes[this.selectedControlIndex] = { x, y };
            this.selectedRoad.updateCurve();
        } else if (this.selectedPointIndex >= 0) {
            // Moving regular point
            this.selectedRoad.points[this.selectedPointIndex] = { x, y };
            
            // Update adjacent control nodes
            if (this.selectedRoad.controlNodes) {
                // Update control node before this point
                if (this.selectedPointIndex > 0 && this.selectedPointIndex - 1 < this.selectedRoad.controlNodes.length) {
                    const p1 = this.selectedRoad.points[this.selectedPointIndex - 1];
                    const p2 = this.selectedRoad.points[this.selectedPointIndex];
                    this.selectedRoad.controlNodes[this.selectedPointIndex - 1] = {
                        x: (p1.x + p2.x) / 2,
                        y: (p1.y + p2.y) / 2
                    };
                }
                // Update control node after this point
                if (this.selectedPointIndex < this.selectedRoad.points.length - 1) {
                    const p1 = this.selectedRoad.points[this.selectedPointIndex];
                    const p2 = this.selectedRoad.points[this.selectedPointIndex + 1];
                    this.selectedRoad.controlNodes[this.selectedPointIndex] = {
                        x: (p1.x + p2.x) / 2,
                        y: (p1.y + p2.y) / 2
                    };
                }
            }
            
            this.selectedRoad.updateCurve();
        }
    }

    handleMouseUp() {
        this.isDragging = false;
        this.selectedControlIndex = -1;
        this.selectedPointIndex = -1;
    }

    handleRightClick(x, y) {
        const roads = this.roadManager.getRoads();
        let closestRoad = null;
        let closestSegmentIndex = -1;
        let closestDistance = Infinity;
        let closestPoint = null;
        
        for (let road of roads) {
            const points = road.curvePoints.length > 0 ? road.curvePoints : road.points;
            
            for (let i = 0; i < points.length - 1; i++) {
                const projection = projectPointToLine({ x, y }, points[i], points[i + 1]);
                const dist = distance({ x, y }, projection);
                
                if (dist < closestDistance && dist < 30) {
                    closestDistance = dist;
                    closestRoad = road;
                    closestPoint = projection;
                    
                    // Find segment in original points
                    for (let j = 0; j < road.points.length - 1; j++) {
                        const rp1 = road.points[j];
                        const rp2 = road.points[j + 1];
                        
                        const totalDist = distance(rp1, rp2);
                        const dist1 = distance(closestPoint, rp1);
                        const dist2 = distance(closestPoint, rp2);
                        
                        if (Math.abs(dist1 + dist2 - totalDist) < 1) {
                            closestSegmentIndex = j;
                            break;
                        }
                    }
                }
            }
        }
        
        if (closestRoad && closestSegmentIndex >= 0) {
            closestRoad.addPoint(closestPoint, closestSegmentIndex + 1);
            return true;
        }
        
        return false;
    }

    getSelectedRoad() {
        return this.selectedRoad;
    }
}