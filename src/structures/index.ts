/**
 * Mathematical and geometric structures for 3D operations.
 *
 * All structures are optimized with:
 * - Typed array storage (Float32Array, Uint8ClampedArray, Int16Array)
 * - In-place operations to reduce allocations
 * - Batch operations for processing multiple instances
 * - Backward compatibility with all existing APIs
 */

// Core 3D math structures
export { Vector } from "./vector";
export { Quaternion } from "./quaternion";
export { Matrix4 } from "./matrix4";

// Bounding volume structures
export { BoundingBox } from "./bounding-box";
export { BoundingSphere } from "./bounding-sphere";

// Color and compression structures
export { Color } from "./color";
export { QuantizedQuaternion } from "./quantized-quaternion";
