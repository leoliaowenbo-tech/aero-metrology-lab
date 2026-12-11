'use client';

/**
 * Pure WebGL High-DPI 3D Leader Callout (`THREE.Sprite` + `CanvasTexture`).
 *
 * Unlike `@react-three/drei`'s `<Html>` portal, this renders 100% inside WebGL:
 * - Zero React 19 DOM portal `removeChild` errors during rapid step switching
 * - Crisp 2x retina Chinese + engineering math symbols (Ø, Δ, μm, Ra, λc)
 * - Always faces the camera and stays mathematically anchored to the exact 3D feature
 *   even when rings move during Exploded View.
 */

import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

export interface CalloutSprite3DProps {
  readonly anchor: readonly [number, number, number];
  readonly labelPos: readonly [number, number, number];
  readonly text: string;
  readonly tone?: 'default' | 'accent' | 'danger' | 'success';
  readonly scale?: number;
}

const TONE_STYLES = {
  default: { bg: '#0f172a', border: '#64748b', fg: '#f8fafc', line: '#475569' },
  accent: { bg: '#0c4a6e', border: '#38bdf8', fg: '#f0f9ff', line: '#0284c7' },
  danger: { bg: '#881337', border: '#fb7185', fg: '#fff1f2', line: '#e11d48' },
  success: { bg: '#064e3b', border: '#34d399', fg: '#ecfdf5', line: '#10b981' },
} as const;

export function CalloutSprite3D({
  anchor,
  labelPos,
  text,
  tone = 'default',
  scale = 1,
}: CalloutSprite3DProps) {
  const palette = TONE_STYLES[tone];

  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = "700 28px 'PingFang SC','Microsoft YaHei',system-ui,sans-serif";
    let textWidth = 320;
    if (ctx) {
      ctx.font = font;
      textWidth = Math.ceil(ctx.measureText(text).width);
    }
    const padX = 24;
    const w = Math.max(160, textWidth + padX * 2);
    const h = 58;
    canvas.width = w;
    canvas.height = h;

    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      // Rounded pill background
      const r = 12;
      ctx.beginPath();
      ctx.moveTo(r, 2);
      ctx.lineTo(w - r, 2);
      ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
      ctx.lineTo(w - 2, h - r);
      ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
      ctx.lineTo(r, h - 2);
      ctx.quadraticCurveTo(2, h - 2, 2, h - r);
      ctx.lineTo(2, r);
      ctx.quadraticCurveTo(2, 2, r, 2);
      ctx.closePath();
      ctx.fillStyle = palette.bg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = palette.border;
      ctx.stroke();

      ctx.font = font;
      ctx.fillStyle = palette.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return { texture: tex, aspect: w / h };
  }, [text, palette.bg, palette.border, palette.fg]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteH = 6.2 * scale;
  const spriteW = spriteH * aspect;

  return (
    <group>
      {/* Anchor pin on exact 3D surface */}
      <mesh position={[anchor[0], anchor[1], anchor[2]]}>
        <sphereGeometry args={[1.1, 14, 14]} />
        <meshStandardMaterial color={palette.line} emissive={palette.line} emissiveIntensity={0.8} />
      </mesh>
      {/* Crisp leader line */}
      <Line
        points={[
          [anchor[0], anchor[1], anchor[2]],
          [labelPos[0], labelPos[1], labelPos[2]],
        ]}
        color={palette.line}
        lineWidth={1.8}
      />
      {/* Camera-facing WebGL label pill */}
      <sprite position={[labelPos[0], labelPos[1], labelPos[2]]} scale={[spriteW, spriteH, 1]}>
        <spriteMaterial map={texture} transparent depthTest={false} />
      </sprite>
    </group>
  );
}
