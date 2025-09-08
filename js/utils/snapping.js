/**
 * Snapping utilities for roads and intersections
 */

import { distance } from './math.js';
import { SNAP_DISTANCE } from './constants.js';

/**
 * Find the nearest road endpoint to a given point
 * @param {Object} point - Point with x,y coordinates
 * @param {Array} roads - Array of road objects
 * @returns {Object|null} Nearest endpoint or null if none within snap distance
 */
export function findNearestEndpoint(point, roads) {
    let nearestEndpoint = null;
    let minDist = SNAP_DISTANCE;
    
    roads.forEach(road => {
        road.getEndpoints().forEach(endpoint => {
            const dist = distance(point, endpoint);
            if (dist < minDist) {
                minDist = dist;
                nearestEndpoint = endpoint;
            }
        });
    });
    
    return nearestEndpoint;
}

/**
 * Snap a point to the nearest road endpoint
 * @param {Object} point - Point with x,y coordinates  
 * @param {Array} roads - Array of road objects
 * @returns {Object} Object with point and snapped boolean
 */
export function snapToEndpoint(point, roads) {
    const nearestEndpoint = findNearestEndpoint(point, roads);
    
    if (nearestEndpoint) {
        return { 
            point: { ...nearestEndpoint }, 
            snapped: true 
        };
    }
    
    return { 
        point: { ...point }, 
        snapped: false 
    };
}

/**
 * Apply shift constraint to a point relative to a reference point
 * @param {Object} point - Current point
 * @param {Object} referencePoint - Reference point to constrain from
 * @returns {Object} Constrained point
 */
export function applyShiftConstraint(point, referencePoint) {
    const dx = Math.abs(point.x - referencePoint.x);
    const dy = Math.abs(point.y - referencePoint.y);
    
    if (dx > dy) {
        // Horizontal constraint
        return { x: point.x, y: referencePoint.y };
    } else {
        // Vertical constraint
        return { x: referencePoint.x, y: point.y };
    }
}