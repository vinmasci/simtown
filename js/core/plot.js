// Plot subdivision logic

import { calculatePolygonArea } from '../utils/math.js';
import { MIN_FRONTAGE } from '../utils/constants.js';

export class Plot {
    constructor(points) {
        this.points = points;
        this.subdivisions = [];
        if (points.length === 4) {
            this.subdivide();
        }
    }

    subdivide() {
        const roadStart = this.points[0];
        const roadEnd = this.points[1];
        const backEnd = this.points[2];
        const backStart = this.points[3];
        
        const roadLength = Math.sqrt(
            (roadEnd.x - roadStart.x) ** 2 + 
            (roadEnd.y - roadStart.y) ** 2
        );
        const numPlots = Math.max(1, Math.round(roadLength / MIN_FRONTAGE));
        
        this.subdivisions = [];
        
        for (let i = 0; i < numPlots; i++) {
            const t1 = i / numPlots;
            const t2 = (i + 1) / numPlots;
            
            const frontLeft = {
                x: roadStart.x + t1 * (roadEnd.x - roadStart.x),
                y: roadStart.y + t1 * (roadEnd.y - roadStart.y)
            };
            const frontRight = {
                x: roadStart.x + t2 * (roadEnd.x - roadStart.x),
                y: roadStart.y + t2 * (roadEnd.y - roadStart.y)
            };
            const backRight = {
                x: backStart.x + t2 * (backEnd.x - backStart.x),
                y: backStart.y + t2 * (backEnd.y - backStart.y)
            };
            const backLeft = {
                x: backStart.x + t1 * (backEnd.x - backStart.x),
                y: backStart.y + t1 * (backEnd.y - backStart.y)
            };
            
            this.subdivisions.push([frontLeft, frontRight, backRight, backLeft]);
        }
        
        return this.subdivisions;
    }

    getArea(scale = 1) {
        const area = calculatePolygonArea(this.points);
        return area / (scale * scale);
    }

    getSubplotAreas(scale = 1) {
        return this.subdivisions.map(subplot => {
            const area = calculatePolygonArea(subplot);
            return area / (scale * scale);
        });
    }
}