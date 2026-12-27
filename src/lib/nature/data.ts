/** The shapes trees.ts reads: a 512 m square of trees, eight numbers each (x, ground height, z, turn, crown radius, height, a number from 0 to 1, kind), sorted into 64 m cells. */
export interface Square { key: number; x: number; z: number; data: Float32Array; cells: number[][]; mesh?: import('three').Mesh; used: number }
export interface Slot { e: number; version: number; squares: Map<number, Square> }
