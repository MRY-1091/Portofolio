// Renderable items. Each one owns a DOM slot element (its rectangle in cells) and writes
// glyph and color codes into a frame buffer. Items never touch the canvas directly.

import { GOLD, BLUE, RAMP_FIRST, RAMP_LAST, baseOf, code } from "./palette.js";

const TAU = Math.PI * 2;
const ROTATE_SECONDS = 9; // one full turn to the left
const BOB_SECONDS = 2.6; // one full bob cycle

export class Frame {
  constructor(n) {
    this.ch = new Uint8Array(n);
    this.col = new Uint8Array(n);
  }
  clear() {
    this.ch.fill(0);
    this.col.fill(0);
  }
}

export class PortraitItem {
  constructor(el, portrait) {
    this.el = el;
    this.portrait = portrait;
    this.rect = null; // cell rectangle of the drawn art, read by the glitch system
  }
  draw(stage, frame) {
    this.rect = null;
    const rect = stage.cellRect(this.el);
    if (rect.w < 8 || rect.h < 4) return;
    const L = this.portrait.layout(rect);
    this.rect = { x: L.x, y: L.y, w: L.w, h: L.h };
    const { cols, rows } = stage;
    for (let y = 0; y < L.h; y++) {
      const gy = L.y + y;
      if (gy < 0 || gy >= rows) continue;
      for (let x = 0; x < L.w; x++) {
        const gx = L.x + x;
        if (gx < 0 || gx >= cols) continue;
        const v = L.ch[y * L.w + x];
        if (!v) continue;
        frame.ch[gy * cols + gx] = v;
        frame.col[gy * cols + gx] = L.col[y * L.w + x];
      }
    }
  }
}

export class ShapeItem {
  constructor(el, shape, { float = false, bob: bobOnly = false, phase = 0 } = {}) {
    this.el = el;
    this.shape = shape;
    this.float = float;
    this.bobOnly = bobOnly; // vertical bob only, theta stays at 0
    this.phase = phase;
    this.hoverEl = el.closest("a, button");
    this.hover = 0;
    this.rect = null; // cell rectangle of the drawn art, read by the glitch system
    this.buf = { ch: new Uint8Array(0), col: new Uint8Array(0) };
  }

  draw(stage, frame, t) {
    this.rect = null;
    const r = stage.cellRect(this.el);
    if (r.w < 2 || r.h < 2) return;
    this.rect = r;
    const n = r.w * r.h;
    if (this.buf.ch.length < n) this.buf = { ch: new Uint8Array(n), col: new Uint8Array(n) };
    const sec = t / 1000;
    let theta = 0, bobAmp = 0, bob = 0;
    if ((this.float || this.bobOnly) && !stage.reducedMotion) {
      if (this.float) theta = -(sec * (TAU / ROTATE_SECONDS) + this.phase);
      bobAmp = Math.min(1.1, r.h * 0.06);
      bob = bobAmp * Math.sin(sec * (TAU / BOB_SECONDS) + this.phase * 1.7);
    }
    this.shape.project(theta, r.w, r.h, bobAmp, bob, this.buf);

    const target = this.hoverEl && this.hoverEl.matches(":hover") ? 1 : 0;
    this.hover += (target - this.hover) * 0.2;
    if (Math.abs(target - this.hover) < 0.01) this.hover = target;
    const h = this.hover;
    const swap = h > 0.4;
    const { cols, rows } = stage;
    const { ch, col } = this.buf;
    for (let ly = 0; ly < r.h; ly++) {
      const gy = r.y + ly;
      if (gy < 0 || gy >= rows) continue;
      // Hover wave: rows slide sideways on a sine, glyph density ripples along x.
      const off = h > 0 ? Math.round(Math.sin(ly * 0.9 - t * 0.008) * 1.6 * h) : 0;
      for (let lx = 0; lx < r.w; lx++) {
        const gx = r.x + lx;
        if (gx < 0 || gx >= cols) continue;
        let sx = lx + off;
        if (sx < 0 || sx >= r.w) continue;
        const k = ly * r.w + sx;
        let g = ch[k];
        if (!g) continue;
        let c = col[k];
        if (h > 0 && g >= RAMP_FIRST && g <= RAMP_LAST) {
          const shift = Math.round(Math.sin(lx * 0.45 + ly * 0.3 - t * 0.007) * h);
          g = Math.min(RAMP_LAST, Math.max(RAMP_FIRST, g + shift));
        }
        if (swap) {
          const b = baseOf(c);
          if (b === GOLD) c = code(BLUE);
          else if (b === BLUE) c = code(GOLD);
        }
        frame.ch[gy * cols + gx] = g;
        frame.col[gy * cols + gx] = c;
      }
    }
  }
}
