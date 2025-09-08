// Straight road drawing mode

import { Road } from '../core/road.js';
import { SNAP_DISTANCE } from '../utils/constants.js';
import { distance } from '../utils/math.js';
import { findIntersectionOnPath, handleRoadIntersections } from '../utils/intersections.js';

export class RoadMode {
    constructor(roadManager, renderer) {
        this.roadManager = roadManager;
        this.renderer = renderer;
        this.currentPoints = [];
        this.isShiftPressed = false;
    }

    activate() {
        this.currentPoints = [];
    }

    deactivate() {
        this.currentPoints = [];
    }

    handleClick(x, y) {
        let point = { x, y };
        
        // Apply shift constraint first
        if (this.isShiftPressed && this.currentPoints.length > 0) {
            const lastPoint = this.currentPoints[this.currentPoints.length - 1];
            const dx = Math.abs(x - lastPoint.x);
            const dy = Math.abs(y - lastPoint.y);
            
            if (dx > dy) {
                point = { x: x, y: lastPoint.y };
            } else {
                point = { x: lastPoint.x, y: y };
            }
        }
        
        // Check for endpoint snapping (takes priority over intersection)
        const endpointSnap = this.snapToEndpoint(point.x, point.y);
        if (endpointSnap.snapped) {
            point = endpointSnap.point;
        }
        // Otherwise check if we should snap to an intersection
        else if (this.currentPoints.length === 1) {
            const intersectionPoint = findIntersectionOnPath(this.currentPoints[0], point, this.roadManager.getRoads());
            if (intersectionPoint) {
                point = intersectionPoint;
            }
        }
        
        this.currentPoints.push(point);
        
        // Auto-complete after 2 points
        if (this.currentPoints.length === 2) {
            // Check for intersections with existing roads and split them if needed
            const intersections = handleRoadIntersections(this.currentPoints[0], this.currentPoints[1], this.roadManager.getRoads());
            
            // Update our points to snap to any intersections
            for (const inter of intersections) {
                const distToStart = distance(this.currentPoints[0], inter.point);
                const distToEnd = distance(this.currentPoints[1], inter.point);
                
                if (distToStart < SNAP_DISTANCE) {
                    this.currentPoints[0] = inter.point;
                } else if (distToEnd < SNAP_DISTANCE) {
                    this.currentPoints[1] = inter.point;
                }
            }
            
            const road = new Road([...this.currentPoints]);
            road.initializeControlNodes();
            road.updateCurve();
            this.roadManager.addRoad(road);
            
            // Start new segment from end point
            this.currentPoints = [point];
        }
        
        return true;
    }

    snapToEndpoint(x, y) {
        let snappedPoint = { x, y };
        let minDist = SNAP_DISTANCE;
        let snapped = false;
        
        this.roadManager.getRoads().forEach(road => {
            road.getEndpoints().forEach(endpoint => {
                const dist = distance({ x, y }, endpoint);
                if (dist < minDist) {
                    minDist = dist;
                    snappedPoint = { ...endpoint };
                    snapped = true;
                }
            });
        });
        
        return { point: snappedPoint, snapped };
    }
    
    // Find nearest endpoint for preview
    findNearestEndpoint(x, y) {
        let nearestEndpoint = null;
        let minDist = SNAP_DISTANCE;
        
        this.roadManager.getRoads().forEach(road => {
            road.getEndpoints().forEach(endpoint => {
                const dist = distance({ x, y }, endpoint);
                if (dist < minDist) {
                    minDist = dist;
                    nearestEndpoint = endpoint;
                }
            });
        });
        
        return nearestEndpoint;
    }

    handleMouseMove(x, y) {
        // Update preview
        return { x, y };
    }

    setShiftPressed(pressed) {
        this.isShiftPressed = pressed;
    }

    render() {
        if (this.currentPoints.length > 0) {
            // Render is handled by the main render loop
            return {
                type: 'road_preview',
                points: this.currentPoints
            };
        }
        return null;
    }

    getCurrentPoints() {
        return this.currentPoints;
    }
    
    getConstrainedPreviewPoint(x, y) {
        let point = { x, y };
        
        if (this.isShiftPressed && this.currentPoints.length > 0) {
            const lastPoint = this.currentPoints[this.currentPoints.length - 1];
            const dx = Math.abs(x - lastPoint.x);
            const dy = Math.abs(y - lastPoint.y);
            
            if (dx > dy) {
                point = { x: x, y: lastPoint.y };
            } else {
                point = { x: lastPoint.x, y: y };
            }
        }
        
        // Check for endpoint snapping first (priority)
        const nearestEndpoint = this.findNearestEndpoint(point.x, point.y);
        if (nearestEndpoint) {
            return nearestEndpoint;
        }
        
        // Otherwise check for intersection on the path
        if (this.currentPoints.length === 1) {
            const intersectionPoint = findIntersectionOnPath(this.currentPoints[0], point, this.roadManager.getRoads());
            if (intersectionPoint) {
                return intersectionPoint;
            }
        }
        
        return point;
    }
    
    // Helper method for visual feedback
    findNearestIntersection(startPoint, endPoint) {
        return findIntersectionOnPath(startPoint, endPoint, this.roadManager.getRoads());
    }
}