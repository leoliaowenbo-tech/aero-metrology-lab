/**
 * Procedural defect-injected 3D workpiece builder.
 *
 * Uses `sampleCylindricalSurface` from `workpieceProfile.ts` (Single Source of Truth)
 * to generate deformed cylindrical / hollow-ring BufferGeometries with optional
 * visual exaggeration gain and vertex color deviation heatmaps, then computes BVH.
 */

import * as THREE from 'three';
import {
  sampleCylindricalSurface,
  type CylindricalFeatureSpec,
} from '@/core/metrology';
import { ensureBvhPatched } from './bvhSetup';

export interface DefectGeometryOptions {
  /** Angular segments around circumference. */
  readonly radialSegs?: number;
  /** Axial segments along length. */
  readonly axialSegs?: number;
  /** Visual magnification for micrometer-scale form errors (default 35x). */
  readonly visualGain?: number;
  /** Outer radius in mm when surfaceType === 'internal' (forms hollow bearing ring). */
  readonly hollowOuterRadiusMm?: number;
  /** Whether to paint subtle vertex color deviation heatmap. */
  readonly colorHeatmap?: boolean;
}

function deviationToRgb(deviationMm: number, defectDepthMm: number): [number, number, number] {
  if (defectDepthMm > 0.03) {
    // Severe spall pit -> crimson highlight blended with metallic tone
    return [0.92, 0.26, 0.24];
  }
  if (defectDepthMm > 0.004) {
    // Wear zone -> warm amber steel
    return [0.91, 0.62, 0.22];
  }
  const absDev = Math.abs(deviationMm);
  if (absDev < 0.005) {
    return [0.76, 0.80, 0.85];
  }
  if (deviationMm > 0) {
    return [0.58, 0.78, 0.92];
  }
  return [0.85, 0.72, 0.62];
}

/**
 * Build a solid shaft or hollow bearing-ring BufferGeometry whose active surface
 * vertices are displaced by `sampleCylindricalSurface * visualGain` around the
 * cylinder axis (aligned along +Z, centered at Z = 0).
 */
export function buildDefectWorkpieceGeometry(
  spec: CylindricalFeatureSpec,
  options: DefectGeometryOptions = {},
): THREE.BufferGeometry {
  ensureBvhPatched();

  const radialSegs = options.radialSegs ?? 128;
  const axialSegs = options.axialSegs ?? 40;
  const visualGain = options.visualGain ?? 35;
  const colorHeatmap = options.colorHeatmap ?? true;
  const nomR = spec.nominalDiameterMm * 0.5;
  const halfLen = spec.lengthMm * 0.5;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cols = radialSegs + 1;
  const rows = axialSegs + 1;

  const sampleAt = (i: number, j: number) => {
    const theta = (i / radialSegs) * Math.PI * 2;
    const u = j / axialSegs;
    const s = sampleCylindricalSurface(spec, theta, u, true);
    // Exaggerate deviation relative to nominal radius so micron errors are inspectable
    const visualRadius = Math.max(
      1,
      nomR + (s.datumRadiusMm - nomR) * visualGain,
    );
    const z = (u - 0.5) * spec.lengthMm;
    const x = Math.cos(theta) * visualRadius;
    const y = Math.sin(theta) * visualRadius;
    return { x, y, z, theta, s };
  };

  if (spec.surfaceType === 'external') {
    // 1. Cylindrical side wall
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const { x, y, z, s } = sampleAt(i, j);
        positions.push(x, y, z);
        const [r, g, b] = colorHeatmap
          ? deviationToRgb(s.radialDeviationMm, s.defectDepthMm)
          : [0.78, 0.82, 0.87];
        colors.push(r, g, b);
      }
    }
    for (let j = 0; j < axialSegs; j++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = (j + 1) * cols + i + 1;
        const d = (j + 1) * cols + i;
        indices.push(a, b, c, a, c, d);
      }
    }

    // 2. End caps
    const frontCenterIdx = positions.length / 3;
    positions.push(0, 0, halfLen);
    colors.push(0.75, 0.79, 0.84);
    const backCenterIdx = positions.length / 3;
    positions.push(0, 0, -halfLen);
    colors.push(0.75, 0.79, 0.84);

    const backRingStart = 0;
    const frontRingStart = axialSegs * cols;
    for (let i = 0; i < radialSegs; i++) {
      indices.push(frontCenterIdx, frontRingStart + i, frontRingStart + i + 1);
      indices.push(backCenterIdx, backRingStart + i + 1, backRingStart + i);
    }
  } else {
    // Hollow ring: inner bore has defects, outer wall at hollowOuterRadiusMm
    const outerR = options.hollowOuterRadiusMm ?? nomR + 12;
    // Inner bore vertices [0 .. rows*cols - 1]
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const { x, y, z, s } = sampleAt(i, j);
        positions.push(x, y, z);
        const [r, g, b] = colorHeatmap
          ? deviationToRgb(s.radialDeviationMm, s.defectDepthMm)
          : [0.78, 0.82, 0.87];
        colors.push(r, g, b);
      }
    }
    // Inner wall faces point inward toward axis
    for (let j = 0; j < axialSegs; j++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = (j + 1) * cols + i + 1;
        const d = (j + 1) * cols + i;
        indices.push(a, c, b, a, d, c);
      }
    }

    // Outer wall vertices
    const outerStart = positions.length / 3;
    for (let j = 0; j < rows; j++) {
      const z = (j / axialSegs - 0.5) * spec.lengthMm;
      for (let i = 0; i < cols; i++) {
        const theta = (i / radialSegs) * Math.PI * 2;
        positions.push(Math.cos(theta) * outerR, Math.sin(theta) * outerR, z);
        colors.push(0.72, 0.76, 0.82);
      }
    }
    for (let j = 0; j < axialSegs; j++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = outerStart + j * cols + i;
        const b = a + 1;
        const c = outerStart + (j + 1) * cols + i + 1;
        const d = outerStart + (j + 1) * cols + i;
        indices.push(a, b, c, a, c, d);
      }
    }

    // Annular end faces (back j=0 and front j=axialSegs)
    const innerFrontStart = axialSegs * cols;
    const outerFrontStart = outerStart + axialSegs * cols;
    for (let i = 0; i < radialSegs; i++) {
      // Back face (-Z)
      const ib0 = i;
      const ib1 = i + 1;
      const ob0 = outerStart + i;
      const ob1 = outerStart + i + 1;
      indices.push(ib0, ib1, ob1, ib0, ob1, ob0);

      // Front face (+Z)
      const if0 = innerFrontStart + i;
      const if1 = innerFrontStart + i + 1;
      const of0 = outerFrontStart + i;
      const of1 = outerFrontStart + i + 1;
      indices.push(if0, of1, if1, if0, of0, of1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundsTree();
  return geometry;
}
