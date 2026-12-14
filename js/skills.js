// Skills behavior: swaps in the fallback icon when a logo file is missing, and tilts each
// skill in 3D toward the pointer. Tilt is plain transform math, no shadows or glow.

import { FALLBACK_ICON } from "./dom.js";

const MAX_TILT = 18; // degrees

function toFallback(img) {
  const tpl = document.createElement("template");
  tpl.innerHTML = FALLBACK_ICON;
  img.replaceWith(tpl.content.firstElementChild);
}

export function initSkills(root) {
  // Image errors do not bubble, so each logo gets its own listener. This runs in the same task
  // that built the DOM, before any image can report a result.
  for (const img of root.querySelectorAll("img[data-skill-logo]")) {
    img.addEventListener("error", () => toFallback(img), { once: true });
  }

  for (const skill of root.querySelectorAll(".skill")) {
    skill.addEventListener("pointermove", (e) => {
      const b = skill.getBoundingClientRect();
      const nx = (e.clientX - b.left) / b.width - 0.5;
      const ny = (e.clientY - b.top) / b.height - 0.5;
      skill.style.setProperty("--ry", `${(nx * 2 * MAX_TILT).toFixed(1)}deg`);
      skill.style.setProperty("--rx", `${(-ny * 2 * MAX_TILT).toFixed(1)}deg`);
    });
    skill.addEventListener("pointerleave", () => {
      skill.style.removeProperty("--rx");
      skill.style.removeProperty("--ry");
    });
  }
}
