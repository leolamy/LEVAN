/* LEVAN site script: navigation, home sections, comparator, reference builder, quote form. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pending = { family: null, need: null, config: null, wave: null, size: null, qty: null };

  /* ---------- Pages, home sections and the quote hand-over ---------- */
  const page = document.body.dataset.page || "home";
  const SECTIONS = { products: "s-products", guide: "s-guide", custom: "s-custom", dome: "p-dome", coaxial: "p-coaxial", spot: "p-spot" };
  function savePending() { try { sessionStorage.setItem("lv-pending", JSON.stringify(pending)); } catch (e) {} }
  function loadPending() {
    try { const p = JSON.parse(sessionStorage.getItem("lv-pending") || "null"); if (p) Object.assign(pending, p); sessionStorage.removeItem("lv-pending"); } catch (e) {}
  }

  /* ---------- Smooth, visible scroll to sections ---------- */
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let glideId = 0;
  function glideTo(target) {
    const start = window.scrollY, dist = target - start;
    if (Math.abs(dist) < 2) return;
    if (reduceMotion.matches) { window.scrollTo(0, target); return; }
    const dur = Math.min(1300, Math.max(650, Math.abs(dist) * 0.45));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const id = ++glideId; const t0 = performance.now();
    const step = (now) => {
      if (id !== glideId) return;
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * ease(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function glide(el) {
    const r = el.getBoundingClientRect();
    // product tiles are centred in the window; sections line up under the nav
    const off = el.id.startsWith("p-") ? Math.max(84, (innerHeight - r.height) / 2) : 84;
    glideTo(Math.max(0, r.top + window.scrollY - off));
  }
  // a wheel or touch by the visitor stops the glide
  addEventListener("wheel", () => { glideId++; }, { passive: true });
  addEventListener("touchstart", () => { glideId++; }, { passive: true });
  // on the home page, links to its sections glide there instead of reloading
  document.addEventListener("click", (e) => {
    if (page !== "home" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest('a[href="/"], a[href^="/#"]');
    if (!a) return;
    const href = a.getAttribute("href");
    const el = href === "/" ? null : document.getElementById(SECTIONS[href.slice(2)]);
    if (href !== "/" && !el) return;
    e.preventDefault(); closeDd(); closeDrawer();
    history.replaceState(null, "", href === "/" ? "/" : href.slice(1));
    if (el) glide(el); else glideTo(0);
  });

  /* ---------- Floating nav on scroll ---------- */
  const topBar = $(".top");
  let navTick = false;
  const setNav = () => { navTick = false; topBar.classList.toggle("scrolled", window.scrollY > 8); };
  addEventListener("scroll", () => { if (!navTick) { navTick = true; requestAnimationFrame(setNav); } }, { passive: true });
  setNav();

  /* ---------- Products dropdown ---------- */
  // one handler per dropdown: Products, Lighting guide
  const closers = [];
  function closeDd() { closers.forEach((f) => f()); }
  $$(".dd").forEach((dd) => {
    const ddBtn = dd.querySelector(".dd-btn");
    const close = () => { dd.classList.remove("open"); ddBtn.setAttribute("aria-expanded", "false"); };
    closers.push(close);
    ddBtn.addEventListener("click", () => { const o = !dd.classList.contains("open"); dd.classList.toggle("open", o); ddBtn.setAttribute("aria-expanded", String(o)); });
    document.addEventListener("click", (e) => { if (!dd.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && dd.classList.contains("open")) { close(); ddBtn.focus(); } });
    dd.querySelectorAll(".dd-panel a").forEach((a) => a.addEventListener("click", () => { close(); dd.classList.add("nohover"); if (document.activeElement) document.activeElement.blur(); }));
    dd.addEventListener("mouseleave", () => dd.classList.remove("nohover"));
  });

  /* ---------- Mobile drawer ---------- */
  const burger = $(".burger"), drawer = $("#drawer");
  function closeDrawer() { drawer.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", () => {
    const open = !drawer.classList.contains("open");
    drawer.classList.toggle("open", open);
    if (open) drawer.querySelectorAll("details").forEach((d) => { d.open = false; });
    burger.setAttribute("aria-expanded", String(open));
  });

  /* ---------- Comparator ---------- */
  if ($("#reveal")) {
  const reveal = $("#reveal"), split = $("#split"), svg = $("svg.scene", reveal);
  const clL = $("#clL"), clR = $("#clR");
  function setSplit() {
    const v = Number(split.value);
    reveal.style.setProperty("--split", v + "%");
    const r = reveal.getBoundingClientRect();
    let x = 350;
    try {
      const p = svg.createSVGPoint();
      p.x = r.left + (r.width * v) / 100; p.y = r.top + r.height / 2;
      x = p.matrixTransform(svg.getScreenCTM().inverse()).x;
    } catch (e) { x = 7 * v; }
    x = Math.max(0, Math.min(700, x));
    clL.setAttribute("width", x);
    clR.setAttribute("x", x); clR.setAttribute("width", 700 - x);
  }
  split.addEventListener("input", setSplit);
  new ResizeObserver(setSplit).observe(reveal);
  }

  /* ---------- Finder and application index ---------- */
  const finder = $("#finder"), answer = $("#answer");
  const rowsByKey = Object.fromEntries($$("#index a").map((a) => [a.dataset.key, a]));
  function setFinder() {
    const row = rowsByKey[finder.value];
    $$("#index a").forEach((a) => a.classList.toggle("on", a === row));
    const light = row.querySelector(".l").firstChild.textContent.trim();
    $("span", answer).textContent = light + (/(light|filter)$/i.test(light) ? "" : " light");
    answer.dataset.family = row.dataset.family;
    answer.dataset.need = row.dataset.need;
  }
  if (finder && answer) { finder.addEventListener("change", setFinder); setFinder(); }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-family]");
    if (!a) return;
    pending.family = a.dataset.family;
    pending.need = a.dataset.need || null;
    savePending();
  });

  /* ---------- Reference builder (LEVAN ordering codes) ---------- */
  if ($("#rbRows")) {
  const REFS = window.LEVAN_REFS || [];
  const SEG = [["d1", "Dimension 1"], ["d2", "Dimension 2"], ["col", "Colour"], ["wl", "Wavelength / CCT"], ["el", "Electronics"], ["op", "Optic"], ["df", "Diffuser"], ["dt", "Diffuser type"], ["ft", "Filter"], ["cn", "Connector"], ["ct", "Connector type"], ["ps", "Position"], ["ip", "IP option"]];
  const FAM_IMG = { "LED Bar": "cut-c-bar-e", "Machine Barlight": "cut-c-bar-e", "Backlight": "cut-backlight", "Skylight": "cut-backlight", "Dome": "cut-dome", "Coaxial": "cut-coaxial", "Ring light": "cut-ring" };
  // Model photos (cut-outs in /img/models/). Models not listed show the family picture.
  const NBAR = ["models/nbar-1", "models/nbar-2"];
  const BL20 = ["models/bl20"], BL40 = ["models/bl40"];
  const NBARW = ["models/nbar-w"], BLNBAR = ["models/nbar-2"], KL = ["models/kl40"];
  const MODEL_IMG = { NBE: NBAR, NBI: NBAR, MNL: ["models/nbar-2"], MNG: ["models/nbar-2"], NBEW: NBARW, NBIW: NBARW, BL20A: ["cut-backlight", "models/bl20a"], BL20: BL20, BL20W: BL20, BL40AE: BL40, BL40AI: BL40, BLNBE: BLNBAR, BLNBI: BLNBAR, BLNBEW: BLNBAR, BLNBIW: BLNBAR, KL40AE: KL, KL41AE: KL, KL40AI: KL, KL41AI: KL };
  let rbView = 0;
  const FAM_FORM = { "LED Bar": "Bar lights", "Machine Barlight": "Bar lights", "Backlight": "Backlights & skylights", "Skylight": "Backlights & skylights", "Dome": "Dome", "Coaxial": "Coaxial", "Ring light": "Ring lights" };
  const COL_GLOW = { B: "#3a7bff", G: "#2bff7a", I: "#9b2236", R: "#ff3b3b", U: "#8a5cff", M: "#ff9dd6" };
  const WHITE_GLOW = { "2700 K": "#ffd9a0", "4000 K": "#fff6e8", "5000 K": "#f1f4ff", "6500 K": "#e6f0ff" };
  const COL_WAVE = { B: "Blue 480 nm", G: "Green 530 nm", R: "Red 625 nm", U: "UV 365 nm", W: "White" };
  let M = null, S = {}, rbQty = 1, lastSeg = null;
  const DIMLAB = () => (M.lab || []).filter(Boolean);
  function rbLists() {
    const c = S.col, L = {};
    L.col = M.colors.map((o) => ({ v: o[0], t: o[1], s: 1 }));
    L.el = M.elec.filter((o) => (M.dims[c + "|" + o[0]] || []).length).map((o) => ({ v: o[0], t: o[1], s: o[2] }));
    const dims = M.dims[c + "|" + S.el] || [];
    const d1 = new Map(); dims.forEach((r) => { if (!d1.has(r[0])) d1.set(r[0], r[1]); });
    L.d1 = [...d1].map(([v, mm]) => ({ v, t: mm + " mm", s: 1 }));
    L.d2 = M.ndim == 2 ? dims.filter((r) => r[0] === S.d1).map((r) => ({ v: r[2], t: r[3] + " mm", s: 1 })) : [];
    const m = (a) => ((a || {})[c] || []).map((o) => ({ v: o[0], t: o[1], s: o[2] }));
    L.wl = m(M.wl); L.op = m(M.opt); L.df = m(M.diff); L.ft = m(M.filt);
    L.dt = (((M.dtype || {})[c] || {})[S.df] || []).map((o) => ({ v: o[0], t: o[1].replace(/\s+/g, " "), s: o[2] }));
    L.cn = M.conns.map((o) => ({ v: o[0], t: o[1] + (o[2] ? " " + o[2] : ""), s: o[4] }));
    const cn = M.conns.find((o) => o[0] === S.cn) || M.conns[0];
    L.ct = [{ v: "S", t: "Standard", s: 1 }].concat(cn && cn[3] ? [{ v: "P", t: "Power", s: 1 }] : []);
    L.ps = M.pos.map((o) => ({ v: o[0], t: o[1], s: o[2] }));
    L.ip = M.ips.map((o) => ({ v: o[0], t: o[0] ? o[1] : "None (standard)", s: 1 }));
    return L;
  }
  function rbFix(L, k) { const a = L[k]; if (!a || !a.length) { S[k] = null; return; } if (!a.some((o) => o.v === S[k])) { const st = a.find((o) => o.s); S[k] = (st || a[0]).v; } }
  function rbSettle() { for (const k of ["col", "el", "d1", "d2", "wl", "op", "df", "dt", "ft", "cn", "ct", "ps", "ip"]) rbFix(rbLists(), k); return rbLists(); }
  const rbLab = (L, k) => { const o = (L[k] || []).find((x) => x.v === S[k]); return o ? o.t : ""; };
  function rbParts(L) {
    const N = ["wl", "el", "op", "df", "dt", "ft", "cn", "ps"].some((k) => { const o = (L[k] || []).find((x) => x.v === S[k]); return o && !o.s; });
    const p = [[M.ref, "model"], ["-", ""], [S.d1, "d1"]];
    if (M.ndim == 2) p.push([M.sep, ""], [S.d2, "d2"]);
    p.push(["-", ""], [S.col, "col"], [S.wl, "wl"], ["-", ""], [S.el, "el"], [S.op, "op"], ["-", ""], [S.df, "df"], [S.dt, "dt"], [S.ft, "ft"], ["-", ""], [S.cn, "cn"], [S.ct, "ct"], [S.ps, "ps"]);
    if (S.ip || N) p.push(["-", ""]);
    if (S.ip) p.push([S.ip, "ip"]);
    if (S.ip && N) p.push(["-", ""]);
    if (N) p.push(["N", "n"]);
    return { p, N };
  }
  let rbCodeStr = "";
  const rbCodeText = () => rbCodeStr;
  function rbDims(L) { return M.ndim == 2 ? `${rbLab(L, "d1").replace(" mm", "")} × ${rbLab(L, "d2")}` : rbLab(L, "d1"); }
  function rbDesig(L) {
    return `${M.fam} ${M.name}, ${rbDims(L)}, ${rbLab(L, "col")} ${rbLab(L, "wl")}, ${rbLab(L, "el")}, optic ${rbLab(L, "op")}, ${rbLab(L, "df")} diffuser (${rbLab(L, "dt")}), filter ${rbLab(L, "ft")}, ${rbLab(L, "cn")} ${S.ct === "P" ? "power" : "standard"}, ${rbLab(L, "ps")}${S.ip ? ", " + rbLab(L, "ip") : ""}`;
  }
  function rbRender() {
    if (!M) return;
    const L = rbSettle(), R = rbParts(L);
    const fixed = new Set(SEG.map(([k]) => k).filter((k) => L[k] && L[k].length === 1));
    rbCodeStr = R.p.map(([t]) => t ?? "").join("");
    $("#rbName").textContent = M.name; $("#rbType").textContent = `${M.fam} · ${M.type}`;
    $("#rbRef").textContent = rbCodeText();
    // stage: family picture, light colour
    const glow = S.col === "W" ? (WHITE_GLOW[rbLab(L, "wl")] || "#fff6e8") : (COL_GLOW[S.col] || "#fff");
    $("#rbStage").style.setProperty("--g", glow);
    const pics = MODEL_IMG[M.ref] || [FAM_IMG[M.fam] || "cut-c-bar-e"];
    if (rbView >= pics.length) rbView = 0;
    const img = "/img/" + pics[rbView] + ".webp";
    if (!$("#rbImg").src.endsWith(img)) $("#rbImg").src = img;
    $("#rbImg").alt = MODEL_IMG[M.ref] ? `${M.name} light, view ${rbView + 1}` : `${M.fam} light`;
    $("#rbNote").textContent = MODEL_IMG[M.ref] ? M.name : "";
    $("#rbViews").innerHTML = pics.length > 1 ? pics.map((p, i) => `<button type="button" data-view="${i}" aria-pressed="${i === rbView}" aria-label="View ${i + 1}"><img src="/img/${p}.webp" alt=""></button>`).join("") : "";
    // family and model pills
    const fams = [...new Set(REFS.map((m) => m.fam))];
    $("#rbFams").innerHTML = fams.map((f) => `<button type="button" data-fam="${esc(f)}" aria-pressed="${f === M.fam}">${esc(f)}</button>`).join("");
    $("#rbModels").innerHTML = REFS.filter((m) => m.fam === M.fam).map((m) => `<button type="button" data-ref="${esc(m.ref)}" aria-pressed="${m.ref === M.ref}" title="${esc(m.type)}">${esc(m.name)}<small>${esc(m.type)}</small></button>`).join("");
    // option rows
    const labs = DIMLAB();
    $("#rbRows").innerHTML = SEG.filter(([k]) => k !== "d2" || M.ndim == 2).map(([k, h]) => {
      const items = L[k] || [];
      const head = k === "d1" ? (labs[0] || "Dimension") : k === "d2" ? (labs[1] || "Dimension 2") : h;
      const one = items.length === 1;
      let body;
      if (!items.length) body = `<span class="muted">Not available for this model</span>`;
      else if (items.length > 10) body = `<select class="rb-sel" data-k="${k}" aria-labelledby="rb-${k}">${items.map((o) => `<option value="${esc(o.v)}"${o.v === S[k] ? " selected" : ""}>${esc(o.t)} · ${esc(o.v)}${o.s ? "" : "  (N)"}</option>`).join("")}</select>`;
      else body = `<div class="chips" role="radiogroup" aria-labelledby="rb-${k}">${items.map((o) => `<label><input type="radio" name="rb-${k}" value="${esc(o.v)}"${o.v === S[k] ? " checked" : ""}${one ? " disabled" : ""}><span class="chip">${k === "col" ? `<i style="background:${o.v === "W" ? "#fff6e8" : COL_GLOW[o.v] || "#fff"}"></i>` : ""}<b>${esc(o.v || "–")}</b>${esc(o.t)}${o.s ? "" : '<em class="rb-n">N</em>'}</span></label>`).join("")}</div>`;
      return `<div class="opt${one ? " fixed" : ""}"><span class="label" id="rb-${k}">${esc(head)}${one ? "<small>fixed</small>" : ""}</span>${body}</div>`;
    }).join("");
    $("#rbSum").innerHTML = [["Model", M.name], [labs.join(" × ") || "Size", rbDims(L)], ["Light", `${rbLab(L, "col")} ${rbLab(L, "wl")}`], ["Optic", rbLab(L, "op")], ["Build", R.N ? "To order (-N)" : "Standard"], ["Quantity", rbQty]].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${a === "Light" ? `<i class="rb-dot" style="--g:${glow}"></i>` : ""}${esc(b)}</dd></div>`).join("");
    $("#rbQty").textContent = rbQty;
  }
  function rbSet(ref, std = true) { rbView = 0; M = REFS.find((m) => m.ref === ref) || REFS[0]; if (std) S = {}; lastSeg = null; try { localStorage.setItem("lv-model", M.ref); history.replaceState(null, "", "?model=" + encodeURIComponent(M.ref)); } catch (e) {} rbRender(); }
  if (REFS.length) { let start = new URLSearchParams(location.search).get("model"); if (!start) { start = "CBE"; try { start = localStorage.getItem("lv-model") || start; } catch (e) {} } rbSet(REFS.some((m) => m.ref === start) ? start : REFS[0].ref); }
  else $("#rbRef").textContent = "Product data could not be loaded.";
  $("#rbRows").addEventListener("change", (e) => {
    const t = e.target; const k = t.dataset.k || (t.name || "").replace("rb-", "");
    if (!k) return; S[k] = t.value; lastSeg = k; rbRender();
  });
  $("#rbFams").addEventListener("click", (e) => { const b = e.target.closest("[data-fam]"); if (!b) return; const first = REFS.find((m) => m.fam === b.dataset.fam); if (first) rbSet(first.ref); });
  $("#rbViews").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) { rbView = +b.dataset.view; rbRender(); } });
  $("#rbModels").addEventListener("click", (e) => { const b = e.target.closest("[data-ref]"); if (b) rbSet(b.dataset.ref); });
  $("#rbMinus").addEventListener("click", () => { rbQty = Math.max(1, rbQty - 1); rbRender(); });
  $("#rbPlus").addEventListener("click", () => { rbQty = Math.min(9999, rbQty + 1); rbRender(); });
  $("#rbStd").addEventListener("click", () => rbSet(M.ref));
  $("#rbCopy").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(rbCodeText()); b.textContent = "Copied"; }
    catch (err) { b.textContent = "Copy blocked here"; }
    setTimeout(() => (b.textContent = "Copy reference"), 1600);
  });
  $("#rbQuote").addEventListener("click", () => {
    const L = rbLists();
    pending.config = `${rbCodeText()} · ${rbDesig(L)} · quantity ${rbQty}`;
    pending.family = FAM_FORM[M.fam] || null; pending.size = rbDims(L); pending.qty = String(rbQty);
    pending.wave = COL_WAVE[S.col] || (S.col === "I" && rbLab(L, "wl") === "850 nm" ? "IR 850 nm" : S.col === "I" ? "SWIR" : null);
    savePending();
  });
  }

  /* ---------- Contact: prefill, then send to /api/quote ---------- */
  const form = $("#quote");
  if (form) {
    loadPending();
    const fam = $("#family");
    if (pending.family) { const o = [...fam.options].find((x) => x.text === pending.family); if (o) fam.value = o.value; }
    if (pending.need && !$("#need").value) $("#need").value = pending.need + ": ";
    if (pending.size) $("#size").value = pending.size;
    if (pending.qty) $("#qtyIn").value = pending.qty;
    if (pending.wave) $$("input[name=wavelength]").forEach((i) => (i.checked = i.dataset.label === pending.wave || i.value === pending.wave));
    if (pending.config) { $("#attached").hidden = false; $("#attachedText").textContent = pending.config; }
    $("#detach").addEventListener("click", () => { pending.config = null; $("#attached").hidden = true; });
    const checks = {
      need: () => $("#need").value.trim().length > 2,
      name: () => $("#name").value.trim().length > 1,
      company: () => $("#company").value.trim().length > 1,
      email: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($("#email").value.trim()),
    };
    const status = $("#formStatus");
    form.addEventListener("input", (e) => { const f = e.target.closest("[data-f]"); if (f && f.classList.contains("bad") && checks[f.dataset.f]()) f.classList.remove("bad"); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      let first = null;
      for (const [k, ok] of Object.entries(checks)) {
        const box = $(`[data-f=${k}]`, form), good = ok();
        box.classList.toggle("bad", !good);
        if (!good && !first) first = box.querySelector("input,textarea");
      }
      if (first) { first.focus(); return; }
      const waveEl = $("input[name=wavelength]:checked");
      const size = $("#size").value.trim();
      const message = [$("#need").value.trim(), size && "Size: " + size, pending.config && "Reference: " + pending.config].filter(Boolean).join("\n\n").slice(0, 5000);
      const body = new URLSearchParams({
        name: $("#name").value.trim(), email: $("#email").value.trim(), company: $("#company").value.trim(), phone: $("#phone").value.trim(),
        product: fam.value, wavelength: waveEl ? waveEl.value : "", quantity: $("#qtyIn").value.trim(), message, hp_check: $("#hp_check").value,
      });
      const btn = $("button[type=submit]", form);
      btn.disabled = true; status.className = "form-status full"; status.textContent = "Sending your request…";
      let ok = false, text = "Your request could not be sent. Please email contact@levancorp.com directly.";
      try {
        const r = await fetch(form.action, { method: "POST", headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" }, body: body.toString() });
        const j = await r.json().catch(() => ({}));
        ok = r.ok && j.ok; if (!ok && j.error) text = j.error;
      } catch (err) { /* network error: keep the default message */ }
      if (!ok) { btn.disabled = false; status.className = "form-status full err"; status.textContent = text; return; }
      const lines = [
        ["Application", $("#need").value.trim()], ["Light family", fam.options[fam.selectedIndex].text], ["Wavelength", waveEl ? waveEl.dataset.label : ""],
        ["Size", size], ["Quantity", $("#qtyIn").value.trim()], ["Reference", pending.config || ""],
        ["Name", $("#name").value.trim()], ["Company", $("#company").value.trim()], ["Email", $("#email").value.trim()], ["Phone", $("#phone").value.trim()],
      ].filter(([, v]) => v);
      $("#formBox").innerHTML = `<div class="done" role="status"><div class="tick"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2 style="font-size:2rem">Request sent</h2><p class="muted" style="margin-top:.8rem">Thank you. We will reply to ${esc($("#email").value.trim())}, usually within two business days.</p><pre>${lines.map(([a, b]) => `${esc(a)}: ${esc(b)}`).join("\n")}</pre><a class="btn solid" href="/">Back to home</a></div>`;
      pending.config = null;
      $("#formBox").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  document.documentElement.classList.add("js");
  const revealTargets = ".head, .index, .plate, .piece, .cols > div, .flag .photo, .flag .photo + div, .soft .wrap > div, .origin .wrap > *, .band .wrap > *, .principles > div, .slot, .bridge > div, .split2 > *, .spec-grid, .compare .scroll, .opts, .summary";
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(revealTargets).forEach((el, i) => {
    if (el.closest(".hero")) return;
    el.classList.add("rv");
    const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty("--d", Math.min(sib, 4) * 70 + "ms");
    io.observe(el);
  });

  if (page === "home" && SECTIONS[location.hash.slice(1)]) {
    const el = document.getElementById(SECTIONS[location.hash.slice(1)]);
    if (el) { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; window.scrollTo(0, 0); setTimeout(() => glide(el), 200); }
  }
}
