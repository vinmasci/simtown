// Intersection detection and management

import { findLineIntersection } from '../utils/math.js';

export class IntersectionManager {
    constructor() {
        this.intersections = [];
    }

    findIntersections(roads) {
        this.intersections = [];
        
        for (let i = 0; i < roads.length; i++) {
            for (let j = i + 1; j < roads.length; j++) {
                const road1Points = roads[i].curvePoints.length > 0 ? 
                    roads[i].curvePoints : roads[i].points;
                const road2Points = roads[j].curvePoints.length > 0 ? 
                    roads[j].curvePoints : roads[j].points;
                
                for (let a = 0; a < road1Points.length - 1; a++) {
                    for (let b = 0; b < road2Points.length - 1; b++) {
                        const intersection = findLineIntersection(
                            road1Points[a], road1Points[a + 1],
                            road2Points[b], road2Points[b + 1]
                        );
                        
                        if (intersection) {
                            const exists = this.intersections.some(int => 
                                Math.abs(int.x - intersection.x) < 5 && 
                                Math.abs(int.y - intersection.y) < 5
                            );
                            
                            if (!exists) {
                                this.intersections.push({
                                    x: intersection.x,
                                    y: intersection.y,
                                    roads: [i, j]
                                });
                            }
                        }
                    }
                }
            }
        }
        
        return this.intersections;
    }

    getIntersections() {
        return this.intersections;
    }
}