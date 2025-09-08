// Intersection detection for curved roads

import { distance, findLineIntersection, generateBezierCurve } from './math.js';

export function findCurveIntersections(curveStart, curveEnd, controlPoint, roads) {
    const intersections = [];
    
    // Generate points along the curve
    const curvePoints = generateBezierCurve(curveStart, controlPoint, curveEnd, 20);
    
    // Check each segment of the curve against all road segments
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
                    // Check if intersection is not at an endpoint
                    const distToRoadStart = distance(intersection, roadPoints[j]);
                    const distToRoadEnd = distance(intersection, roadPoints[j + 1]);
                    
                    if (distToRoadStart > 5 && distToRoadEnd > 5) {
                        // Check we don't already have this intersection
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

export function handleCurveIntersections(curveStart, curveEnd, controlPoint, roads) {
    const intersections = findCurveIntersections(curveStart, curveEnd, controlPoint, roads);
    
    // Split roads at intersection points
    for (const inter of intersections) {
        // Add the intersection point as a new node in the existing road
        inter.road.addPoint(inter.point, inter.segmentIndex + 1);
    }
    
    return intersections;
}