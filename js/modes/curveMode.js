// Curved road drawing mode (Cities Skylines style)

import { Road } from '../core/road.js';
import { SNAP_DISTANCE } from '../utils/constants.js';
import { distance } from '../utils/math.js';
import { findIntersectionOnPath } from '../utils/intersections.js';
import { handleCurveIntersections, findCurveIntersections } from '../utils/curveIntersections.js';

export class CurveMode {
    constructor(roadManager, renderer) {
        this.roadManager = roadManager;
        this.renderer = renderer;
        this.reset();
    }

    reset() {
        this.clickCount = 0;
        this.startPoint = null;
        this.endPoint = null;
        this.controlPoint = null;
        this.previousDirection = null;
        this.isShiftPressed = false;
    }

    activate() {
        this.reset();
    }

    deactivate() {
        this.reset();
    }

    handleClick(x, y) {
        if (this.clickCount === 0) {
            // First click - start point (with snapping)
            this.startPoint = this.snapToEndpoint(x, y);
            this.clickCount = 1;
            return 'Click 2: Set forward distance (Y)';
            
        } else if (this.clickCount === 1) {
            // Second click - sets forward distance
            // Allow both horizontal and vertical based on which has more movement
            const dx = Math.abs(x - this.startPoint.x);
            const dy = Math.abs(y - this.startPoint.y);
            
            if (dx > dy) {
                // Horizontal movement - lock to X axis
                this.endPoint = { 
                    x: x, 
                    y: this.startPoint.y 
                };
            } else {
                // Vertical movement - lock to Y axis
                this.endPoint = { 
                    x: this.startPoint.x, 
                    y: y 
                };
            }
            
            this.clickCount = 2;
            return 'Click 3: Set curve amount';
            
        } else if (this.clickCount === 2) {
            // Third click - sideways distance
            let finalEndPoint;
            let controlPoint;
            
            // Determine if the forward direction was horizontal or vertical
            const isHorizontalForward = Math.abs(this.endPoint.x - this.startPoint.x) > Math.abs(this.endPoint.y - this.startPoint.y);
            
            if (this.isShiftPressed) {
                // Perfect quarter circle
                if (isHorizontalForward) {
                    // Forward was horizontal, curve goes vertical
                    const radius = Math.abs(this.endPoint.x - this.startPoint.x);
                    const direction = y > this.startPoint.y ? 1 : -1;
                    
                    finalEndPoint = { 
                        x: this.endPoint.x, 
                        y: this.startPoint.y + (radius * direction)
                    };
                    
                    controlPoint = {
                        x: this.endPoint.x,
                        y: this.startPoint.y
                    };
                } else {
                    // Forward was vertical, curve goes horizontal
                    const radius = Math.abs(this.endPoint.y - this.startPoint.y);
                    const direction = x > this.startPoint.x ? 1 : -1;
                    
                    finalEndPoint = { 
                        x: this.startPoint.x + (radius * direction), 
                        y: this.endPoint.y 
                    };
                    
                    controlPoint = {
                        x: this.startPoint.x,
                        y: this.endPoint.y
                    };
                }
            } else {
                // Normal curve
                if (isHorizontalForward) {
                    // Forward was horizontal, so curve sideways (Y-axis)
                    finalEndPoint = { 
                        x: this.endPoint.x, 
                        y: y 
                    };
                    
                    controlPoint = {
                        x: this.endPoint.x,
                        y: this.startPoint.y
                    };
                } else {
                    // Forward was vertical, so curve sideways (X-axis)
                    finalEndPoint = { 
                        x: x, 
                        y: this.endPoint.y 
                    };
                    
                    controlPoint = {
                        x: this.startPoint.x,
                        y: this.endPoint.y
                    };
                }
            }
            
            // Check for endpoint snapping first (priority)
            const nearestEndpoint = this.findNearestEndpoint(finalEndPoint.x, finalEndPoint.y);
            if (nearestEndpoint) {
                finalEndPoint = nearestEndpoint;
                // Adjust control point to maintain curve direction based on forward direction
                if (isHorizontalForward) {
                    controlPoint = { x: this.endPoint.x, y: nearestEndpoint.y };
                } else {
                    controlPoint = { x: nearestEndpoint.x, y: this.endPoint.y };
                }
            } else {
                // Otherwise check for intersection snapping
                const snapIntersection = findIntersectionOnPath(this.startPoint, finalEndPoint, this.roadManager.getRoads());
                if (snapIntersection) {
                    finalEndPoint = snapIntersection;
                    // Adjust control point to maintain curve direction based on forward direction
                    if (isHorizontalForward) {
                        controlPoint = { x: this.endPoint.x, y: snapIntersection.y };
                    } else {
                        controlPoint = { x: snapIntersection.x, y: this.endPoint.y };
                    }
                }
            }
            
            // Check for intersections along the curve path
            const intersections = handleCurveIntersections(
                this.startPoint, 
                finalEndPoint, 
                controlPoint, 
                this.roadManager.getRoads()
            );
            
            // Create the road
            const road = new Road([this.startPoint, finalEndPoint]);
            road.controlNodes = [controlPoint];
            road.updateCurve();
            this.roadManager.addRoad(road);
            
            // Calculate the tangent direction at the end of the curve
            // For a quadratic Bezier at t=1, the tangent is from control point to end point
            const tangentX = finalEndPoint.x - controlPoint.x;
            const tangentY = finalEndPoint.y - controlPoint.y;
            const tangentLength = Math.sqrt(tangentX * tangentX + tangentY * tangentY);
            
            // Chain to next curve - endpoint becomes new start, ready for forward distance
            this.startPoint = finalEndPoint;
            this.endPoint = null;
            this.controlPoint = null;
            
            // Store the tangent direction for the next curve
            if (tangentLength > 0) {
                this.previousDirection = { 
                    x: tangentX / tangentLength, 
                    y: tangentY / tangentLength 
                };
            } else {
                this.previousDirection = null;
            }
            
            this.clickCount = 1;  // Set to 1 so next click is forward distance
            
            return 'Continuing - Click to set forward distance';
        }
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
        
        return snapped ? snappedPoint : { x, y };
    }
    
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
        return { x, y };
    }

    setShiftPressed(pressed) {
        this.isShiftPressed = pressed;
    }

    getPreviewData(mousePos) {
        if (!mousePos) return null;
        
        if (this.clickCount === 1) {
            // Y-axis preview - but allow both up/down AND left/right
            // Check which axis has more movement
            const dx = Math.abs(mousePos.x - this.startPoint.x);
            const dy = Math.abs(mousePos.y - this.startPoint.y);
            
            let previewEnd;
            if (dx > dy) {
                // Horizontal movement is stronger - lock to X axis
                previewEnd = { x: mousePos.x, y: this.startPoint.y };
            } else {
                // Vertical movement is stronger - lock to Y axis
                previewEnd = { x: this.startPoint.x, y: mousePos.y };
            }
            
            return {
                type: 'straight',
                start: this.startPoint,
                end: previewEnd
            };
        } else if (this.clickCount === 2) {
            // Curve preview
            let finalEndPoint, controlPoint;
            
            // Determine if the forward direction was horizontal or vertical
            const isHorizontalForward = Math.abs(this.endPoint.x - this.startPoint.x) > Math.abs(this.endPoint.y - this.startPoint.y);
            
            if (this.isShiftPressed) {
                // Perfect quarter circle
                if (isHorizontalForward) {
                    // Forward was horizontal, curve goes vertical
                    const radius = Math.abs(this.endPoint.x - this.startPoint.x);
                    const direction = mousePos.y > this.startPoint.y ? 1 : -1;
                    finalEndPoint = { 
                        x: this.endPoint.x, 
                        y: this.startPoint.y + (radius * direction)
                    };
                    controlPoint = { x: this.endPoint.x, y: this.startPoint.y };
                } else {
                    // Forward was vertical, curve goes horizontal
                    const radius = Math.abs(this.endPoint.y - this.startPoint.y);
                    const direction = mousePos.x > this.startPoint.x ? 1 : -1;
                    finalEndPoint = { 
                        x: this.startPoint.x + (radius * direction), 
                        y: this.endPoint.y 
                    };
                    controlPoint = { x: this.startPoint.x, y: this.endPoint.y };
                }
            } else {
                // Normal curve
                if (isHorizontalForward) {
                    // Forward was horizontal, so curve sideways (Y-axis)
                    finalEndPoint = { x: this.endPoint.x, y: mousePos.y };
                    controlPoint = { x: this.endPoint.x, y: this.startPoint.y };
                } else {
                    // Forward was vertical, so curve sideways (X-axis)
                    finalEndPoint = { x: mousePos.x, y: this.endPoint.y };
                    controlPoint = { x: this.startPoint.x, y: this.endPoint.y };
                }
            }
            
            // Check for endpoint snapping first (priority)
            const nearestEndpoint = this.findNearestEndpoint(finalEndPoint.x, finalEndPoint.y);
            if (nearestEndpoint) {
                finalEndPoint = nearestEndpoint;
                // Adjust control point to maintain curve shape based on forward direction
                if (isHorizontalForward) {
                    controlPoint = { x: this.endPoint.x, y: nearestEndpoint.y };
                } else {
                    controlPoint = { x: nearestEndpoint.x, y: this.endPoint.y };
                }
            } else {
                // Otherwise check for intersection snapping
                const intersectionPoint = findIntersectionOnPath(this.startPoint, finalEndPoint, this.roadManager.getRoads());
                if (intersectionPoint) {
                    finalEndPoint = intersectionPoint;
                    // Adjust control point to maintain curve shape based on forward direction
                    if (isHorizontalForward) {
                        controlPoint = { x: this.endPoint.x, y: intersectionPoint.y };
                    } else {
                        controlPoint = { x: intersectionPoint.x, y: this.endPoint.y };
                    }
                }
            }
            
            return {
                type: 'curve',
                start: this.startPoint,
                end: finalEndPoint,
                control: controlPoint
            };
        }
        
        return null;
    }
    
    // Helper method for visual feedback
    findNearestIntersection(startPoint, endPoint) {
        return findIntersectionOnPath(startPoint, endPoint, this.roadManager.getRoads());
    }
    
    // Find intersections along the curve for preview
    findCurveIntersectionsPreview(endPoint, controlPoint) {
        if (this.startPoint) {
            return findCurveIntersections(
                this.startPoint,
                endPoint,
                controlPoint,
                this.roadManager.getRoads()
            );
        }
        return [];
    }

    getClickCount() {
        return this.clickCount;
    }

    getPoints() {
        return {
            start: this.startPoint,
            end: this.endPoint
        };
    }
}