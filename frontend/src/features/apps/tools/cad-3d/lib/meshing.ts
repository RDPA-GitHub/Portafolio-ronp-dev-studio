import type { Vec3 } from './model';

/*
 * De malla indexada (vértices compartidos) a datos de render, sin dependencias:
 *   - normales «con pliegue»: suaves en superficies curvas y vivas en aristas de más de 30°,
 *     el aspecto nítido de un CAD (y sin el facetado de las normales planas);
 *   - aristas de contorno (ángulo > 20°) como segmentos para dibujar encima;
 *   - propiedades físicas por descomposición en tetraedros (centro de masa, caja).
 */

const CREASE_COS = Math.cos((30 * Math.PI) / 180);
const EDGE_COS = Math.cos((20 * Math.PI) / 180);
const SEAM_COS = Math.cos((1 * Math.PI) / 180);

export interface RenderData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly edges: Float32Array;
}

export interface PartStats {
  readonly volume: number;
  readonly area: number;
  readonly bbox: { readonly min: Vec3; readonly max: Vec3 } | null;
  readonly centroid: Vec3 | null;
  readonly triangles: number;
  readonly genus: number;
}

function faceNormals(verts: ArrayLike<number>, stride: number, tris: ArrayLike<number>): Float32Array {
  const triCount = tris.length / 3;
  const out = new Float32Array(triCount * 4); // nx, ny, nz, área
  for (let t = 0; t < triCount; t++) {
    const a = tris[t * 3]! * stride;
    const b = tris[t * 3 + 1]! * stride;
    const c = tris[t * 3 + 2]! * stride;
    const ux = verts[b]! - verts[a]!;
    const uy = verts[b + 1]! - verts[a + 1]!;
    const uz = verts[b + 2]! - verts[a + 2]!;
    const vx = verts[c]! - verts[a]!;
    const vy = verts[c + 1]! - verts[a + 1]!;
    const vz = verts[c + 2]! - verts[a + 2]!;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len > 0) {
      nx /= len;
      ny /= len;
      nz /= len;
    }
    out[t * 4] = nx;
    out[t * 4 + 1] = ny;
    out[t * 4 + 2] = nz;
    out[t * 4 + 3] = len / 2;
  }
  return out;
}

export function buildRenderData(
  verts: ArrayLike<number>,
  stride: number,
  tris: ArrayLike<number>,
  /** Operación de cada triángulo: también se dibuja la línea donde un redondeo se encuentra con la cara. */
  owner?: ArrayLike<number>,
): RenderData {
  const triCount = tris.length / 3;
  const vertCount = verts.length / stride;
  const fn = faceNormals(verts, stride, tris);

  // Adyacencia vértice → triángulos (CSR).
  const degree = new Uint32Array(vertCount + 1);
  for (let i = 0, n = tris.length; i < n; i++) degree[tris[i]! + 1]!++;
  for (let v = 0; v < vertCount; v++) degree[v + 1]! += degree[v]!;
  const start = degree.slice();
  const adj = new Uint32Array(tris.length);
  for (let i = 0; i < tris.length; i++) adj[start[tris[i]!]!++] = (i / 3) | 0;

  const positions = new Float32Array(triCount * 9);
  const normals = new Float32Array(triCount * 9);
  for (let t = 0; t < triCount; t++) {
    const tnx = fn[t * 4]!;
    const tny = fn[t * 4 + 1]!;
    const tnz = fn[t * 4 + 2]!;
    for (let k = 0; k < 3; k++) {
      const v = tris[t * 3 + k]!;
      const o = t * 9 + k * 3;
      positions[o] = verts[v * stride]!;
      positions[o + 1] = verts[v * stride + 1]!;
      positions[o + 2] = verts[v * stride + 2]!;
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (let j = degree[v]!; j < degree[v + 1]!; j++) {
        const u = adj[j]!;
        const ux = fn[u * 4]!;
        const uy = fn[u * 4 + 1]!;
        const uz = fn[u * 4 + 2]!;
        if (ux * tnx + uy * tny + uz * tnz < CREASE_COS) continue;
        const w = fn[u * 4 + 3]!;
        sx += ux * w;
        sy += uy * w;
        sz += uz * w;
      }
      const len = Math.hypot(sx, sy, sz);
      if (len > 0) {
        normals[o] = sx / len;
        normals[o + 1] = sy / len;
        normals[o + 2] = sz / len;
      } else {
        normals[o] = tnx;
        normals[o + 1] = tny;
        normals[o + 2] = tnz;
      }
    }
  }

  // Aristas vivas: cada arista compartida por dos triángulos cuyo ángulo supera el umbral.
  const firstTri = new Map<number, number>();
  const edges: number[] = [];
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const a = tris[t * 3 + k]!;
      const b = tris[t * 3 + ((k + 1) % 3)]!;
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = lo * vertCount + hi;
      const other = firstTri.get(key);
      if (other === undefined) {
        firstTri.set(key, t);
        continue;
      }
      firstTri.delete(key);
      const dot =
        fn[t * 4]! * fn[other * 4]! +
        fn[t * 4 + 1]! * fn[other * 4 + 1]! +
        fn[t * 4 + 2]! * fn[other * 4 + 2]!;
      if (dot < EDGE_COS || (owner && dot < SEAM_COS && owner[t] !== owner[other])) {
        edges.push(verts[lo * stride]!, verts[lo * stride + 1]!, verts[lo * stride + 2]!);
        edges.push(verts[hi * stride]!, verts[hi * stride + 1]!, verts[hi * stride + 2]!);
      }
    }
  }
  return { positions, normals, edges: new Float32Array(edges) };
}

/** Caja, centro de masa (densidad uniforme) y número de triángulos. */
export function meshStats(verts: ArrayLike<number>, stride: number, tris: ArrayLike<number>): PartStats {
  const triCount = tris.length / 3;
  if (!triCount) return { volume: 0, area: 0, bbox: null, centroid: null, triangles: 0, genus: 0 };
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < verts.length; i += stride)
    for (let k = 0; k < 3; k++) {
      const v = verts[i + k]!;
      if (v < min[k]!) min[k] = v;
      if (v > max[k]!) max[k] = v;
    }
  let vol = 0;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let area = 0;
  for (let t = 0; t < triCount; t++) {
    const a = tris[t * 3]! * stride;
    const b = tris[t * 3 + 1]! * stride;
    const c = tris[t * 3 + 2]! * stride;
    const ax = verts[a]!;
    const ay = verts[a + 1]!;
    const az = verts[a + 2]!;
    const bx = verts[b]!;
    const by = verts[b + 1]!;
    const bz = verts[b + 2]!;
    const qx = verts[c]!;
    const qy = verts[c + 1]!;
    const qz = verts[c + 2]!;
    const v = (ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx)) / 6;
    vol += v;
    cx += v * (ax + bx + qx);
    cy += v * (ay + by + qy);
    cz += v * (az + bz + qz);
    const ux = bx - ax;
    const uy = by - ay;
    const uz = bz - az;
    const wx = qx - ax;
    const wy = qy - ay;
    const wz = qz - az;
    area += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2;
  }
  const centroid: Vec3 | null =
    Math.abs(vol) > 1e-12 ? [cx / (4 * vol), cy / (4 * vol), cz / (4 * vol)] : null;
  return { volume: vol, area, bbox: { min, max }, centroid, triangles: triCount, genus: 0 };
}
