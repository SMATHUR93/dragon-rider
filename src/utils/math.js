export const normalize = (v, vmin, vmax, tmin, tmax) =>
  tmin + Math.max(Math.min((v - vmin) / (vmax - vmin), 1), 0) * (tmax - tmin);

// Build a quad (two triangles) from 4 corners using fan triangulation.
export function makeQuad(a, b, c, d) {
  return [
    a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2],
    a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2],
  ];
}

// Apply dy/dz offsets to ALL buffer slots sharing the same XYZ as seed indices.
export function shapeGeo(geo, seedOffsets) {
  const pos = geo.attributes.position;
  const deltaMap = new Map();
  seedOffsets.forEach(([si, , dy, dz]) => {
    const key = `${pos.getX(si).toFixed(2)},${pos.getY(si).toFixed(2)},${pos.getZ(si).toFixed(2)}`;
    deltaMap.set(key, [dy, dz]);
  });
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(2)},${pos.getY(i).toFixed(2)},${pos.getZ(i).toFixed(2)}`;
    if (deltaMap.has(key)) {
      const [dy, dz] = deltaMap.get(key);
      pos.setY(i, pos.getY(i) + dy);
      pos.setZ(i, pos.getZ(i) + dz);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// Mulberry32 — fast, good-quality 32-bit seeded PRNG. Returns next float in [0,1).
export function makePRNG(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
