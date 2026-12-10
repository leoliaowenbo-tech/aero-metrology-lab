/**
 * Unified engineering units & coordinate conventions for the 3D Metrology Lab.
 *
 * Rule: ALL geometric sizes, tolerances, instrument travels, and Three.js scene
 * coordinates in the metrology core operate in **millimetres (mm)** so that
 * CAD STEP models, tolerance tables (μm / mm), and 3D probe raycasts share a
 * single physical coordinate scale without unit-conversion drift.
 */

/** 1 scene unit = 1 millimetre. */
export const MM_PER_SCENE_UNIT = 1;

/** Convert micrometres (μm) to millimetres (mm). */
export function umToMm(um: number): number {
  return um * 0.001;
}

/** Convert millimetres (mm) to micrometres (μm). */
export function mmToUm(mm: number): number {
  return mm * 1000;
}

/** Convert degrees to radians. */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Convert radians to degrees. */
export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Clamp a finite number to [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Round a reading to the nearest integer multiple of `stepMm` without FP drift. */
export function quantizeToStep(valueMm: number, stepMm: number): number {
  if (stepMm <= 0) return valueMm;
  const ticks = Math.round(valueMm / stepMm);
  return Number((ticks * stepMm).toFixed(6));
}
