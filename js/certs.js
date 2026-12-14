// Certificate preview modal. Flat surface, no shadows or blur. Opens from any [data-cert-index] card.
// While open, body.modal-open is set so wheel and swipe page switching (js/nav.js) stays paused.

export function initCerts(config) {
  const { certificates, ui } = config;
  const root = document.createElement("div");
  root.id = "cert-modal";
  root.className = "cert-modal";
  root.hidden = true;
  root.innerHTML = `
    <div class="cert-backdrop" data-cert-close></div>
    <div class="cert-panel" role="dialog" aria-modal="true" aria-labelledby="cert-title">
      <header class="cert-head">
        <div class="cert-info">
          <h3 class="cert-title" id="cert-title"></h3>
          <p class="cert-meta"></p>
        </div>
        <button class="cert-close" type="button" data-cert-close></button>
      </header>
      <div class="cert-body"></div>
      <footer class="cert-foot" hidden></footer>
    </div>`;
  document.body.appendChild(root);

  const titleEl = root.querySelector(".cert-title");
  const metaEl = root.querySelector(".cert-meta");
  const bodyEl = root.querySelector(".cert-body");
  const footEl = root.querySelector(".cert-foot");
  const closeBtn = root.querySelector(".cert-close");
  closeBtn.textContent = ui.close;
  const background = [document.getElementById("pages"), document.querySelector(".topbar")];
  let opener = null;

  function open(index, trigger) {
    const c = certificates[index];
    if (!c) return;
    opener = trigger || null;
    titleEl.textContent = c.title;
    metaEl.textContent = [c.issuer, c.date].filter(Boolean).join(" / ");

    bodyEl.textContent = "";
    if (c.imageSrc) {
      const img = document.createElement("img");
      img.className = "cert-img";
      img.alt = c.title;
      img.addEventListener("error", () => {
        const note = document.createElement("p");
        note.className = "cert-missing";
        note.textContent = `${ui.imageMissing} ${c.imageSrc}`;
        img.replaceWith(note);
      }, { once: true });
      img.src = c.imageSrc;
      bodyEl.appendChild(img);
    }

    footEl.textContent = "";
    if (c.url) {
      const a = document.createElement("a");
      a.className = "cert-link";
      a.href = c.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = ui.openCredential;
      footEl.appendChild(a);
      footEl.hidden = false;
    } else {
      footEl.hidden = true;
    }

    root.hidden = false;
    document.body.classList.add("modal-open");
    background.forEach((el) => { if (el) el.inert = true; });
    closeBtn.focus();
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    document.body.classList.remove("modal-open");
    background.forEach((el) => { if (el) el.inert = false; });
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  }

  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-cert-index]");
    if (card) { open(Number(card.dataset.certIndex), card); return; }
    if (e.target.closest("[data-cert-close]")) close();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}
