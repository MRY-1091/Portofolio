// Point cloud shapes with virtual depth, projected to the character grid every frame.
//
// A shape is built from a 2D sampling function over a W x H model grid, extruded to a thickness
// of 2T (front face, back face, and side points along the silhouette). Each frame the points are
// rotated around the vertical Y axis with
//     x' = x cos(t) - z sin(t)
//     z' = x sin(t) + z cos(t)
// (screen style axes: y down, z away from the viewer, so a decreasing angle t turns the front
// face to the left) and orthographically projected into cells with a z buffer.
// Cells average every point within a small depth window, so edges stay stable while rotating.

import { OFF, GOLD, BLUE, code, glyphForDensity } from "./palette.js";

const BACK_DIM = 0.72;
const SIDE_DIM = 0.88;
const MIN_DENSITY = 0.07;

export function buildShape({ W, H, T = 0, rim = 0, sample }) {
  const cls = new Int8Array(W * H).fill(-1);
  const den = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const s = sample(x, y);
      if (s) { cls[y * W + x] = s.c; den[y * W + x] = s.d; }
    }
  }
  const filled = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cls[y * W + x] >= 0;
  const flat = T <= 0;
  const px = [], py = [], pz = [], pc = [], pd = [];
  const sides = Math.max(2, Math.round((2 * T) / 1.1));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (cls[i] < 0) continue;
      const edge = !(filled(x - 1, y) && filled(x + 1, y) && filled(x, y - 1) && filled(x, y + 1));
      let d = den[i];
      if (edge && rim) d = Math.max(d, rim);
      const mx = x + 0.5 - W / 2;
      const my = y + 0.5 - H / 2;
      px.push(mx); py.push(my); pz.push(flat ? 0 : -T); pc.push(cls[i]); pd.push(d);
      if (flat) continue;
      px.push(mx); py.push(my); pz.push(T); pc.push(cls[i]); pd.push(d * BACK_DIM);
      if (edge) {
        for (let s = 1; s < sides; s++) {
          px.push(mx); py.push(my); pz.push(-T + (2 * T * s) / sides); pc.push(cls[i]); pd.push(d * SIDE_DIM);
        }
      }
    }
  }
  return new Shape(W, H, T, px, py, pz, pc, pd);
}

export class Shape {
  constructor(W, H, T, px, py, pz, pc, pd) {
    this.W = W; this.H = H; this.T = T;
    this.n = px.length;
    this.X = Float32Array.from(px);
    this.Y = Float32Array.from(py);
    this.Z = Float32Array.from(pz);
    this.CL = Uint8Array.from(pc);
    this.D = Float32Array.from(pd);
    this.IDX = new Int32Array(this.n);
    this.ZR = new Float32Array(this.n);
    this.size = 0;
  }

  ensure(cells) {
    if (this.size >= cells) return;
    this.size = cells;
    this.zbuf = new Float32Array(cells);
    this.sum = new Float32Array(cells);
    this.cnt = new Uint16Array(cells);
    this.votes = new Float32Array(cells * 3);
  }

  // Writes glyph and color codes for an rw x rh cell window into out.ch / out.col.
  // theta: rotation in radians. bobAmp: vertical bob amplitude in rows. bob: current offset in rows.
  project(theta, rw, rh, bobAmp, bob, out) {
    const cells = rw * rh;
    this.ensure(cells);
    const { X, Y, Z, CL, D, IDX, ZR, zbuf, sum, cnt, votes, n, W, H, T } = this;
    zbuf.fill(Infinity, 0, cells);
    sum.fill(0, 0, cells);
    cnt.fill(0, 0, cells);
    votes.fill(0, 0, cells * 3);
    const wExt = 2 * Math.hypot(W / 2, T);
    const sy = Math.max(0.01, Math.min((rh - 2 * bobAmp) / H, rw / (2 * wExt)));
    const sx = 2 * sy;
    const cx = rw / 2;
    const cy = rh / 2 + bob;
    const cs = Math.cos(theta), sn = Math.sin(theta);
    for (let i = 0; i < n; i++) {
      const xr = X[i] * cs - Z[i] * sn;
      const zr = X[i] * sn + Z[i] * cs;
      const ix = Math.floor(cx + xr * sx);
      const iy = Math.floor(cy + Y[i] * sy);
      if (ix < 0 || iy < 0 || ix >= rw || iy >= rh) { IDX[i] = -1; continue; }
      const k = iy * rw + ix;
      IDX[i] = k;
      ZR[i] = zr;
      if (zr < zbuf[k]) zbuf[k] = zr;
    }
    const eps = 1 + (1.5 * Math.abs(sn)) / sx;
    for (let i = 0; i < n; i++) {
      const k = IDX[i];
      if (k < 0 || ZR[i] > zbuf[k] + eps) continue;
      sum[k] += D[i];
      cnt[k]++;
      votes[k * 3 + CL[i]] += D[i];
    }
    const nominal = (1 / (sx * sy)) * 0.8;
    const { ch, col } = out;
    for (let k = 0; k < cells; k++) {
      const c = cnt[k];
      if (!c) { ch[k] = 0; col[k] = 0; continue; }
      const cov = Math.min(1, c / nominal);
      const d = (sum[k] / c) * cov;
      if (d < MIN_DENSITY) { ch[k] = 0; col[k] = 0; continue; }
      ch[k] = glyphForDensity(d, k);
      const v0 = votes[k * 3], v1 = votes[k * 3 + 1], v2 = votes[k * 3 + 2];
      col[k] = code(v1 >= v0 && v1 >= v2 ? GOLD : v2 >= v0 ? BLUE : OFF);
    }
  }
}
