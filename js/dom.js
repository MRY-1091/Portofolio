// Builds the page markup from PORTFOLIO_CONFIG. Slots marked data-slot are the rectangles
// where the ASCII engine draws; everything else is ordinary DOM text and links.

const ICON_SHAPES = { unsri: "unsri", controller: "controller", love: "love" };

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ext = 'target="_blank" rel="noopener noreferrer"';

// Shown when a skill has no logo file. Exported so skills.js can swap it in for a missing image.
export const FALLBACK_ICON = '<svg class="skill-logo skill-fallback" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M8 6 2 12l6 6M16 6l6 6-6 6M14 4l-4 16"/></svg>';

function home(cfg) {
  const { profile, ui } = cfg;
  return `
    <div class="home-art" data-slot="portrait"></div>
    <div class="poster">
      <p class="display poster-hi">${esc(profile.greeting)}</p>
      <h1 class="display poster-name">${esc(profile.name)}</h1>
      <p class="poster-roles">${esc(profile.roles.join(" / "))}</p>
    </div>
    <p class="scroll-cue">${esc(ui.scrollCue)}</p>`;
}

function about(cfg) {
  const { profile, skillGroups, ui } = cfg;
  // A skill is { name, logoSrc }. A plain string is accepted and shows the fallback icon.
  let n = 0;
  const groups = skillGroups.map((group) => {
    const items = group.items.map((entry) => {
      const s = typeof entry === "string" ? { name: entry } : entry;
      const logo = s.logoSrc
        ? `<img class="skill-logo" src="${esc(s.logoSrc)}" alt="" width="28" height="28" decoding="async" data-skill-logo>`
        : FALLBACK_ICON;
      return `<li class="skill" style="--i:${n++}">${logo}<span class="skill-name">${esc(s.name)}</span></li>`;
    }).join("");
    return `<div class="skill-group"><h4 class="label skill-cat">${esc(group.category)}</h4><ul class="skills">${items}</ul></div>`;
  }).join("");
  return `
    <div class="about-col">
      <h2 class="display about-title">${esc(ui.aboutHeading)}</h2>
      <p class="bio">${esc(profile.bio)}</p>
      <div><h3 class="label">${esc(ui.skillsHeading)}</h3>${groups}</div>
    </div>
    <div class="about-art" data-slot="shape" data-shape="emblem" data-float></div>`;
}

function credential(cfg) {
  const { experience, certificates, ui } = cfg;
  const expItems = experience.map((e) =>
    `<li><span class="exp-head"><span class="exp-title">${esc(e.title)}</span>${e.period ? `<span class="exp-period">${esc(e.period)}</span>` : ""}</span><span class="exp-detail">${esc(e.detail)}</span></li>`
  ).join("");
  const cards = certificates.map((c, i) => {
    const meta = [c.issuer, c.date].filter(Boolean).join(" / ");
    return `
    <li><button class="card cert-card" type="button" data-cert-index="${i}" aria-haspopup="dialog">
      <div class="card-art" data-slot="shape" data-shape="star" data-bob></div>
      <h3 class="card-title">${esc(c.title)}</h3>
      <p class="card-desc">${esc(meta)}</p>
      <span class="card-cta">${esc(ui.viewCertificate)}</span>
    </button></li>`;
  }).join("");
  return `
    <h2 class="display page-title">${esc(ui.credentialHeading)}</h2>
    <div class="credential-split">
      <div class="credential-left">
        <h3 class="label">${esc(ui.experienceHeading)}</h3>
        <div class="exp-scroll" data-scroll><ul class="exp">${expItems}</ul></div>
      </div>
      <div class="credential-right">
        <h3 class="label">${esc(ui.certificatesHeading)}</h3>
        <ul class="cert-grid" style="--cert-rows:${Math.max(2, Math.ceil(certificates.length / 2))}">${cards}</ul>
      </div>
    </div>`;
}

function works(cfg) {
  const { projects, ui } = cfg;
  const cards = projects.map((p) => `
    <li><a class="card" href="${esc(p.url)}" ${ext}>
      <div class="card-art" data-slot="shape" data-shape="${ICON_SHAPES[p.iconType] || "love"}" data-float></div>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-desc">${esc(p.description)}</p>
      <span class="card-cta">${esc(ui.viewProject)}</span>
    </a></li>`).join("");
  return `
    <h2 class="display page-title">${esc(ui.worksHeading)}</h2>
    <ul class="grid">${cards}</ul>`;
}

function contact(cfg) {
  const { contacts, ui } = cfg;
  const link = (key, shape) => {
    const c = contacts[key];
    return `<li><a class="contact" href="${esc(c.url)}" ${ext}>
      <span class="contact-art" data-slot="shape" data-shape="${shape}"></span>
      <span class="contact-label">${esc(c.label)}</span>
      <span class="contact-handle">${esc(c.display || c.handle)}</span></a></li>`;
  };
  const m = contacts.email;
  const mail = `<li><button class="contact" type="button" data-copy="${esc(m.address)}">
      <span class="contact-art" data-slot="shape" data-shape="email"></span>
      <span class="contact-label">${esc(m.label)}</span>
      <span class="contact-handle" data-status>${esc(m.display || m.address)}</span></button></li>`;
  return `
    <header class="contact-head">
      <h2 class="display page-title">${esc(ui.contactsHeading)}</h2>
      <p class="subtitle">${esc(contacts.subtitle)}</p>
    </header>
    <ul class="contact-grid">
      ${link("instagram", "instagram")}${mail}${link("linkedin", "linkedin")}${link("github", "github")}
    </ul>`;
}

export function buildDom(cfg, mount, navMount) {
  const builders = { home, about, credential, works, contact };
  const pages = cfg.ui.nav.map(({ id, label }) => {
    const el = document.createElement("section");
    el.className = `page page--${id}`;
    el.id = `page-${id}`;
    el.dataset.id = id;
    el.setAttribute("aria-label", label);
    el.innerHTML = builders[id](cfg);
    mount.appendChild(el);
    return { id, el, label };
  });
  navMount.innerHTML = pages
    .map((p) => `<a href="#${p.id}" data-go="${p.id}">${esc(p.label)}</a>`)
    .join("");
  const rows = Math.ceil(cfg.projects.length / 3);
  mount.style.setProperty("--rows", rows);
  return pages;
}
