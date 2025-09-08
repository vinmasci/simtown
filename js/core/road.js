// Road data structure and operations

import { generateBezierCurve } from '../utils/math.js';

export class Road {
    constructor(points = []) {
        this.points = points;
        this.controlNodes = [];
        this.curvePoints = [];
    }

    initializeControlNodes() {
        this.controlNodes = [];
        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];
            this.controlNodes.push({
                x: (p1.x + p2.x) / 2,
                y: (p1.y + p2.y) / 2
            });
        }
    }

    updateCurve() {
        if (this.points.length < 2) {
            this.curvePoints = this.points;
            return;
        }

        if (this.controlNodes && this.controlNodes.length > 0) {
            let hasMovedNodes = false;
            for (let i = 0; i < this.controlNodes.length; i++) {
                const p1 = this.points[i];
                const p2 = this.points[i + 1];
                const midX = (p1.x + p2.x) / 2;
                const midY = (p1.y + p2.y) / 2;
                const node = this.controlNodes[i];
                if (Math.abs(node.x - midX) > 1 || Math.abs(node.y - midY) > 1) {
                    hasMovedNodes = true;
                    break;
                }
            }

            if (!hasMovedNodes) {
                this.curvePoints = this.points;
                return;
            }

            this.curvePoints = [];
            for (let i = 0; i < this.points.length - 1; i++) {
                const curve = generateBezierCurve(
                    this.points[i],
                    this.controlNodes[i],
                    this.points[i + 1],
                    20
                );
                if (i === 0) {
                    this.curvePoints.push(...curve);
                } else {
                    this.curvePoints.push(...curve.slice(1));
                }
            }
        } else {
            this.curvePoints = this.points;
        }
    }

    getLength(scale = 1) {
        const points = this.curvePoints.length > 0 ? this.curvePoints : this.points;
        let length = 0;
        for (let i = 0; i < points.length - 1; i++) {
            const dx = points[i + 1].x - points[i].x;
            const dy = points[i + 1].y - points[i].y;
            length += Math.sqrt(dx * dx + dy * dy);
        }
        return length / scale;
    }

    getEndpoints() {
        return [
            this.points[0],
            this.points[this.points.length - 1]
        ];
    }

    addPoint(point, index = -1) {
        if (index === -1) {
            this.points.push(point);
        } else {
            this.points.splice(index, 0, point);
        }
        this.initializeControlNodes();
        this.updateCurve();
    }
}