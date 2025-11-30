/**
 * TypeScript declarations for SAT.js collision detection library
 */

declare module '../utils/SAT' {
    export class Vector {
        x: number;
        y: number;
        constructor(x?: number, y?: number);
    }

    export class Polygon {
        pos: Vector;
        points: Vector[];
        constructor(pos: Vector, points: Vector[]);
    }

    export class Circle {
        pos: Vector;
        r: number;
        constructor(pos: Vector, radius: number);
    }

    export function testPolygonPolygon(a: Polygon, b: Polygon): boolean;
    export function pointInPolygon(point: Vector, polygon: Polygon): boolean;
}
