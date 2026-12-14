// Canvas renderer. One glyph atlas (glyph x color/alpha variant) is built per resize,
// then every cell is a single integer aligned drawImage. Nothing is scaled, blurred or glowed.

import { GLYPHS, BASE_HEX, ALPHAS, LEVELS } from "./palette.js";

export class Renderer {
  constructor(canvas, fontFamily = '"JetBrains Mono", monospace') {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.fontFamily = fontFamily;
    this.atlas = null;
    this.cols = 0;
    this.rows = 0;
  }

  // Computes cell metrics from the viewport. The cell is exactly twice as tall as it is wide
  // in device pixels, which keeps the 2D to cell projection math exact.
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const font = Math.min(14, Math.max(9.5, Math.min(vh / 88, vw / 80)));
    const cwDev = Math.max(5, Math.round(font * 0.6 * dpr));
    const chDev = cwDev * 2;
    this.dpr = dpr;
    this.cwDev = cwDev;
    this.chDev = chDev;
    this.cwCss = cwDev / dpr;
    this.chCss = chDev / dpr;
    this.cols = Math.ceil((vw * dpr) / cwDev);
    this.rows = Math.ceil((vh * dpr) / chDev);
    this.canvas.width = this.cols * cwDev;
    this.canvas.height = this.rows * chDev;
    this.canvas.style.width = (this.cols * cwDev) / dpr + "px";
    this.canvas.style.height = (this.rows * chDev) / dpr + "px";
    this.fontDev = cwDev / 0.6;
    this.buildAtlas();
    const root = document.documentElement.style;
    root.setProperty("--cw", this.cwCss + "px");
    root.setProperty("--ch", this.chCss + "px");
  }

  buildAtlas() {
    const { cwDev, chDev } = this;
    const nGlyph = GLYPHS.length;
    const nVar = BASE_HEX.length * LEVELS;
    const atlas = document.createElement("canvas");
    atlas.width = nGlyph * cwDev;
    atlas.height = nVar * chDev;
    const a = atlas.getContext("2d");
    a.font = `700 ${this.fontDev}px ${this.fontFamily}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    for (let b = 0; b < BASE_HEX.length; b++) {
      for (let l = 0; l < LEVELS; l++) {
        a.globalAlpha = ALPHAS[l];
        a.fillStyle = BASE_HEX[b];
        const row = b * LEVELS + l;
        for (let g = 1; g < nGlyph; g++) {
          a.fillText(GLYPHS[g], g * cwDev + cwDev / 2, row * chDev + chDev / 2 + this.fontDev * 0.04);
        }
      }
    }
    this.atlas = atlas;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // Draw one cell. (ox, oy) are integer device pixel offsets used by cursor repulsion.
  put(col, row, glyph, variant, ox = 0, oy = 0) {
    const { cwDev, chDev } = this;
    this.ctx.drawImage(
      this.atlas,
      glyph * cwDev, variant * chDev, cwDev, chDev,
      col * cwDev + ox, row * chDev + oy, cwDev, chDev
    );
  }

  setup() {
    this.ctx.imageSmoothingEnabled = false;
  }
}
