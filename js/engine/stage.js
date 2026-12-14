// Stage: owns the grid, composes the active page into frames, runs effects and draws.

import { Renderer } from "./renderer.js";
import { Frame, PortraitItem, ShapeItem } from "./items.js";
import { Glitch, Ambient, Hacker, Shockwaves, Transition, scrambleGlyph } from "./effects.js";
import { DOT, OFF, THEMES, code, hash } from "./palette.js";

const TRANSITION_MS = 800;
const CURSOR_RADIUS = 120; // css px
const CURSOR_PUSH = 16; // css px at the center of the radius
// Small text blocks. Hacker noise stays out of these so copy remains easy to read.
const QUIET_SELECTOR = ".bio, .skills, .exp, .label, .card-title, .card-desc, .card-cta, .subtitle, .contact-label, .contact-handle, .poster-roles, .scroll-cue";

export class Stage {
  constructor({ canvas, pages, portrait, shapes }) {
    this.pages = pages; // [{ id, el }]
    this.portrait = portrait;
    this.shapes = shapes;
    this.renderer = new Renderer(canvas);
    this.glitch = new Glitch();
    this.ambient = new Ambient();
    this.hacker = new Hacker();
    this.shock = new Shockwaves();
    this.transition = new Transition();
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.current = 0;
    this.items = pages.map((p) => this.collect(p.el));
    this.pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999 };
    this.lastPointer = null;
    this.resize();
  }

  collect(el) {
    const items = [];
    let n = 0;
    for (const slot of el.querySelectorAll("[data-slot]")) {
      if (slot.dataset.slot === "portrait") {
        items.push(new PortraitItem(slot, this.portrait));
      } else {
        items.push(new ShapeItem(slot, this.shapes.get(slot.dataset.shape), {
          float: slot.hasAttribute("data-float"),
          bob: slot.hasAttribute("data-bob"),
          phase: (n++) * 1.1
        }));
      }
    }
    return items;
  }

  resize() {
    this.renderer.resize();
    this.renderer.setup();
    const r = this.renderer;
    this.cols = r.cols; this.rows = r.rows;
    this.cwCss = r.cwCss; this.chCss = r.chCss;
    const n = this.cols * this.rows;
    this.frame = new Frame(n);
    this.frameTo = new Frame(n);
    this.merged = new Frame(n);
    this.ambient.resize(n);
    this.hacker.resize(this.cols, this.rows);
    this.buildQuiet();
    this.portrait.cache = null;
  }

  // One mask per page marking the cells covered by small text, plus the navigation bar.
  buildQuiet() {
    const { cols, rows, cwCss, chCss } = this;
    const nav = document.getElementById("nav");
    this.quiet = this.pages.map((p) => {
      const mask = new Uint8Array(cols * rows);
      const els = [...p.el.querySelectorAll(QUIET_SELECTOR)];
      if (nav) els.push(nav);
      for (const el of els) {
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        const x0 = Math.max(0, Math.floor(b.left / cwCss) - 1), x1 = Math.min(cols - 1, Math.ceil(b.right / cwCss) + 1);
        const y0 = Math.max(0, Math.floor(b.top / chCss) - 1), y1 = Math.min(rows - 1, Math.ceil(b.bottom / chCss) + 1);
        for (let y = y0; y <= y1; y++) mask.fill(1, y * cols + x0, y * cols + x1 + 1);
      }
      return mask;
    });
  }

  cellRect(el) {
    const b = el.getBoundingClientRect();
    return {
      x: Math.round(b.left / this.cwCss),
      y: Math.round(b.top / this.chCss),
      w: Math.round(b.width / this.cwCss),
      h: Math.round(b.height / this.chCss)
    };
  }

  compose(pageIdx, frame, t) {
    frame.clear();
    for (const item of this.items[pageIdx]) item.draw(this, frame, t);
  }

  go(index, originX, originY, t) {
    if (index === this.current) return;
    const from = this.current;
    this.current = index;
    const dur = this.reducedMotion ? 1 : TRANSITION_MS;
    const ox = originX ?? window.innerWidth / 2;
    const oy = originY ?? window.innerHeight / 2;
    this.transition.start(t, dur, ox, oy, from, index);
  }

  get transitioning() { return this.transition.active; }

  pointerMove(x, y) {
    this.pointer.x = x; this.pointer.y = y;
    this.lastPointer = { x, y };
  }
  pointerLeave() {
    const p = this.pointer;
    p.x = p.y = p.sx = p.sy = -9999;
  }
  click(x, y, t) { this.shock.add(x, y, t); }

  render(t) {
    const r = this.renderer;
    const { cols, rows, cwCss, chCss } = this;
    const theme = THEMES[this.pages[this.current].id];
    const accent = theme.accent;
    let out;
    if (this.transition.active) {
      this.compose(this.transition.from, this.frame, t);
      this.compose(this.transition.to, this.frameTo, t);
      this.transition.merge(t, this.merged, this.frame, this.frameTo, this, accent);
      out = this.merged;
    } else {
      this.compose(this.current, this.frame, t);
      out = this.frame;
    }
    if (!this.reducedMotion) {
      if (!this.transition.active) {
        const regions = [];
        for (const it of this.items[this.current]) {
          if (it.rect) regions.push({ key: it, x: it.rect.x, y: it.rect.y, w: it.rect.w, h: it.rect.h });
        }
        this.glitch.apply(out, cols, rows, t, regions, theme.chroma);
      }
      this.hacker.update(t, this.quiet[this.current]);
    }

    // Smooth the cursor so the push feels physical.
    const p = this.pointer;
    if (p.sx < -9000 || p.x < -9000) { p.sx = p.x; p.sy = p.y; }
    else { p.sx += (p.x - p.sx) * 0.3; p.sy += (p.y - p.sy) * 0.3; }
    const cursorOn = p.sx > -9000;

    this.shock.prune(t);
    const rings = this.shock.rings(t);
    const tick = Math.floor(t / 60);
    const sec = t / 1000;
    const dpr = r.dpr;

    r.clear();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let g = out.ch[i];
        let c = out.col[i];
        const px = (x + 0.5) * cwCss, py = (y + 0.5) * chCss;

        let ring = false;
        for (let k = 0; k < rings.length; k++) {
          const w = rings[k];
          const rx = px - w.x, ry = py - w.y;
          if (Math.abs(Math.sqrt(rx * rx + ry * ry) - w.r) < w.half) { ring = true; break; }
        }
        if (ring) {
          g = scrambleGlyph(i * 17 + tick * 104729);
          c = code(accent);
        } else if (!g) {
          const hl = this.reducedMotion ? -1 : this.hacker.level(i, t);
          const lvl = hl >= 0 ? hl : this.ambient.level(i, sec);
          if (hl >= 0) {
            g = this.hacker.g[i];
            c = code(this.hacker.base[i], hl);
          } else if (lvl < 0) {
            // Spotlight still lights empty cells near the cursor.
            if (!cursorOn) continue;
            const dx = px - p.sx, dy = py - p.sy;
            if (Math.abs(dx) > CURSOR_RADIUS || Math.abs(dy) > CURSOR_RADIUS) continue;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > CURSOR_RADIUS * 0.8) continue;
            g = DOT;
            c = code(accent, 2);
          } else {
            g = DOT;
            c = code(OFF, lvl);
          }
        }

        let ox = 0, oy = 0;
        if (cursorOn) {
          const dx = px - p.sx, dy = py - p.sy;
          if (Math.abs(dx) < CURSOR_RADIUS && Math.abs(dy) < CURSOR_RADIUS) {
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < CURSOR_RADIUS) {
              const s = 1 - d / CURSOR_RADIUS;
              const push = (CURSOR_PUSH * s * s * dpr) / (d || 1);
              ox = Math.round(dx * push);
              oy = Math.round(dy * push);
              if (d < CURSOR_RADIUS * 0.8 && !ring) c = code(accent, out.ch[i] ? 0 : 2);
            }
          }
        }
        r.put(x, y, g, c, ox, oy);
      }
    }
  }
}
