// Shape library. Every shape is computed from math: signed distance fields for the controller,
// heart equation and social icons, and image sampling plus flood fill for the university emblem.
// Nothing here is a pre-baked text block.

import { OFF, GOLD, BLUE } from "./palette.js";
import { buildShape } from "./shape3d.js";

const len = Math.hypot;
const sdCircle = (x, y, r) => len(x, y) - r;
const sdBox = (x, y, hx, hy) => {
  const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy;
  return len(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
};
const sdRound = (x, y, hx, hy, r) => sdBox(x, y, hx - r, hy - r) - r;
const sdSeg = (x, y, ax, ay, bx, by, r) => {
  const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return len(pax - bax * h, pay - bay * h) - r;
};
const inTri = (x, y, ax, ay, bx, by, cx, cy) => {
  const s = (px, py, qx, qy) => (x - qx) * (py - qy) - (px - qx) * (y - qy);
  const d1 = s(ax, ay, bx, by), d2 = s(bx, by, cx, cy), d3 = s(cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
const px = (c, d) => ({ c, d });

// Controller, model 96 x 64, extruded.
function controller() {
  const W = 96, H = 64;
  return buildShape({
    W, H, T: 7, rim: 0.95,
    sample(x, y) {
      const X = x + 0.5 - W / 2, Y = y + 0.5 - H / 2;
      const main = sdRound(X, Y + 3, 31, 14, 10);
      const gl = sdSeg(X, Y, -29, 2, -35, 19, 13);
      const gr = sdSeg(X, Y, 29, 2, 35, 19, 13);
      const bl = sdRound(X + 22, Y + 20, 11, 3, 2.5);
      const br = sdRound(X - 22, Y + 20, 11, 3, 2.5);
      if (Math.min(main, gl, gr, bl, br) >= 0) return null;
      if (bl < 0 || br < 0) return px(OFF, 0.9);
      if (sdBox(X + 24, Y + 3, 10, 3.4) < 0 || sdBox(X + 24, Y + 3, 3.4, 10) < 0) return px(OFF, 1);
      for (const [dx, dy] of [[-7.5, 0], [7.5, 0], [0, -7.5], [0, 7.5]]) {
        if (sdCircle(X - 24 - dx, Y + 3 - dy, 3.6) < 0) return px(BLUE, 1);
      }
      for (const sx of [-10, 10]) {
        const r = len(X - sx, Y - 3);
        if (r < 6.5) return r > 3.8 ? px(OFF, 0.95) : px(BLUE, 0.7);
      }
      if (sdBox(Math.abs(X) - 5, Y + 9, 2.4, 1.4) < 0) return px(OFF, 0.9);
      return px(GOLD, 0.5 + 0.22 * Math.max(-1, Math.min(1, -Y / 18)));
    }
  });
}

// Pixel heart from the implicit curve (x^2 + y^2 - 1)^3 - x^2 y^3 <= 0, quantized to 4 px blocks.
function love() {
  const W = 64, H = 64, B = 4;
  return buildShape({
    W, H, T: 6, rim: 0.95,
    sample(x, y) {
      // Classic heart curve x^2 + (y - sqrt|x|)^2 <= 1, sampled on 4 px blocks.
      const bx = Math.floor(x / B) * B + B / 2, by = Math.floor(y / B) * B + B / 2;
      const X = (bx - W / 2) / 23.5;
      const Y = -(by - H / 2) / 23.5 + 0.285;
      const q = Y - Math.sqrt(Math.abs(X));
      if (X * X + q * q > 1) return null;
      if ((X + 0.5) ** 2 + (Y - 0.85) ** 2 < 0.05) return px(OFF, 1);
      if (Y < -0.2 && X > 0.05) return px(BLUE, 0.7);
      return px(GOLD, 0.62);
    }
  });
}

// Five pointed star, model 72 x 72, extruded. Gold body, blue center, off-white highlight on the top arm.
function star() {
  const W = 72, H = 72, R = 33, r = 13.2;
  const cx = 36, cy = 36 + (R * (1 - Math.cos(Math.PI / 5))) / 2;
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rad = k % 2 ? r : R;
    pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  return buildShape({
    W, H, T: 4, rim: 0.95,
    sample(x, y) {
      const X = x + 0.5, Y = y + 0.5;
      if (!inside(X, Y)) return null;
      if (len(X - cx, Y - cy) < 7) return px(BLUE, 0.8);
      if (X < cx && Y < cy - r) return px(OFF, 0.9);
      return px(GOLD, 0.62);
    }
  });
}

// Social icons, flat, model 64 x 64. u and v run from -1 to 1.
function social(fn) {
  const W = 64, H = 64;
  return buildShape({
    W, H, T: 0,
    sample(x, y) { return fn((x + 0.5) / 32 - 1, (y + 0.5) / 32 - 1); }
  });
}

const FRAME = 0.17;

function instagram() {
  return social((u, v) => {
    const f = sdRound(u, v, 0.84, 0.84, 0.3);
    if (Math.abs(f + FRAME / 2) < FRAME / 2) return px(GOLD, 1);
    if (f > 0) return null;
    if (Math.abs(sdCircle(u, v, 0.4)) < 0.13) return px(OFF, 1);
    if (sdCircle(u - 0.55, v + 0.55, 0.13) < 0) return px(OFF, 1);
    return null;
  });
}

function linkedin() {
  return social((u, v) => {
    const f = sdRound(u, v, 0.84, 0.84, 0.18);
    if (Math.abs(f + FRAME / 2) < FRAME / 2) return px(GOLD, 1);
    if (f > 0) return null;
    const dot = sdCircle(u + 0.42, v + 0.4, 0.13) < 0;
    const stemI = sdBox(u + 0.42, v - 0.2, 0.11, 0.33) < 0;
    const stemN = sdBox(u + 0.04, v - 0.2, 0.11, 0.33) < 0;
    const r = len(u - 0.2, v - 0.14);
    const arch = v < 0.14 && r < 0.3 && r > 0.1;
    const stemR = sdBox(u - 0.4, v - 0.28, 0.1, 0.25) < 0;
    if (dot || stemI || stemN || arch || stemR) return px(OFF, 1);
    return null;
  });
}

function github() {
  return social((u, v) => {
    const r = len(u, v);
    if (Math.abs(r - 0.84) < 0.09) return px(GOLD, 1);
    if (r > 0.9) return null;
    const eye = sdCircle(Math.abs(u) - 0.2, v + 0.04, 0.08) < 0;
    if (eye && ((u / 0.5) ** 2 + ((v + 0.08) / 0.42) ** 2) < 1) return px(BLUE, 0.25);
    const head = (u / 0.5) ** 2 + ((v + 0.08) / 0.42) ** 2 < 1;
    const ears = inTri(Math.abs(u), v, 0.46, -0.16, 0.46, -0.6, 0.1, -0.36);
    const body = (u / 0.36) ** 2 + ((v - 0.42) / 0.3) ** 2 < 1;
    if (head || ears || body) return px(OFF, 0.95);
    return null;
  });
}

function email() {
  return social((u, v) => {
    const f = sdRound(u, v, 0.88, 0.62, 0.12);
    if (Math.abs(f + FRAME / 2) < FRAME / 2) return px(GOLD, 1);
    if (f > 0) return null;
    if (sdSeg(Math.abs(u), v, 0.78, -0.42, 0, 0.18, 0.12) < 0) return px(OFF, 1);
    return null;
  });
}

// University emblem from the logo image. Exterior white is flood filled away; interior white
// (letters, starburst) stays. Color class and density come from hue, saturation and brightness.
function emblem(img, W, T) {
  const H = Math.round((W * img.naturalHeight) / img.naturalWidth);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, W, H);
  const data = g.getImageData(0, 0, W, H).data;
  const white = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 222;
  const outside = new Uint8Array(W * H);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    if (outside[i] || !white(i)) return;
    outside[i] = 1; queue.push(i);
  };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (queue.length) {
    const i = queue.pop(), x = i % W, y = (i / W) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return buildShape({
    W, H, T,
    sample(x, y) {
      const i = y * W + x;
      if (outside[i]) return null;
      const r = data[i * 4], gr = data[i * 4 + 1], b = data[i * 4 + 2];
      const max = Math.max(r, gr, b), min = Math.min(r, gr, b);
      const v = max / 255, s = max ? (max - min) / max : 0;
      // Navy outline of the logo becomes a dense Blue contour; pure black stays near empty.
      if (v < 0.4 && b > r + 18 && b > gr + 18) return px(BLUE, 0.95);
      if (v < 0.34) return px(OFF, 0.3);
      if (s < 0.24 && v > 0.6) return px(OFF, 1);
      let h;
      const d = max - min || 1;
      if (max === r) h = ((gr - b) / d) % 6;
      else if (max === gr) h = (b - r) / d + 2;
      else h = (r - gr) / d + 4;
      h = (h * 60 + 360) % 360;
      if (h > 180 && h < 280) return px(BLUE, 0.42 + 0.2 * v);
      // Yellow petals are dense; the orange sun rays are sparse so the rosette reads clearly.
      return px(GOLD, h < 46 ? 0.34 : 0.7);
    }
  });
}

export function createShapeLibrary(emblemImg) {
  const cache = new Map();
  const make = {
    controller,
    love,
    star,
    instagram,
    linkedin,
    github,
    email,
    emblem: () => emblem(emblemImg, 176, 7),
    unsri: () => emblem(emblemImg, 84, 6)
  };
  return {
    get(name) {
      if (!cache.has(name)) {
        if (!make[name]) throw new Error(`Unknown shape: ${name}`);
        cache.set(name, make[name]());
      }
      return cache.get(name);
    }
  };
}
