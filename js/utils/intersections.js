// Shared intersection detection utilities

import { distance, findLineIntersection } from './math.js';
import { SNAP_DISTANCE } from './constants.js';

export function findIntersectionOnPath(startPoint, endPoint, roads) {
    let closestIntersection = null;
    let minDistAlongPath = Infinity;
    
    for (const road of roads) {
        const points = road.points;
        
        for (let j = 0; j < points.length - 1; j++) {
            const intersection = findLineIntersection(
                startPoint, endPoint,
                points[j], points[j + 1]
            );
            
            if (intersection) {
                // Check if intersection is not at an endpoint of the existing road
                const distToRoadStart = distance(intersection, points[j]);
                const distToRoadEnd = distance(intersection, points[j + 1]);
                
                if (distToRoadStart > 5 && distToRoadEnd > 5) {
                    // Calculate distance along our path (from start point)
                    const distAlongPath = distance(startPoint, intersection);
                    
                    // Find the closest intersection along our path
                    if (distAlongPath < minDistAlongPath) {
                        minDistAlongPath = distAlongPath;
                        closestIntersection = intersection;
                    }
                }
            }
        }
    }
    
    // Only snap if we're close enough to the endpoint or if it's clearly on the path
    if (closestIntersection) {
        const distToEnd = distance(closestIntersection, endPoint);
        const totalDist = distance(startPoint, endPoint);
        const distFromStart = distance(startPoint, closestIntersection);
        
        // Snap if: near the endpoint OR clearly on the path between start and end
        if (distToEnd < SNAP_DISTANCE || (distFromStart < totalDist && distToEnd < totalDist)) {
            return closestIntersection;
        }
    }
    
    return null;
}

export function handleRoadIntersections(startPoint, endPoint, roads) {
    const intersections = [];
    
    // Find all intersections with existing roads
    for (let i = 0; i < roads.length; i++) {
        const road = roads[i];
        const points = road.points;
        
        for (let j = 0; j < points.length - 1; j++) {
            const intersection = findLineIntersection(
                startPoint, endPoint,
                points[j], points[j + 1]
            );
            
            if (intersection) {
                // Check if intersection is not at an endpoint (to avoid duplicate nodes)
                const distToStart = distance(intersection, points[j]);
                const distToEnd = distance(intersection, points[j + 1]);
                
                if (distToStart > 5 && distToEnd > 5) {
                    intersections.push({
                        point: intersection,
                        roadIndex: i,
                        segmentIndex: j,
                        road: road
                    });
                }
            }
        }
    }
    
    // Split roads at intersection points
    for (const inter of intersections) {
        // Add the intersection point as a new node in the existing road
        inter.road.addPoint(inter.point, inter.segmentIndex + 1);
    }
    
    return intersections;
}