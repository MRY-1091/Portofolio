import { PORTFOLIO_CONFIG as config } from "./data.js";
import { buildDom } from "./dom.js";
import { initNav } from "./nav.js";
import { initSkills } from "./skills.js";
import { initCerts } from "./certs.js";
import { Stage } from "./engine/stage.js";
import { Portrait } from "./engine/portrait.js";
import { createShapeLibrary } from "./engine/shapes.js";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src}`));
    img.src = src;
  });
}

function fail(message) {
  const el = document.getElementById("fatal");
  el.textContent = message;
  el.hidden = false;
  console.error(message);
}

async function boot() {
  const [portraitImg, emblemImg] = await Promise.all([
    loadImage(config.profile.portraitImage),
    loadImage(config.profile.emblemImage),
    document.fonts.load('700 16px "JetBrains Mono"'),
    document.fonts.load('900 16px "Schibsted Grotesk"')
  ]);

  const pages = buildDom(config, document.getElementById("pages"), document.getElementById("nav"));
  initSkills(document.getElementById("pages"));
  initCerts(config);
  const hashIndex = pages.findIndex((p) => `#${p.id}` === location.hash);
  const initial = hashIndex >= 0 ? hashIndex : 0;

  const stage = new Stage({
    canvas: document.getElementById("ascii"),
    pages,
    portrait: new Portrait(portraitImg),
    shapes: createShapeLibrary(emblemImg)
  });
  stage.current = initial;

  initNav({ pages, stage, navEl: document.getElementById("nav"), config, initial });

  window.addEventListener("pointermove", (e) => stage.pointerMove(e.clientX, e.clientY));
  document.documentElement.addEventListener("pointerleave", () => stage.pointerLeave());
  window.addEventListener("pointerdown", (e) => stage.click(e.clientX, e.clientY, performance.now()));

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => stage.resize(), 80);
  });

  const loop = (t) => {
    stage.render(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  document.body.classList.add("ready");
  window.__stage = stage;
}

if (location.protocol === "file:") {
  fail("Serve this folder over HTTP (for example: python3 -m http.server 8000) and open http://localhost:8000");
} else {
  boot().catch((err) => fail(err.message));
}
