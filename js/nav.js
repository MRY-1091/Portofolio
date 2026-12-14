// Two navigation methods only: top right menu (direct jump) and wheel or swipe (sequential, 800 ms lock).
// Also wires clipboard copy buttons.

const LOCK_MS = 800;

const modalOpen = () => document.body.classList.contains("modal-open");

// An inner scroll area (data-scroll) keeps the wheel while it can still scroll in that direction.
function innerScroll(target, dy) {
  const box = target instanceof Element ? target.closest("[data-scroll]") : null;
  if (!box || box.scrollHeight <= box.clientHeight + 1) return false;
  return dy > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 1 : box.scrollTop > 0;
}

export function initNav({ pages, stage, navEl, config, initial }) {
  let index = initial;
  let lockUntil = 0;
  const links = [...navEl.querySelectorAll("a")];

  function paint() {
    pages.forEach((p, i) => {
      p.el.classList.toggle("is-active", i === index);
      p.el.inert = i !== index;
    });
    links.forEach((a, i) => {
      if (i === index) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.body.dataset.page = pages[index].id;
  }

  function goTo(i, x, y) {
    const now = performance.now();
    if (i < 0 || i >= pages.length || i === index || now < lockUntil) return;
    lockUntil = now + LOCK_MS;
    index = i;
    paint();
    history.replaceState(null, "", `#${pages[i].id}`);
    stage.go(i, x, y, now);
  }

  paint();

  navEl.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-go]");
    if (!a) return;
    e.preventDefault();
    goTo(pages.findIndex((p) => p.id === a.dataset.go), e.clientX, e.clientY);
  });

  window.addEventListener("wheel", (e) => {
    if (modalOpen() || Math.abs(e.deltaY) < 4 || innerScroll(e.target, e.deltaY)) return;
    goTo(index + (e.deltaY > 0 ? 1 : -1), e.clientX, e.clientY);
  }, { passive: true });

  let touch = null;
  window.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    const box = e.target instanceof Element ? e.target.closest("[data-scroll]") : null;
    touch = { x: t.clientX, y: t.clientY, scrolls: !!box && box.scrollHeight > box.clientHeight + 1 };
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!touch) return;
    if (modalOpen() || touch.scrolls) { touch = null; return; }
    const t = e.changedTouches[0];
    const dx = touch.x - t.clientX, dy = touch.y - t.clientY;
    if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx)) goTo(index + (dy > 0 ? 1 : -1), t.clientX, t.clientY);
    touch = null;
  }, { passive: true });

  window.addEventListener("hashchange", () => {
    const i = pages.findIndex((p) => `#${p.id}` === location.hash);
    if (i >= 0 && !modalOpen()) goTo(i);
  });

  // Clipboard copy with an instant status label.
  const copied = config.ui.copied;
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* clipboard unavailable */ }
      ta.remove();
    }
    const status = btn.querySelector("[data-status]");
    if (!status) return;
    if (status.dataset.original === undefined) status.dataset.original = status.textContent;
    status.textContent = copied;
    btn.classList.add("is-copied");
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      status.textContent = status.dataset.original;
      btn.classList.remove("is-copied");
    }, 2200);
  });

  return { goTo };
}
