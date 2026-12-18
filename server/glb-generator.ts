import fs from 'fs';
import path from 'path';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface MeshDef {
  name: string;
  positions: number[];
  normals: number[];
  indices: number[];
  materialIndex: number;
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
}

interface MaterialDef {
  name: string;
  baseColorFactor: [number, number, number, number];
  metallicFactor: number;
  roughnessFactor: number;
  emissiveFactor?: [number, number, number];
  alphaMode?: 'OPAQUE' | 'BLEND';
}

function createBoxGeometry(w: number, h: number, d: number) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  const faces: Array<{ normal: [number, number, number]; corners: [number, number, number][] }> = [
    // +Z front
    { normal: [0, 0, 1], corners: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
    // -Z back
    { normal: [0, 0, -1], corners: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
    // +Y top
    { normal: [0, 1, 0], corners: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
    // -Y bottom
    { normal: [0, -1, 0], corners: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] },
    // +X right
    { normal: [1, 0, 0], corners: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
    // -X left
    { normal: [-1, 0, 0], corners: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  faces.forEach((face, fi) => {
    const base = fi * 4;
    for (const c of face.corners) {
      positions.push(c[0], c[1], c[2]);
      normals.push(face.normal[0], face.normal[1], face.normal[2]);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { positions, normals, indices };
}

function createExtrudedProfileGeometry(
  profileXZ: Array<[number, number]>, // x = side? Actually profile in YZ (length Z, height Y) extruded along X width
  widthX: number,
  taperRoof = 0.86,
) {
  // Build a sculpted car body loft along X from -widthX/2 to +widthX/2
  // profile is [z, y] points around a closed loop in CCW order
  const n = profileXZ.length;
  const hx = widthX / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  // Side (+X and -X) rings
  const addRingVertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    positions.push(x, y, z);
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / len, ny / len, nz / len);
  };

  // Perimeter quads connecting left (-hx) to right (+hx)
  for (let i = 0; i < n; i++) {
    const [z0, y0] = profileXZ[i];
    const [z1, y1] = profileXZ[(i + 1) % n];
    const dz = z1 - z0;
    const dy = y1 - y0;
    const ny = dz;
    const nz = -dy;
    const x0Top = y0 > 0.65 ? hx * taperRoof : hx;
    const x1Top = y1 > 0.65 ? hx * taperRoof : hx;

    const base = positions.length / 3;
    addRingVertex(-x0Top, y0, z0, 0, ny, nz);
    addRingVertex(x0Top, y0, z0, 0, ny, nz);
    addRingVertex(x1Top, y1, z1, 0, ny, nz);
    addRingVertex(-x1Top, y1, z1, 0, ny, nz);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // Left (-X) cap and Right (+X) cap via fan from centroid
  const cy = profileXZ.reduce((s, p) => s + p[1], 0) / n;
  const cz = profileXZ.reduce((s, p) => s + p[0], 0) / n;

  // +X cap
  const rightCenterIdx = positions.length / 3;
  addRingVertex(hx * 0.94, cy, cz, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const [z, y] = profileXZ[i];
    const x = y > 0.65 ? hx * taperRoof : hx;
    addRingVertex(x, y, z, 1, 0, 0);
  }
  for (let i = 0; i < n; i++) {
    const a = rightCenterIdx + 1 + i;
    const b = rightCenterIdx + 1 + ((i + 1) % n);
    indices.push(rightCenterIdx, b, a);
  }

  // -X cap
  const leftCenterIdx = positions.length / 3;
  addRingVertex(-hx * 0.94, cy, cz, -1, 0, 0);
  for (let i = 0; i < n; i++) {
    const [z, y] = profileXZ[i];
    const x = -(y > 0.65 ? hx * taperRoof : hx);
    addRingVertex(x, y, z, -1, 0, 0);
  }
  for (let i = 0; i < n; i++) {
    const a = leftCenterIdx + 1 + i;
    const b = leftCenterIdx + 1 + ((i + 1) % n);
    indices.push(leftCenterIdx, a, b);
  }

  return { positions, normals, indices };
}

function createWheelGeometry(radius: number, width: number, segments = 24) {
  // Cylinder oriented along X-axis (axle along X)
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const hw = width / 2;

  // Tread ring
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const y = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const ny = Math.cos(theta);
    const nz = Math.sin(theta);

    positions.push(-hw, y, z);
    normals.push(0, ny, nz);
    positions.push(hw, y, z);
    normals.push(0, ny, nz);
  }

  for (let i = 0; i < segments; i++) {
    const base = i * 2;
    indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }

  // Side caps
  const rightCenter = positions.length / 3;
  positions.push(hw, 0, 0);
  normals.push(1, 0, 0);
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    positions.push(hw, Math.cos(theta) * radius, Math.sin(theta) * radius);
    normals.push(1, 0, 0);
  }
  for (let i = 0; i < segments; i++) {
    indices.push(rightCenter, rightCenter + 1 + i + 1, rightCenter + 1 + i);
  }

  const leftCenter = positions.length / 3;
  positions.push(-hw, 0, 0);
  normals.push(-1, 0, 0);
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    positions.push(-hw, Math.cos(theta) * radius, Math.sin(theta) * radius);
    normals.push(-1, 0, 0);
  }
  for (let i = 0; i < segments; i++) {
    indices.push(leftCenter, leftCenter + 1 + i, leftCenter + 1 + i + 1);
  }

  return { positions, normals, indices };
}

function createTorusGeometry(majorR: number, minorR: number, radialSeg = 18, tubularSeg = 10) {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= radialSeg; j++) {
    const u = (j / radialSeg) * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let i = 0; i <= tubularSeg; i++) {
      const v = (i / tubularSeg) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const x = (majorR + minorR * cv) * cu;
      const y = (majorR + minorR * cv) * su;
      const z = minorR * sv;
      positions.push(x, y, z);

      const nx = cv * cu;
      const ny = cv * su;
      const nz = sv;
      normals.push(nx, ny, nz);
    }
  }

  for (let j = 0; j < radialSeg; j++) {
    for (let i = 0; i < tubularSeg; i++) {
      const a = (tubularSeg + 1) * j + i;
      const b = (tubularSeg + 1) * (j + 1) + i;
      const c = (tubularSeg + 1) * (j + 1) + (i + 1);
      const d = (tubularSeg + 1) * j + (i + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  return { positions, normals, indices };
}

function buildGlbBuffer(meshes: MeshDef[], materials: MaterialDef[]): Buffer {
  const bufferParts: Buffer[] = [];
  const bufferViews: Array<{ buffer: number; byteOffset: number; byteLength: number; target: number }> = [];
  const accessors: Array<{
    bufferView: number;
    componentType: number;
    count: number;
    type: string;
    min?: number[];
    max?: number[];
  }> = [];
  const gltfMeshes: Array<{ name: string; primitives: Array<{ attributes: { POSITION: number; NORMAL: number }; indices: number; material: number }> }> = [];
  const nodes: Array<{
    name: string;
    mesh: number;
    translation?: [number, number, number];
    rotation?: [number, number, number, number];
    scale?: [number, number, number];
  }> = [];

  let byteOffset = 0;

  const pushTypedArray = (buf: Buffer, target: number) => {
    const pad = (4 - (buf.length % 4)) % 4;
    const padded = pad > 0 ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
    const bvIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: buf.length,
      target,
    });
    bufferParts.push(padded);
    byteOffset += padded.length;
    return bvIndex;
  };

  meshes.forEach((m, idx) => {
    const posArr = new Float32Array(m.positions);
    const normArr = new Float32Array(m.normals);
    const idxArr = new Uint16Array(m.indices);

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < m.positions.length; i += 3) {
      const x = m.positions[i];
      const y = m.positions[i + 1];
      const z = m.positions[i + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    const posBv = pushTypedArray(Buffer.from(posArr.buffer), 34962);
    const normBv = pushTypedArray(Buffer.from(normArr.buffer), 34962);
    const idxBv = pushTypedArray(Buffer.from(idxArr.buffer), 34963);

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posBv,
      componentType: 5126, // FLOAT
      count: m.positions.length / 3,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });

    const normAcc = accessors.length;
    accessors.push({
      bufferView: normBv,
      componentType: 5126,
      count: m.normals.length / 3,
      type: 'VEC3',
    });

    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxBv,
      componentType: 5123, // UNSIGNED_SHORT
      count: m.indices.length,
      type: 'SCALAR',
    });

    gltfMeshes.push({
      name: m.name,
      primitives: [
        {
          attributes: { POSITION: posAcc, NORMAL: normAcc },
          indices: idxAcc,
          material: m.materialIndex,
        },
      ],
    });

    const node: (typeof nodes)[number] = { name: m.name, mesh: idx };
    if (m.translation) node.translation = m.translation;
    if (m.rotation) node.rotation = m.rotation;
    if (m.scale) node.scale = m.scale;
    nodes.push(node);
  });

  const gltfMaterials = materials.map((mat) => ({
    name: mat.name,
    pbrMetallicRoughness: {
      baseColorFactor: mat.baseColorFactor,
      metallicFactor: mat.metallicFactor,
      roughnessFactor: mat.roughnessFactor,
    },
    ...(mat.emissiveFactor ? { emissiveFactor: mat.emissiveFactor } : {}),
    ...(mat.alphaMode ? { alphaMode: mat.alphaMode } : {}),
  }));

  const binBuffer = Buffer.concat(bufferParts);

  const gltfJson = {
    asset: { version: '2.0', generator: 'RENTACAR-3D-Pipeline' },
    scene: 0,
    scenes: [{ name: 'VehicleShowcase', nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes: gltfMeshes,
    materials: gltfMaterials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuffer.length }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad > 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  }

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  return Buffer.concat([header, jsonChunkHeader, jsonBuf, binChunkHeader, binBuffer]);
}

function generateExteriorCarGlb(paintRgba: [number, number, number, number], metallic = 0.85, roughness = 0.22): Buffer {
  const materials: MaterialDef[] = [
    { name: 'CarPaint', baseColorFactor: paintRgba, metallicFactor: metallic, roughnessFactor: roughness },
    { name: 'CarbonTrim', baseColorFactor: [0.06, 0.06, 0.07, 1], metallicFactor: 0.35, roughnessFactor: 0.45 },
    { name: 'CabinGlass', baseColorFactor: [0.08, 0.11, 0.15, 0.58], metallicFactor: 0.1, roughnessFactor: 0.06, alphaMode: 'BLEND' },
    { name: 'TireRubber', baseColorFactor: [0.04, 0.04, 0.045, 1], metallicFactor: 0.05, roughnessFactor: 0.82 },
    { name: 'ForgedAlloy', baseColorFactor: [0.76, 0.78, 0.82, 1], metallicFactor: 0.94, roughnessFactor: 0.16 },
    { name: 'CaliperCrimson', baseColorFactor: [0.85, 0.08, 0.1, 1], metallicFactor: 0.5, roughnessFactor: 0.28 },
    { name: 'HeadlightLED', baseColorFactor: [0.95, 0.98, 1, 1], metallicFactor: 0.1, roughnessFactor: 0.1, emissiveFactor: [0.9, 0.95, 1.0] },
    { name: 'TaillightLED', baseColorFactor: [0.95, 0.06, 0.08, 1], metallicFactor: 0.1, roughnessFactor: 0.15, emissiveFactor: [0.95, 0.05, 0.06] },
  ];

  // Lower sculpted GT body profile [z (front +Z, rear -Z), y]
  const bodyGeo = createExtrudedProfileGeometry(
    [
      [-2.18, 0.30],
      [-2.24, 0.68],
      [-1.78, 0.88],
      [-1.15, 0.94],
      [0.45, 0.92],
      [1.65, 0.76],
      [2.22, 0.50],
      [2.26, 0.24],
      [1.80, 0.22],
      [-1.85, 0.22],
    ],
    1.88,
    0.9,
  );

  const cabinGeo = createExtrudedProfileGeometry(
    [
      [-1.38, 0.88],
      [-0.75, 1.24],
      [0.12, 1.26],
      [0.92, 0.88],
    ],
    1.46,
    0.78,
  );

  const splitterGeo = createBoxGeometry(1.92, 0.06, 0.34);
  const diffuserGeo = createBoxGeometry(1.82, 0.14, 0.28);
  const wingGeo = createBoxGeometry(1.66, 0.04, 0.26);
  const tireGeo = createWheelGeometry(0.35, 0.26, 28);
  const rimGeo = createWheelGeometry(0.24, 0.27, 16);
  const caliperGeo = createBoxGeometry(0.08, 0.18, 0.14);
  const headlightGeo = createBoxGeometry(0.32, 0.08, 0.12);
  const taillightGeo = createBoxGeometry(1.64, 0.06, 0.08);
  const mirrorGeo = createBoxGeometry(0.18, 0.09, 0.12);

  const wheelPositions: Array<{ name: string; pos: [number, number, number] }> = [
    { name: 'Wheel_FL', pos: [-0.88, 0.35, 1.42] },
    { name: 'Wheel_FR', pos: [0.88, 0.35, 1.42] },
    { name: 'Wheel_RL', pos: [-0.90, 0.35, -1.36] },
    { name: 'Wheel_RR', pos: [0.90, 0.35, -1.36] },
  ];

  const meshes: MeshDef[] = [
    { name: 'Body_Shell', ...bodyGeo, materialIndex: 0 },
    { name: 'Cabin_Glass', ...cabinGeo, materialIndex: 2 },
    { name: 'Front_Splitter', ...splitterGeo, materialIndex: 1, translation: [0, 0.20, 2.15] },
    { name: 'Rear_Diffuser', ...diffuserGeo, materialIndex: 1, translation: [0, 0.24, -2.14] },
    { name: 'Rear_Aero_Blade', ...wingGeo, materialIndex: 1, translation: [0, 0.94, -2.02] },
    { name: 'Headlight_L', ...headlightGeo, materialIndex: 6, translation: [-0.66, 0.54, 2.16] },
    { name: 'Headlight_R', ...headlightGeo, materialIndex: 6, translation: [0.66, 0.54, 2.16] },
    { name: 'Taillight_Bar', ...taillightGeo, materialIndex: 7, translation: [0, 0.72, -2.23] },
    { name: 'Mirror_L', ...mirrorGeo, materialIndex: 1, translation: [-0.96, 0.92, 0.58] },
    { name: 'Mirror_R', ...mirrorGeo, materialIndex: 1, translation: [0.96, 0.92, 0.58] },
  ];

  wheelPositions.forEach((wp) => {
    meshes.push({ name: `${wp.name}_Tire`, ...tireGeo, materialIndex: 3, translation: wp.pos });
    meshes.push({ name: `${wp.name}_Rim`, ...rimGeo, materialIndex: 4, translation: wp.pos });
    meshes.push({
      name: `${wp.name}_Caliper`,
      ...caliperGeo,
      materialIndex: 5,
      translation: [wp.pos[0] * 0.92, wp.pos[1] + 0.04, wp.pos[2] - 0.14],
    });
  });

  return buildGlbBuffer(meshes, materials);
}

function generateInteriorCockpitGlb(accentRgba: [number, number, number, number]): Buffer {
  const materials: MaterialDef[] = [
    { name: 'NappaLeather', baseColorFactor: [0.09, 0.09, 0.1, 1], metallicFactor: 0.08, roughnessFactor: 0.62 },
    { name: 'CarbonConsole', baseColorFactor: [0.14, 0.14, 0.16, 1], metallicFactor: 0.45, roughnessFactor: 0.35 },
    { name: 'BrushedAluminum', baseColorFactor: [0.78, 0.8, 0.84, 1], metallicFactor: 0.92, roughnessFactor: 0.2 },
    { name: 'DigitalCluster', baseColorFactor: [0.05, 0.07, 0.1, 1], metallicFactor: 0.1, roughnessFactor: 0.1, emissiveFactor: [0.15, 0.45, 0.95] },
    { name: 'StitchAccent', baseColorFactor: accentRgba, metallicFactor: 0.2, roughnessFactor: 0.45, emissiveFactor: [accentRgba[0] * 0.35, accentRgba[1] * 0.2, accentRgba[2] * 0.2] },
  ];

  const floorGeo = createBoxGeometry(1.52, 0.08, 2.35);
  const dashGeo = createBoxGeometry(1.48, 0.34, 0.46);
  const clusterGeo = createBoxGeometry(0.42, 0.14, 0.04);
  const wheelGeo = createTorusGeometry(0.17, 0.024, 20, 12);
  const wheelHubGeo = createBoxGeometry(0.12, 0.10, 0.05);
  const consoleGeo = createBoxGeometry(0.28, 0.28, 1.48);
  const infotainmentGeo = createBoxGeometry(0.22, 0.18, 0.04);
  const seatBaseGeo = createBoxGeometry(0.48, 0.12, 0.50);
  const seatBackGeo = createBoxGeometry(0.46, 0.68, 0.12);
  const rearBenchGeo = createBoxGeometry(1.32, 0.16, 0.52);
  const rearBackGeo = createBoxGeometry(1.32, 0.58, 0.12);
  const trimStripGeo = createBoxGeometry(1.46, 0.025, 0.03);

  const meshes: MeshDef[] = [
    { name: 'Cabin_Floor', ...floorGeo, materialIndex: 0, translation: [0, 0.18, 0] },
    { name: 'Dashboard', ...dashGeo, materialIndex: 0, translation: [0, 0.72, 0.86] },
    { name: 'Dashboard_Accent_Trim', ...trimStripGeo, materialIndex: 4, translation: [0, 0.76, 0.62] },
    { name: 'Instrument_Cluster', ...clusterGeo, materialIndex: 3, translation: [-0.38, 0.82, 0.64] },
    { name: 'Steering_Wheel', ...wheelGeo, materialIndex: 1, translation: [-0.38, 0.78, 0.44] },
    { name: 'Steering_Wheel_Hub', ...wheelHubGeo, materialIndex: 2, translation: [-0.38, 0.78, 0.45] },
    { name: 'Center_Console', ...consoleGeo, materialIndex: 1, translation: [0, 0.44, 0.08] },
    { name: 'Infotainment_Screen', ...infotainmentGeo, materialIndex: 3, translation: [0, 0.72, 0.62] },
    { name: 'Front_Seats_Driver_Base', ...seatBaseGeo, materialIndex: 0, translation: [-0.38, 0.34, 0.05] },
    { name: 'Front_Seats_Driver_Back', ...seatBackGeo, materialIndex: 0, translation: [-0.38, 0.68, -0.18] },
    { name: 'Front_Seats_Passenger_Base', ...seatBaseGeo, materialIndex: 0, translation: [0.38, 0.34, 0.05] },
    { name: 'Front_Seats_Passenger_Back', ...seatBackGeo, materialIndex: 0, translation: [0.38, 0.68, -0.18] },
    { name: 'Rear_Seats_Bench', ...rearBenchGeo, materialIndex: 0, translation: [0, 0.36, -0.78] },
    { name: 'Rear_Seats_Backrest', ...rearBackGeo, materialIndex: 0, translation: [0, 0.68, -1.02] },
  ];

  return buildGlbBuffer(meshes, materials);
}

export function ensureSeededGlbModels(modelsDir: string) {
  fs.mkdirSync(modelsDir, { recursive: true });

  const specs: Array<{ filename: string; builder: () => Buffer }> = [
    { filename: 'aston-dbs-exterior.glb', builder: () => generateExteriorCarGlb([0.07, 0.075, 0.085, 1], 0.45, 0.38) },
    { filename: 'aston-vantage-exterior.glb', builder: () => generateExteriorCarGlb([0.72, 0.74, 0.77, 1], 0.92, 0.18) },
    { filename: 'ferrari-roma-exterior.glb', builder: () => generateExteriorCarGlb([0.72, 0.06, 0.09, 1], 0.85, 0.16) },
    { filename: 'porsche-taycan-exterior.glb', builder: () => generateExteriorCarGlb([0.88, 0.89, 0.91, 1], 0.75, 0.20) },
    { filename: 'cockpit-sport-interior.glb', builder: () => generateInteriorCockpitGlb([0.85, 0.12, 0.14, 1]) },
    { filename: 'cockpit-gt-interior.glb', builder: () => generateInteriorCockpitGlb([0.75, 0.78, 0.85, 1]) },
  ];

  const sizes: Record<string, number> = {};
  for (const spec of specs) {
    const outPath = path.join(modelsDir, spec.filename);
    if (!fs.existsSync(outPath)) {
      const buf = spec.builder();
      fs.writeFileSync(outPath, buf);
      sizes[spec.filename] = buf.length;
    } else {
      sizes[spec.filename] = fs.statSync(outPath).size;
    }
  }
  return sizes;
}
