/**
 * Unified intersection management system
 */

import { distance, findLineIntersection, generateBezierCurve } from '../utils/math.js';
import { SNAP_DISTANCE } from '../utils/constants.js';

/**
 * Find intersection point along a straight path
 */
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
                const distToRoadStart = distance(intersection, points[j]);
                const distToRoadEnd = distance(intersection, points[j + 1]);
                
                if (distToRoadStart > 5 && distToRoadEnd > 5) {
                    const distAlongPath = distance(startPoint, intersection);
                    
                    if (distAlongPath < minDistAlongPath) {
                        minDistAlongPath = distAlongPath;
                        closestIntersection = intersection;
                    }
                }
            }
        }
    }
    
    if (closestIntersection) {
        const distToEnd = distance(closestIntersection, endPoint);
        const totalDist = distance(startPoint, endPoint);
        const distFromStart = distance(startPoint, closestIntersection);
        
        if (distToEnd < SNAP_DISTANCE || (distFromStart < totalDist && distToEnd < totalDist)) {
            return closestIntersection;
        }
    }
    
    return null;
}

/**
 * Find intersections along a curved path
 */
export function findCurveIntersections(curveStart, curveEnd, controlPoint, roads) {
    const intersections = [];
    const curvePoints = generateBezierCurve(curveStart, controlPoint, curveEnd, 20);
    
    for (let i = 0; i < curvePoints.length - 1; i++) {
        const curveSegStart = curvePoints[i];
        const curveSegEnd = curvePoints[i + 1];
        
        for (const road of roads) {
            const roadPoints = road.points;
            
            for (let j = 0; j < roadPoints.length - 1; j++) {
                const intersection = findLineIntersection(
                    curveSegStart, curveSegEnd,
                    roadPoints[j], roadPoints[j + 1]
                );
                
                if (intersection) {
                    const distToRoadStart = distance(intersection, roadPoints[j]);
                    const distToRoadEnd = distance(intersection, roadPoints[j + 1]);
                    
                    if (distToRoadStart > 5 && distToRoadEnd > 5) {
                        const exists = intersections.some(int => 
                            distance(int.point, intersection) < 5
                        );
                        
                        if (!exists) {
                            intersections.push({
                                point: intersection,
                                road: road,
                                segmentIndex: j
                            });
                        }
                    }
                }
            }
        }
    }
    
    return intersections;
}

/**
 * Handle road intersections by splitting roads at intersection points
 */
export function handleRoadIntersections(startPoint, endPoint, roads) {
    const intersections = [];
    
    for (let i = 0; i < roads.length; i++) {
        const road = roads[i];
        const points = road.points;
        
        for (let j = 0; j < points.length - 1; j++) {
            const intersection = findLineIntersection(
                startPoint, endPoint,
                points[j], points[j + 1]
            );
            
            if (intersection) {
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
        inter.road.addPoint(inter.point, inter.segmentIndex + 1);
    }
    
    return intersections;
}

/**
 * Handle curve intersections by splitting roads at intersection points
 */
export function handleCurveIntersections(curveStart, curveEnd, controlPoint, roads) {
    const intersections = findCurveIntersections(curveStart, curveEnd, controlPoint, roads);
    
    for (const inter of intersections) {
        inter.road.addPoint(inter.point, inter.segmentIndex + 1);
    }
    
    return intersections;
}

/**
 * Find all junction points where 3+ road segments meet
 */
export function findAllJunctionPoints(roads) {
    const junctions = [];
    const processedNodes = new Set();
    
    roads.forEach(road => {
        road.points.forEach(point => {
            const key = `${Math.round(point.x)},${Math.round(point.y)}`;
            
            if (!processedNodes.has(key)) {
                let connectionCount = 0;
                
                roads.forEach(r => {
                    const endpoints = r.getEndpoints();
                    if ((Math.abs(endpoints[0].x - point.x) < 5 && Math.abs(endpoints[0].y - point.y) < 5) ||
                        (Math.abs(endpoints[1].x - point.x) < 5 && Math.abs(endpoints[1].y - point.y) < 5)) {
                        connectionCount++;
                    }
                    
                    for (let i = 1; i < r.points.length - 1; i++) {
                        if (Math.abs(r.points[i].x - point.x) < 5 && Math.abs(r.points[i].y - point.y) < 5) {
                            connectionCount += 2;
                            break;
                        }
                    }
                });
                
                if (connectionCount >= 3) {
                    junctions.push({ x: point.x, y: point.y });
                    processedNodes.add(key);
                }
            }
        });
    });
    
    return junctions;
}