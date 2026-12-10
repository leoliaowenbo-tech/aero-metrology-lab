/**
 * Offline CAD asset normalization & GLB baker.
 *
 * Converts curated open-source mechanical meshes from:
 * - Mechanical-Part-Assemble-Virtual-experiment-platform (MIT, .obj)
 * - Simulator-Web-Client (.stl)
 * into centered, Y-up, normalized-millimetre GLTF 2.0 binary (.glb) assets
 * stored under public/models/parts/.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'models', 'parts');

function align4(buf, padByte = 0) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

function parseObj(text) {
  const rawVerts = [];
  const positions = [];
  const normals = [];
  const rawNorms = [];

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const parts = trimmed.split(/\s+/);
    if (parts[0] === 'v' && parts.length >= 4) {
      rawVerts.push([
        Number.parseFloat(parts[1]),
        Number.parseFloat(parts[2]),
        Number.parseFloat(parts[3]),
      ]);
    } else if (parts[0] === 'vn' && parts.length >= 4) {
      rawNorms.push([
        Number.parseFloat(parts[1]),
        Number.parseFloat(parts[2]),
        Number.parseFloat(parts[3]),
      ]);
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const faceIdx = parts.slice(1).map((tok) => {
        const [vi, , ni] = tok.split('/');
        const vIdx = Number.parseInt(vi, 10);
        const nIdx = ni ? Number.parseInt(ni, 10) : NaN;
        return {
          v: vIdx < 0 ? rawVerts.length + vIdx : vIdx - 1,
          n: Number.isNaN(nIdx) ? -1 : nIdx < 0 ? rawNorms.length + nIdx : nIdx - 1,
        };
      });
      // Fan triangulation for polygons
      for (let i = 1; i < faceIdx.length - 1; i++) {
        const tri = [faceIdx[0], faceIdx[i], faceIdx[i + 1]];
        const v0 = rawVerts[tri[0].v];
        const v1 = rawVerts[tri[1].v];
        const v2 = rawVerts[tri[2].v];
        if (!v0 || !v1 || !v2) continue;

        // Compute flat face normal fallback
        const ux = v1[0] - v0[0];
        const uy = v1[1] - v0[1];
        const uz = v1[2] - v0[2];
        const vx = v2[0] - v0[0];
        const vy = v2[1] - v0[1];
        const vz = v2[2] - v0[2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        for (const corner of tri) {
          const p = rawVerts[corner.v];
          positions.push(p[0], p[1], p[2]);
          const n = corner.n >= 0 && rawNorms[corner.n] ? rawNorms[corner.n] : [nx, ny, nz];
          normals.push(n[0], n[1], n[2]);
        }
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
  };
}

function parseBinaryStl(buf) {
  const triCount = buf.readUInt32LE(80);
  const positions = new Float32Array(triCount * 9);
  const normals = new Float32Array(triCount * 9);

  let offset = 84;
  for (let i = 0; i < triCount; i++) {
    let nx = buf.readFloatLE(offset);
    let ny = buf.readFloatLE(offset + 4);
    let nz = buf.readFloatLE(offset + 8);
    const v0x = buf.readFloatLE(offset + 12);
    const v0y = buf.readFloatLE(offset + 16);
    const v0z = buf.readFloatLE(offset + 20);
    const v1x = buf.readFloatLE(offset + 24);
    const v1y = buf.readFloatLE(offset + 28);
    const v1z = buf.readFloatLE(offset + 32);
    const v2x = buf.readFloatLE(offset + 36);
    const v2y = buf.readFloatLE(offset + 40);
    const v2z = buf.readFloatLE(offset + 44);

    if (Math.hypot(nx, ny, nz) < 1e-5) {
      const ux = v1x - v0x;
      const uy = v1y - v0y;
      const uz = v1z - v0z;
      const vx = v2x - v0x;
      const vy = v2y - v0y;
      const vz = v2z - v0z;
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
    }

    const base = i * 9;
    positions[base] = v0x;
    positions[base + 1] = v0y;
    positions[base + 2] = v0z;
    positions[base + 3] = v1x;
    positions[base + 4] = v1y;
    positions[base + 5] = v1z;
    positions[base + 6] = v2x;
    positions[base + 7] = v2y;
    positions[base + 8] = v2z;

    for (let k = 0; k < 3; k++) {
      normals[base + k * 3] = nx;
      normals[base + k * 3 + 1] = ny;
      normals[base + k * 3 + 2] = nz;
    }
    offset += 50;
  }

  return { positions, normals };
}

function centerAndScale(positions, scale = 1, rotateX90 = false) {
  if (rotateX90) {
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1];
      const z = positions[i + 2];
      positions[i + 1] = -z;
      positions[i + 2] = y;
    }
  }
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = positions[i + k] * scale;
      positions[i + k] = v;
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  const cx = (min[0] + max[0]) * 0.5;
  const cy = (min[1] + max[1]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] -= cx;
    positions[i + 1] -= cy;
    positions[i + 2] -= cz;
  }
  return {
    min: [min[0] - cx, min[1] - cy, min[2] - cz],
    max: [max[0] - cx, max[1] - cy, max[2] - cz],
  };
}

function buildGlbBuffer(name, positions, normals, pbr) {
  const { min, max } = centerAndScale(positions, pbr.scale ?? 1, pbr.rotateX90 ?? false);
  const posBytes = Buffer.from(positions.buffer, positions.byteOffset, positions.byteLength);
  const normBytes = Buffer.from(normals.buffer, normals.byteOffset, normals.byteLength);
  const binChunk = align4(Buffer.concat([posBytes, normBytes]));

  const vertexCount = positions.length / 3;
  const gltf = {
    asset: { version: '2.0', generator: 'aerospace-metrology-baker' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0 }],
    meshes: [
      {
        name,
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1 },
            material: 0,
            mode: 4,
          },
        ],
      },
    ],
    materials: [
      {
        name: `${name}-mat`,
        pbrMetallicRoughness: {
          baseColorFactor: pbr.baseColor,
          metallicFactor: pbr.metallic,
          roughnessFactor: pbr.roughness,
        },
      },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: vertexCount,
        type: 'VEC3',
        min,
        max,
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: vertexCount,
        type: 'VEC3',
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes.byteLength, target: 34962 },
      { buffer: 0, byteOffset: posBytes.byteLength, byteLength: normBytes.byteLength, target: 34962 },
    ],
    buffers: [{ byteLength: binChunk.byteLength }],
  };

  const jsonBuf = align4(Buffer.from(JSON.stringify(gltf), 'utf8'), 0x20);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBuf.byteLength + 8 + binChunk.byteLength, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBuf.byteLength, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binChunk.byteLength, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  return {
    glb: Buffer.concat([header, jsonHdr, jsonBuf, binHdr, binChunk]),
    sizeMm: [
      Number((max[0] - min[0]).toFixed(2)),
      Number((max[1] - min[1]).toFixed(2)),
      Number((max[2] - min[2]).toFixed(2)),
    ],
  };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const mvrpObj2 = path.join(
    ROOT,
    'references/01-virtual-labs-and-simulators/Mechanical-Part-Assemble-Virtual-experiment-platform/MVRP/obj/obj2',
  );
  const chuckStl = path.join(
    ROOT,
    'references/01-virtual-labs-and-simulators/Simulator-Web-Client/res/models/Chuck.stl',
  );

  const jobs = [
    {
      id: 'mvrp_stepped_shaft',
      type: 'obj',
      src: path.join(mvrpObj2, '1.obj'),
      pbr: { baseColor: [0.76, 0.79, 0.84, 1], metallic: 0.88, roughness: 0.24, scale: 1 },
    },
    {
      id: 'mvrp_reducer_gear',
      type: 'obj',
      src: path.join(mvrpObj2, '3.obj'),
      pbr: { baseColor: [0.68, 0.72, 0.78, 1], metallic: 0.86, roughness: 0.28, scale: 1 },
    },
    {
      id: 'mvrp_bearing_housing_cap',
      type: 'obj',
      src: path.join(mvrpObj2, '13.obj'),
      pbr: { baseColor: [0.55, 0.60, 0.67, 1], metallic: 0.75, roughness: 0.36, scale: 1 },
    },
    {
      id: 'bench_3jaw_chuck',
      type: 'stl',
      src: chuckStl,
      // Scale 558.8 mm industrial chuck to benchtop Ø111.8 mm inspection chuck
      pbr: { baseColor: [0.62, 0.66, 0.72, 1], metallic: 0.85, roughness: 0.30, scale: 0.2 },
    },
  ];

  for (const job of jobs) {
    const raw = await readFile(job.src);
    const { positions, normals } =
      job.type === 'obj' ? parseObj(raw.toString('utf8')) : parseBinaryStl(raw);
    const { glb, sizeMm } = buildGlbBuffer(job.id, positions, normals, job.pbr);
    const dest = path.join(OUT_DIR, `${job.id}.glb`);
    await writeFile(dest, glb);
    console.log(`Baked ${job.id}.glb (${(glb.byteLength / 1024).toFixed(1)} KB), sizeMm=${JSON.stringify(sizeMm)}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
