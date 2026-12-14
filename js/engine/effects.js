// Frame effects: micro glitch, ambient grid noise, click shockwaves, radial scramble transition.

import {
  GLYPHS, SCRAMBLE_FIRST, RAMP_FIRST, RAMP_LAST, DOT, OFF, HACKER, code, hash
} from "./palette.js";

const SCRAMBLE_COUNT = GLYPHS.length - SCRAMBLE_FIRST;
const scrambleGlyph = (seed) => SCRAMBLE_FIRST + (hash(seed) % SCRAMBLE_COUNT);

// TV and hacker signal glitches, run independently for every ASCII visual (a region of cells).
// Three kinds of event, all brief and all reverting to the true frame on their own:
//   flicker  a few cells step to a neighbouring density glyph, a hacker glyph, or slide one cell
//   scan     a band of 1 to 3 rows slides sideways by 1 to 3 cells (horizontal scanline shift)
//   chroma   a band of rows flashes to the theme chroma color with a one cell ghost beside it
// Cells never leave their region by more than a few columns, so silhouettes stay readable.
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class Glitch {
  constructor() {
    this.states = new Map();
  }

  stateFor(key, t) {
    let s = this.states.get(key);
    if (!s) {
      s = {
        flicks: [],
        nextFlick: t + rand(100, 500),
        scan: null,
        nextScan: t + rand(500, 2400),
        chroma: null,
        nextChroma: t + rand(1500, 4500)
      };
      this.states.set(key, s);
    }
    return s;
  }

  // regions: [{ key, x, y, w, h }] in cells. chroma: [mainBase, ghostBase].
  apply(frame, cols, rows, t, regions, chroma) {
    for (const r of regions) {
      const x0 = clamp(r.x, 0, cols), x1 = clamp(r.x + r.w, 0, cols);
      const y0 = clamp(r.y, 0, rows), y1 = clamp(r.y + r.h, 0, rows);
      if (x1 - x0 < 4 || y1 - y0 < 3) continue;
      const s = this.stateFor(r.key, t);
      this.flicker(frame, cols, s, t, x0, x1, y0, y1);
      this.scan(frame, cols, s, t, x0, x1, y0, y1);
      this.chromatic(frame, cols, s, t, x0, x1, y0, y1, chroma);
    }
  }

  flicker(frame, cols, s, t, x0, x1, y0, y1) {
    const { ch, col } = frame;
    if (t >= s.nextFlick) {
      s.nextFlick = t + rand(120, 320);
      const count = Math.max(2, Math.round((x1 - x0) * (y1 - y0) * rand(0.004, 0.012)));
      for (let k = 0; k < count; k++) {
        const x = x0 + ((Math.random() * (x1 - x0)) | 0);
        const y = y0 + ((Math.random() * (y1 - y0)) | 0);
        const i = y * cols + x;
        if (!ch[i]) continue;
        const roll = Math.random();
        s.flicks.push({
          i, x,
          mode: roll < 0.5 ? 0 : roll < 0.8 ? 1 : 2,
          step: pick([-2, -1, 1, 2]),
          dir: pick([-1, 1]),
          glyph: pick(HACKER),
          until: t + rand(45, 140)
        });
      }
    }
    s.flicks = s.flicks.filter((e) => e.until > t);
    for (const e of s.flicks) {
      const g = ch[e.i];
      if (!g) continue;
      if (e.mode === 2) {
        const nx = e.x + e.dir;
        const j = e.i + e.dir;
        if (nx < 0 || nx >= cols || ch[j]) continue;
        ch[j] = g; col[j] = col[e.i];
        ch[e.i] = 0; col[e.i] = 0;
      } else if (e.mode === 1) {
        ch[e.i] = e.glyph;
      } else if (g >= RAMP_FIRST && g <= RAMP_LAST) {
        ch[e.i] = clamp(g + e.step, RAMP_FIRST, RAMP_LAST);
      }
    }
  }

  scan(frame, cols, s, t, x0, x1, y0, y1) {
    if (!s.scan && t >= s.nextScan) {
      s.nextScan = t + rand(1100, 3300);
      const h = 1 + ((Math.random() * 3) | 0);
      s.scan = {
        y: y0 + ((Math.random() * Math.max(1, y1 - y0 - h)) | 0),
        h,
        dx: pick([-1, 1]) * (1 + ((Math.random() * 3) | 0)),
        until: t + rand(70, 160)
      };
    }
    if (!s.scan) return;
    if (t >= s.scan.until) { s.scan = null; return; }
    const { ch, col } = frame;
    const { y, h, dx } = s.scan;
    const w = x1 - x0;
    const tmpCh = new Uint8Array(w), tmpCol = new Uint8Array(w);
    for (let yy = y; yy < Math.min(y1, y + h); yy++) {
      const base = yy * cols;
      for (let x = 0; x < w; x++) { tmpCh[x] = ch[base + x0 + x]; tmpCol[x] = col[base + x0 + x]; }
      for (let x = 0; x < w; x++) { ch[base + x0 + x] = 0; col[base + x0 + x] = 0; }
      for (let x = 0; x < w; x++) {
        if (!tmpCh[x]) continue;
        const nx = x0 + x + dx;
        if (nx < 0 || nx >= cols) continue;
        ch[base + nx] = tmpCh[x];
        col[base + nx] = tmpCol[x];
      }
    }
  }

  chromatic(frame, cols, s, t, x0, x1, y0, y1, chroma) {
    if (!s.chroma && t >= s.nextChroma) {
      s.nextChroma = t + rand(2400, 6000);
      const h = 2 + ((Math.random() * 4) | 0);
      s.chroma = {
        y: y0 + ((Math.random() * Math.max(1, y1 - y0 - h)) | 0),
        h,
        gdir: pick([-1, 1]),
        until: t + rand(60, 130)
      };
    }
    if (!s.chroma) return;
    if (t >= s.chroma.until) { s.chroma = null; return; }
    const { ch, col } = frame;
    const { y, h, gdir } = s.chroma;
    const w = x1 - x0;
    const snap = new Uint8Array(w);
    for (let yy = y; yy < Math.min(y1, y + h); yy++) {
      const base = yy * cols;
      for (let x = 0; x < w; x++) snap[x] = ch[base + x0 + x];
      for (let x = 0; x < w; x++) {
        if (!snap[x]) continue;
        col[base + x0 + x] = code(chroma[0]);
        const gx = x + gdir;
        if (gx >= 0 && gx < w && !snap[gx] && !ch[base + x0 + gx]) {
          ch[base + x0 + gx] = snap[x];
          col[base + x0 + gx] = code(chroma[1], 2);
        }
      }
    }
  }
}

// Random terminal noise on empty cells: single characters that flash in and fade out, plus
// short runs that type across a row. Cells inside the quiet mask (small text) are skipped.
export class Hacker {
  constructor() {
    this.n = 0;
    this.active = [];
    this.nextBurst = 0;
  }

  resize(cols, rows) {
    this.cols = cols; this.rows = rows;
    const n = cols * rows;
    this.n = n;
    this.g = new Uint8Array(n);
    this.base = new Uint8Array(n);
    this.peak = new Uint8Array(n);
    this.t0 = new Float64Array(n);
    this.life = new Float32Array(n);
    this.active = [];
  }

  spawn(i, t0, life, quiet) {
    if (quiet && quiet[i]) return;
    if (!this.g[i]) this.active.push(i);
    this.g[i] = pick(HACKER);
    this.base[i] = Math.random() < 0.14 ? 1 : 0; // mostly off white, sometimes gold
    this.peak[i] = Math.random() < 0.3 ? 1 : 2;
    this.t0[i] = t0;
    this.life[i] = life;
  }

  update(t, quiet) {
    const live = [];
    for (const i of this.active) {
      if (t - this.t0[i] > this.life[i]) this.g[i] = 0;
      else live.push(i);
    }
    this.active = live;
    const target = Math.round(this.n * 0.0032);
    let budget = 3;
    while (this.active.length < target && budget-- > 0) {
      const i = (Math.random() * this.n) | 0;
      if (!this.g[i]) this.spawn(i, t, rand(280, 1200), quiet);
    }
    if (t >= this.nextBurst) {
      this.nextBurst = t + rand(1400, 3600);
      const len = 4 + ((Math.random() * 7) | 0);
      const y = (Math.random() * this.rows) | 0;
      const x = (Math.random() * Math.max(1, this.cols - len)) | 0;
      const life = rand(500, 1000);
      for (let k = 0; k < len; k++) this.spawn(y * this.cols + x + k, t + k * 45, life, quiet);
    }
  }

  // Alpha level for cell i at time t, or -1 when the cell has no noise.
  level(i, t) {
    if (!this.g[i]) return -1;
    const age = t - this.t0[i];
    if (age < 0) return -1;
    const ph = age / this.life[i];
    if (ph > 1) return -1;
    if (ph < 0.1) return 3;
    if (ph < 0.7) return this.peak[i];
    return ph < 0.9 ? 3 : 4;
  }
}

// Low opacity twinkling dots on empty cells.
export class Ambient {
  resize(n) {
    this.on = new Uint8Array(n);
    this.phase = new Float32Array(n);
    this.rate = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const h = hash(i * 2654435761);
      this.on[i] = h % 100 < 34 ? 1 : 0;
      this.phase[i] = ((h >>> 8) % 6283) / 1000;
      this.rate[i] = 0.5 + ((h >>> 20) % 100) / 60;
    }
  }

  // Returns the alpha level (2..4) for cell i, or -1 when the cell stays empty.
  level(i, sec) {
    if (!this.on[i]) return -1;
    const s = 0.5 + 0.5 * Math.sin(sec * this.rate[i] + this.phase[i]);
    return 4 - Math.min(2, Math.floor(s * 3));
  }
}

// Circular ripples that scramble glyphs along their perimeter for 400 ms.
export class Shockwaves {
  constructor() { this.list = []; }
  add(x, y, t) { this.list.push({ x, y, t0: t }); }
  prune(t) { this.list = this.list.filter((w) => t - w.t0 < 400); }
  // Radius and half thickness in css pixels for each active wave.
  rings(t) {
    return this.list.map((w) => ({
      x: w.x, y: w.y,
      r: ((t - w.t0) / 400) * 760,
      half: 34
    }));
  }
}

// Radial scramble: from the origin outward, cells dissolve into random symbols, then
// reassemble as the next page.
export class Transition {
  constructor() { this.active = false; }

  start(t, duration, ox, oy, from, to) {
    this.active = true;
    this.t0 = t;
    this.duration = duration;
    this.ox = ox; this.oy = oy;
    this.from = from; this.to = to;
  }

  progress(t) {
    return Math.min(1, (t - this.t0) / this.duration);
  }

  // Merges the two scene frames into out. Returns false when the transition has finished.
  merge(t, out, fromF, toF, stage, accent) {
    const P = this.progress(t);
    const { cols, rows, cwCss, chCss } = stage;
    const ox = this.ox / cwCss, oy = this.oy / chCss;
    // Normalize distance in pixel space by the farthest corner.
    const far = Math.max(
      Math.hypot(ox * cwCss, oy * chCss),
      Math.hypot((cols - ox) * cwCss, oy * chCss),
      Math.hypot(ox * cwCss, (rows - oy) * chCss),
      Math.hypot((cols - ox) * cwCss, (rows - oy) * chCss)
    );
    const tick = Math.floor(t / 70);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const ddx = (x - ox) * cwCss, ddy = (y - oy) * chCss;
        const d = Math.sqrt(ddx * ddx + ddy * ddy) / far;
        const s = 0.03 + 0.62 * d;
        if (P < s) {
          out.ch[i] = fromF.ch[i]; out.col[i] = fromF.col[i];
        } else if (P < s + 0.32) {
          if (fromF.ch[i] || toF.ch[i]) {
            out.ch[i] = scrambleGlyph(i * 31 + tick * 7919);
            out.col[i] = P < s + 0.1 ? code(accent) : code(OFF, hash(i + tick) % 3 === 0 ? 1 : 0);
          } else {
            out.ch[i] = 0; out.col[i] = 0;
          }
        } else {
          out.ch[i] = toF.ch[i]; out.col[i] = toF.col[i];
        }
      }
    }
    if (P >= 1) this.active = false;
    return this.active;
  }
}

export { scrambleGlyph, DOT };
