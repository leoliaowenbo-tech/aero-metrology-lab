/**
 * three-mesh-bvh setup & spatial contact helpers.
 *
 * Attaches BVH-accelerated raycasting to Three.js meshes and exposes
 * closest-point / surface-normal queries used by 3D metrology probes.
 */

import * as THREE from 'three';
import {
  MeshBVH,
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
} from 'three-mesh-bvh';

let isPatched = false;

export function ensureBvhPatched(): void {
  if (isPatched) return;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
  THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
  THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
  isPatched = true;
}

/** Build BVH acceleration structures on all Mesh geometries under `root`. */
export function buildBvhForHierarchy(root: THREE.Object3D): number {
  ensureBvhPatched();
  let builtCount = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geom = mesh.geometry;
    if (!geom.boundsTree) {
      geom.boundsTree = new MeshBVH(geom);
      builtCount += 1;
    }
  });
  return builtCount;
}

export interface ClosestSurfaceHit {
  readonly worldPoint: THREE.Vector3;
  readonly worldNormal: THREE.Vector3;
  readonly distanceMm: number;
  readonly meshName: string;
}

const _invMatrix = new THREE.Matrix4();
const _localPt = new THREE.Vector3();
const _normalMatrix = new THREE.Matrix3();

/**
 * Find exact closest point & normal on a BVH-indexed mesh hierarchy to `worldOrigin`.
 */
export function findClosestPointOnHierarchy(
  root: THREE.Object3D,
  worldOrigin: THREE.Vector3,
  maxDistanceMm = Infinity,
): ClosestSurfaceHit | null {
  ensureBvhPatched();
  root.updateWorldMatrix(true, true);

  let best: ClosestSurfaceHit | null = null;
  let bestDist = maxDistanceMm;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundsTree) {
      mesh.geometry.boundsTree = new MeshBVH(mesh.geometry);
    }

    _invMatrix.copy(mesh.matrixWorld).invert();
    _localPt.copy(worldOrigin).applyMatrix4(_invMatrix);

    const bvh = mesh.geometry.boundsTree as unknown as MeshBVH;
    const hit = bvh.closestPointToPoint(_localPt, undefined, 0, bestDist);
    if (!hit) return;

    const worldPoint = hit.point.clone().applyMatrix4(mesh.matrixWorld);
    const dist = worldPoint.distanceTo(worldOrigin);
    if (dist < bestDist) {
      bestDist = dist;
      const worldNormal = new THREE.Vector3(0, 1, 0);
      if (hit.faceIndex !== undefined && mesh.geometry.attributes.normal) {
        const idxAttr = mesh.geometry.index;
        const normAttr = mesh.geometry.attributes.normal;
        const a = idxAttr ? idxAttr.getX(hit.faceIndex * 3) : hit.faceIndex * 3;
        worldNormal.fromBufferAttribute(normAttr, a);
        _normalMatrix.getNormalMatrix(mesh.matrixWorld);
        worldNormal.applyMatrix3(_normalMatrix).normalize();
      }
      best = {
        worldPoint,
        worldNormal,
        distanceMm: dist,
        meshName: mesh.name || 'part',
      };
    }
  });

  return best;
}
