/**
 * Industrial Metrology PBR Materials & Procedural Etched Scale Textures.
 *
 * Styled after aerospace metrology laboratories (Grade 00 granite surface plate,
 * satin stainless steel, mirror chrome measuring faces, laser-etched scales).
 */

import * as THREE from 'three';

/** Create Grade-00 black/slate granite surface plate diffuse + roughness textures. */
export function createGranitePlateTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = '#1e242b';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#686868';
  rctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random mineral speckles (diabase/granite grain)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 16000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const tone = rand();
    if (tone < 0.42) {
      ctx.fillStyle = 'rgba(15, 19, 24, 0.72)';
      rctx.fillStyle = 'rgba(130, 130, 130, 0.5)';
    } else if (tone < 0.8) {
      ctx.fillStyle = 'rgba(54, 62, 72, 0.55)';
      rctx.fillStyle = 'rgba(90, 90, 90, 0.45)';
    } else {
      ctx.fillStyle = 'rgba(128, 138, 150, 0.34)';
      rctx.fillStyle = 'rgba(65, 65, 65, 0.5)';
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    rctx.fillRect(x, y, r, r);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 2);

  return { map, roughnessMap };
}

/**
 * Create a high-contrast laser-etched micrometer sleeve texture (0..25 mm + 0.5 mm sub-ticks).
 * Mapped directly to CylinderGeometry UVs (u = circumference, v = axial length 32 mm).
 */
export function createMicrometerSleeveTexture(startMm = 0, spanMm = 25): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Satin chrome sleeve background wrapped around circumference
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#bcc6d2');
  grad.addColorStop(0.5, '#f1f5f9');
  grad.addColorStop(1, '#bcc6d2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sleeveLengthMm = 32;
  const zeroOffsetMm = 3;
  const cx = Math.round(w * 0.5); // faces +Z when inner mesh has rotation.y = Math.PI
  const pyStart = h * (1 - (zeroOffsetMm + spanMm + 1.5) / sleeveLengthMm);
  const pyEnd = h * (1 - (zeroOffsetMm - 1.5) / sleeveLengthMm);

  // Longitudinal Datum Baseline
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, pyStart);
  ctx.lineTo(cx, pyEnd);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  const halfSteps = spanMm * 2;
  for (let i = 0; i <= halfSteps; i++) {
    const mmOffset = i * 0.5;
    const py = h * (1 - (zeroOffsetMm + mmOffset) / sleeveLengthMm);
    const isWholeMm = i % 2 === 0;
    const mmValue = startMm + mmOffset;
    if (isWholeMm) {
      const isFive = Math.round(mmValue) % 5 === 0;
      const tickLen = isFive ? 46 : 28;
      ctx.lineWidth = isFive ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, py);
      ctx.lineTo(cx - tickLen, py); // +Y world (above datum)
      ctx.stroke();

      if (isFive) {
        ctx.save();
        ctx.translate(cx - 64, py);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.fillText(String(Math.round(mmValue)), 0, 0);
        ctx.restore();
      }
    } else {
      // 0.5 mm lower ticks (-Y world)
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, py);
      ctx.lineTo(cx + 28, py);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Create a high-contrast 50-division micrometer thimble circumference texture (0..45).
 */
export function createMicrometerThimbleTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5ebf2';
  ctx.fillRect(0, 0, w, h);

  // Subtle metallic bevel edge shading along left reading chamfer
  const bevelGrad = ctx.createLinearGradient(0, 0, 0, h);
  bevelGrad.addColorStop(0, '#c8d1dc');
  bevelGrad.addColorStop(0.5, '#f8fafc');
  bevelGrad.addColorStop(1, '#b8c3d0');
  ctx.fillStyle = bevelGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  // Vertical wrap around cylinder: 50 divisions along Y (or U depending on UV orientation)
  // On CylinderGeometry, U wraps circumference [0, 1].
  for (let i = 0; i < 50; i++) {
    const x = (i / 50) * w;
    const isMajor = i % 5 === 0;
    const tickLen = isMajor ? 88 : 54;
    ctx.lineWidth = isMajor ? 4 : 2.2;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x, h - tickLen);
    ctx.stroke();

    if (isMajor) {
      ctx.save();
      ctx.translate(x, h - 122);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText(String(i), 0, 0);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Create a 100-division 0.01 mm dial indicator face texture.
 */
export function createDialFaceTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  // 100 radial ticks
  for (let i = 0; i < 100; i++) {
    const ang = -Math.PI / 2 + (i / 100) * Math.PI * 2;
    const isTen = i % 10 === 0;
    const isFive = i % 5 === 0;
    const rOuter = size * 0.44;
    const rInner = isTen ? size * 0.36 : isFive ? size * 0.385 : size * 0.405;

    ctx.strokeStyle = isTen ? '#0f172a' : '#334155';
    ctx.lineWidth = isTen ? 5 : isFive ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.stroke();

    if (isTen) {
      const rTxt = size * 0.305;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 36px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(i),
        cx + Math.cos(ang) * rTxt,
        cy + Math.sin(ang) * rTxt,
      );
    }
  }

  // Sub-dial for millimetre revolution counter (0..10 mm)
  const subX = cx;
  const subY = cy + size * 0.14;
  const subR = size * 0.11;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(subX, subY, subR, 0, Math.PI * 2);
  ctx.stroke();

  for (let m = 0; m < 10; m++) {
    const ang = -Math.PI / 2 + (m / 10) * Math.PI * 2;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(subX + Math.cos(ang) * (subR * 0.72), subY + Math.sin(ang) * (subR * 0.72));
    ctx.lineTo(subX + Math.cos(ang) * (subR * 0.96), subY + Math.sin(ang) * (subR * 0.96));
    ctx.stroke();
  }

  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('0.01 mm', cx, cy - size * 0.14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Create main beam laser-etched millimetre graduation texture (0..150 mm)
 * matching a 195 x 16 mm plane whose 0 mm mark starts at `zeroStartXMm` from the left edge.
 */
export function createCaliperMainScaleTexture(
  beamLengthMm = 195,
  zeroStartXMm = 34,
  maxMm = 150,
): THREE.CanvasTexture {
  const w = 2048;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.55, '#edf2f7');
  grad.addColorStop(1, '#bcc7d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed lower sliding rail groove band (bottom half y > 0.52*h)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, Math.round(h * 0.52), w, Math.round(h * 0.48));

  const baselineY = Math.round(h * 0.52);
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';

  for (let mm = 0; mm <= maxMm; mm++) {
    const px = ((zeroStartXMm + mm) / beamLengthMm) * w;
    const isTen = mm % 10 === 0;
    const isFive = mm % 5 === 0;
    const tickH = isTen ? 64 : isFive ? 46 : 30;
    ctx.lineWidth = isTen ? 3.2 : isFive ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(px, baselineY);
    ctx.lineTo(px, baselineY - tickH);
    ctx.stroke();

    if (isTen) {
      ctx.fillText(String(mm), px, baselineY - 78);
    }
  }

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('mm  0-150  GB/T 21389', 24, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Create precision vernier plate texture (49 mm / 50 divisions = 0.02 mm, or 19 mm / 20 = 0.05 mm)
 * with ticks touching the top edge (py = 0) to kiss the main beam baseline cleanly.
 */
export function createCaliperVernierScaleTexture(
  divisions: 50 | 20 = 50,
  spanMm = 49,
  plateWidthMm = 54,
  zeroPaddingMm = 2.5,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#dce4ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';

  const stepMm = spanMm / divisions;
  for (let i = 0; i <= divisions; i++) {
    const xMm = zeroPaddingMm + i * stepMm;
    const px = (xMm / plateWidthMm) * w;
    const majorEvery = divisions === 50 ? 5 : 2;
    const labelEvery = divisions === 50 ? 5 : 2;
    const isMajor = i % majorEvery === 0;
    const tickH = isMajor ? 74 : 44;

    ctx.lineWidth = i === 0 ? 3.5 : isMajor ? 2.6 : 1.6;
    ctx.strokeStyle = i === 0 ? '#dc2626' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, tickH);
    ctx.stroke();

    if (i % labelEvery === 0) {
      const labelNum =
        divisions === 50 ? Math.round(i / 5) % 10 : Math.round(i / 2) % 10;
      ctx.fillStyle = i === 0 ? '#dc2626' : '#0f172a';
      ctx.fillText(String(labelNum), px, 112);
    }
  }

  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(divisions === 50 ? '0.02 mm' : '0.05 mm', 20, h - 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Shared industrial metal PBR material presets. */
export const METROLOGY_MATERIALS = {
  satinSteel: () =>
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      metalness: 0.85,
      roughness: 0.24,
    }),
  liquidChrome: () =>
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.96,
      roughness: 0.09,
    }),
  anodizedSlate: () =>
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.34,
    }),
  enameledFrame: () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.35,
      roughness: 0.42,
    }),
  carbideTip: () =>
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.92,
      roughness: 0.14,
    }),
};
