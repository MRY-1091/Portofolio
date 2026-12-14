// Image to ASCII sampling for the HOME portrait.
//
// Pipeline per layout: crop to the opaque bounding box, area average down to one pixel per cell,
// read RGBA, drop cells with A < 20, compute L = 0.299R + 0.587G + 0.114B, stretch L between the
// 2nd and 98th percentile, then map linearly to the density ramp (@ 0 & % # 1 / * = + : - .).
// Dark contours (hair, eyes, shadows) use sparse glyphs (+ = : -, roughly 5 to 25 percent ink)
// in Charcoal Black. Everything else is Off-White.

import { OFF, CHAR, RAMP, RAMP_FIRST, code, glyphForDensity } from "./palette.js";

const ALPHA_CUT = 20;
const DARK = 0.2;
const GAMMA = 0.8;
const LOCAL_GAIN = 3.6;
const LOCAL_MIX = 0.9;
const DARK_GLYPHS = [RAMP.indexOf("+"), RAMP.indexOf("="), RAMP.indexOf(":"), RAMP.indexOf("-")].map((i) => i + RAMP_FIRST);

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function downscale(src, sx, sy, sw, sh, tw, th) {
  // Halve repeatedly so the browser averages areas instead of skipping pixels.
  let cur = src;
  let cx = sx, cy = sy, cw = sw, chh = sh;
  while (cw / 2 > tw * 1.5 && chh / 2 > th * 1.5) {
    const nw = Math.round(cw / 2), nh = Math.round(chh / 2);
    const c = canvasOf(nw, nh);
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(cur, cx, cy, cw, chh, 0, 0, nw, nh);
    cur = c; cx = 0; cy = 0; cw = nw; chh = nh;
  }
  const out = canvasOf(tw, th);
  const g = out.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(cur, cx, cy, cw, chh, 0, 0, tw, th);
  return out;
}

export class Portrait {
  constructor(img) {
    this.img = img;
    this.analyze();
    this.cache = null;
  }

  analyze() {
    const { img } = this;
    const scale = Math.min(1, 700 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = canvasOf(w, h);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    const hist = new Uint32Array(256);
    let n = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const a = data[i + 3];
        if (a >= ALPHA_CUT) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        if (a >= 128) {
          const L = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          hist[Math.min(255, Math.round(L))]++;
          n++;
        }
      }
    }
    const pct = (p) => {
      let acc = 0;
      for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= n * p) return i / 255; }
      return 1;
    };
    this.lo = pct(0.02);
    this.hi = Math.max(this.lo + 0.2, pct(0.96));
    const inv = 1 / scale;
    this.box = {
      x: Math.floor(x0 * inv), y: Math.floor(y0 * inv),
      w: Math.ceil((x1 - x0 + 1) * inv), h: Math.ceil((y1 - y0 + 1) * inv)
    };
  }

  // rect is in cells: {x, y, w, h}. Anchors the portrait to the bottom right corner of the rect.
  layout(rect) {
    const key = `${rect.x},${rect.y},${rect.w},${rect.h}`;
    if (this.cache && this.cache.key === key) return this.cache;
    const { box } = this;
    // One cell is twice as tall as wide, so image width in cells = (w / h) * rows * 2.
    let th = rect.h;
    let tw = Math.round((box.w / box.h) * th * 2);
    if (tw > rect.w) {
      tw = rect.w;
      th = Math.round((tw / 2) * (box.h / box.w));
    }
    tw = Math.max(8, tw);
    th = Math.max(4, th);
    const sampled = downscale(this.img, box.x, box.y, box.w, box.h, tw, th);
    const px = sampled.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, tw, th).data;
    const n = tw * th;
    const ch = new Uint8Array(n);
    const col = new Uint8Array(n);
    const span = this.hi - this.lo;

    // Luminance per cell, then a global stretch. Transparent cells take the mean opaque value
    // so they do not distort the local statistics.
    const L = new Float32Array(n);
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) {
      if (px[i * 4 + 3] < ALPHA_CUT) continue;
      L[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
      sum += L[i]; cnt++;
    }
    const mean = cnt ? sum / cnt : 0.5;
    for (let i = 0; i < n; i++) if (px[i * 4 + 3] < ALPHA_CUT) L[i] = mean;

    // Local mean and standard deviation (box window) via integral images.
    const r = Math.max(2, Math.round(th / 12));
    const S1 = new Float64Array((tw + 1) * (th + 1));
    const S2 = new Float64Array((tw + 1) * (th + 1));
    for (let y = 0; y < th; y++) {
      let r1 = 0, r2 = 0;
      for (let x = 0; x < tw; x++) {
        const l = L[y * tw + x];
        r1 += l; r2 += l * l;
        S1[(y + 1) * (tw + 1) + x + 1] = S1[y * (tw + 1) + x + 1] + r1;
        S2[(y + 1) * (tw + 1) + x + 1] = S2[y * (tw + 1) + x + 1] + r2;
      }
    }
    const win = (S, x, y) => {
      const x0 = Math.max(0, x - r), x1 = Math.min(tw, x + r + 1);
      const y0 = Math.max(0, y - r), y1 = Math.min(th, y + r + 1);
      const area = (x1 - x0) * (y1 - y0);
      return (S[y1 * (tw + 1) + x1] - S[y0 * (tw + 1) + x1] - S[y1 * (tw + 1) + x0] + S[y0 * (tw + 1) + x0]) / area;
    };

    for (let i = 0; i < n; i++) {
      const a = px[i * 4 + 3];
      if (a < ALPHA_CUT) continue;
      const x = i % tw, y = (i / tw) | 0;
      const g = Math.min(1, Math.max(0, (L[i] - this.lo) / span));
      const m = win(S1, x, y);
      const sd = Math.sqrt(Math.max(win(S2, x, y) - m * m, 1e-4));
      const loc = 1 / (1 + Math.exp(-LOCAL_GAIN * (L[i] - m) / (sd + 0.04)));
      // Local contrast is applied in proportion to brightness, so dark hair stays dark
      // while skin tones separate into features.
      const lifted = g + LOCAL_MIX * (loc - 0.5) * Math.min(1, g * 3);
      const v = Math.pow(Math.min(1, Math.max(0, lifted)), GAMMA);
      if (v < DARK) {
        const k = v / DARK;
        ch[i] = DARK_GLYPHS[Math.min(3, Math.floor(k * 4))];
        col[i] = code(CHAR);
      } else {
        const t = (v - DARK) / (1 - DARK);
        ch[i] = glyphForDensity(t, i);
        col[i] = code(OFF);
      }
    }
    this.cache = {
      key, w: tw, h: th,
      x: rect.x + rect.w - tw,
      y: rect.y + rect.h - th,
      ch, col
    };
    return this.cache;
  }
}
