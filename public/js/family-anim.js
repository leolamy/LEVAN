// LEVAN hero animation, one instance per canvas. data-family: bar | ring | backlight | coaxial | spot (dome = site original)
function levanAnim(cv, FAM, replayBtn) {
'use strict';
const HERO = true;
const ZF = 1.32, FOC = [92, -48];
let running = true;
const ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C30 = Math.cos(Math.PI / 6), D2R = Math.PI / 180;
let W = 0, H = 0, K = 1, DPR = 1;
const cam = { zoom: 1, yaw: 0, fX: 150, fY: -10 };
let ZOFF = 0, LW = 1;

function resize() {
  const r = cv.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  K = Math.min(W / 1600, H / 1000);
}
addEventListener('resize', resize);
if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); if (reduce || !running) requestAnimationFrame(frame); }).observe(cv);
if ('IntersectionObserver' in window) new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !running) { running = true; requestAnimationFrame(frame); } else if (!v) running = false; }).observe(cv);

// ---------- projection ----------
function P(x, y, z) {
  const px = 210, py = 150, dx = x - px, dy = y - py;
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  const xr = px + dx * c - dy * s, yr = py + dx * s + dy * c;
  const X = (xr - yr) * C30, Y = (xr + yr) * 0.5 - (z + ZOFF);
  return [(X - cam.fX) * cam.zoom * K + W / 2, (Y - cam.fY) * cam.zoom * K + H / 2];
}
const PP = (a) => a.map((q) => P(q[0], q[1], q[2]));
const lw = (w) => w * K * (1 + (cam.zoom - 1) * 0.45) * LW;
const isoF = (x, y, z) => [(x - y) * C30, (x + y) * 0.5 - z];

// ---------- geometry ----------
function circ(cx, cy, z, r, n = 48, a0 = 0, a1 = 360) {
  const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D2R; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); } return o;
}
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
const hull3 = (a) => hull(PP(a));
// circle in the plane perpendicular to axis d, centred on c
function circAx(c, d, r, n = 32) {
  const L = Math.hypot(...d), u = d.map((v) => v / L);
  let a = Math.abs(u[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
  let e1 = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]]; const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
  const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
  const o = []; for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n; o.push([0, 1, 2].map((k) => c[k] + r * (Math.cos(t) * e1[k] + Math.sin(t) * e2[k]))); } return o;
}

// ---------- painting ----------
function trace(pts, close = true) { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); if (close) ctx.closePath(); }
function bbox(pts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of pts) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; }
function grad(pts, stops, dir = 'h') {
  const [a, b, c, d] = bbox(pts);
  const g = dir === 'h' ? ctx.createLinearGradient(a, 0, c, 0) : dir === 'v' ? ctx.createLinearGradient(0, b, 0, d) : ctx.createLinearGradient(a, b, c, d);
  for (const [o, col] of stops) g.addColorStop(o, col); return g;
}
function poly(pts, fill, stroke, w = 1, alpha = 1) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha; trace(pts);
  if (fill) { ctx.fillStyle = typeof fill === 'function' ? fill(pts) : fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw(w); ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.globalAlpha = 1;
}
const poly3 = (a, f, s, w, al) => poly(PP(a), f, s, w, al);
function line3(a, b, col, w, alpha = 1) { const p = P(...a), q = P(...b); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = col; ctx.lineWidth = lw(w); ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1; }
function drawIn(pts, p, col, w) {
  if (p <= 0) return;
  let L = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  trace(pts); ctx.setLineDash([L * Math.min(p, 1), L]); ctx.strokeStyle = col; ctx.lineWidth = lw(w); ctx.stroke(); ctx.setLineDash([]);
}
function softBlob(cx, cy, rx, ry, col, a) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function softShadow(pts, a, blur) {
  ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = '#000'; ctx.shadowBlur = blur; ctx.shadowOffsetX = 10000;
  ctx.translate(-10000, 0); trace(pts); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
}
// glowing stroke, same treatment as the dome rim
function glowStroke(pts, LT, flash, bloom, w = 3, close = false) {
  ctx.save();
  if (LT < .99) { trace(pts, close); ctx.strokeStyle = '#4b5463'; ctx.lineWidth = lw(w); ctx.lineCap = 'round'; ctx.stroke(); }
  ctx.globalAlpha = LT; ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = (12 + flash * 40 + bloom * 20) * K * cam.zoom;
  trace(pts, close); ctx.strokeStyle = '#fff'; ctx.lineWidth = lw(w + flash * 2.5); ctx.lineCap = 'round'; ctx.stroke(); ctx.stroke(); ctx.restore();
}
function glowFill(pts, LT, flash, bloom) {
  ctx.save(); poly(pts, '#3a424e', null, 1, 1 - LT);
  ctx.globalAlpha = LT; ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = (12 + flash * 40 + bloom * 20) * K * cam.zoom;
  trace(pts); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
}

// ---------- palette ----------
const EDGE = 'rgba(228,232,237,.24)', GL = 'rgba(228,232,237,.45)';
function box(x, y, z, w, d, h, top, left, right, a = 1, edge = EDGE) {
  poly3([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left, edge, 1, a);
  poly3([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right, edge, 1, a);
  poly3([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top, edge, 1, a);
}
// box clipped to world x in [clipA, clipB] (parts passing through the cabinet slots)
function cbox(x0, x1, y, z, d, h, top, front, right, clipA, clipB, a = 1, edge = EDGE) {
  const xa = Math.max(x0, clipA), xb = Math.min(x1, clipB);
  if (xb - xa < .5 || a <= 0) return null;
  poly3([[xa, y + d, z], [xb, y + d, z], [xb, y + d, z + h], [xa, y + d, z + h]], front, edge, 1, a);
  if (x1 <= clipB + .01) poly3([[x1, y, z], [x1, y + d, z], [x1, y + d, z + h], [x1, y, z + h]], right, edge, 1, a);
  poly3([[xa, y, z + h], [xb, y, z + h], [xb, y + d, z + h], [xa, y + d, z + h]], top, edge, 1, a);
  return [xa, xb];
}
// draw on a top face in local units (u along x from x0, v along y from y0), clipped to the visible slice
function onTop(x0, y0, z, w, d, clipA, clipB, a, fn) {
  const xa = Math.max(x0, clipA), xb = Math.min(x0 + w, clipB);
  if (xb - xa < .5 || a <= 0) return;
  ctx.save(); trace(PP([[xa, y0, z], [xb, y0, z], [xb, y0 + d, z], [xa, y0 + d, z]])); ctx.clip();
  const o = P(x0, y0, z), u = P(x0 + 1, y0, z), v = P(x0, y0 + 1, z);
  ctx.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
  ctx.globalAlpha = a; fn(); ctx.restore();
}
function vcyl(cx, cy, z, r, h, side, top, a = 1, edge = EDGE) {
  const b = circ(cx, cy, z, r), t = circ(cx, cy, z + h, r);
  poly(hull3(b.concat(t)), side, edge, 1, a);
  poly3(t, top, edge, 1, a);
}
const metalH = (stops) => (pts) => grad(pts, stops, 'h');
function lerpCol(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}
// a small Data Matrix style code, fixed pattern
const DM = (() => { const n = 12, m = []; let s = 7; for (let y = 0; y < n; y++) { const r = []; for (let x = 0; x < n; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; r.push(x === 0 || y === n - 1 ? 1 : (y === 0 ? x % 2 === 0 : x === n - 1 ? y % 2 === 1 : (s >> 16) & 1)); } m.push(r); } return m; })();
function drawDM(x, y, size, col) { const c = size / DM.length; ctx.fillStyle = col; DM.forEach((r, j) => r.forEach((v, i) => { if (v) ctx.fillRect(x + i * c, y + j * c, c + .02, c + .02); })); }

// ---------- scene parts ----------
const ZB = 110, ZT = 490;
let beltShift = 0;
function belt(x0, x1, a) {
  box(x0, 110, 96, x1 - x0, 80, 14, '#1c222b', '#323a46', '#252b35', a);
  const s = beltShift % 30;
  for (let x = x0 + 14 + s; x < x1; x += 30) line3([x, 113, 110], [x, 187, 110], '#2b333f', 1.1, a);
}
function legs(x, a) { for (const y of [112, 170]) box(x, y, 0, 14, 14, 96, '#4a5463', '#323a46', '#252b35', a); }
function slotFrame(x, a) {
  if (a <= 0) return;
  const f = PP([[x, 104, ZB], [x, 104, 178], [x, 196, 178], [x, 196, ZB]]);
  ctx.globalAlpha = a; ctx.beginPath(); f.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
  ctx.strokeStyle = '#8a94a3'; ctx.lineWidth = lw(3); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = lw(1); ctx.stroke(); ctx.globalAlpha = 1;
}
function greenFrame(pts, a) {
  if (a <= 0) return;
  ctx.save(); ctx.shadowColor = 'rgba(32,178,92,.9)'; ctx.shadowBlur = 14 * K * cam.zoom;
  poly(pts, null, `rgba(32,178,92,${a})`, 2, 1); ctx.restore();
}
const rectTop = (x0, y0, x1, y1, z) => PP([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);

// ================= families =================
// each: focus (world point the intro zooms on), part(), under(), over(), read(), screen(), fp (light footprint on the belt)
const FAMS = {};

// ---- BAR: two low-angle bar lights along the belt, engraved anodised plate (dark field) ----
FAMS.bar = {
  label: 'bar light', focus: [210, 150, 140], fp: [210, 150, 80, .45],
  part(cx, lit, A, B, a, flash) {
    const x0 = cx - 36, x1 = cx + 36, y = 121, d = 58, z = 110, h = 9;
    if (!cbox(x0, x1, y, z, d, h, lerpCol('#151a21', '#1d232c', lit), '#232a33', '#1a1f27', A, B, a)) return;
    onTop(x0, y, z + h, 72, d, A, B, a, () => {
      const ink = lerpCol('#20262f', '#f2f5f8', lit);
      // engraved serial lines and a small 2D code
      ctx.fillStyle = ink;
      for (const [yy, len] of [[10, 40], [17, 30], [24, 36]]) for (let u = 0, k = 0; u < len; k++) { const w = 2 + (k * 7 % 5); ctx.fillRect(8 + u, yy, w, 3.2); u += w + 1.4; }
      drawDM(48, 30, 18, ink);
      if (lit > .2) { ctx.globalAlpha *= lit * .35; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 72, 2); ctx.fillRect(0, d - 2, 72, 2); }
    });
    if (flash > 0) poly(rectTop(Math.max(x0, A), y, Math.min(x1, B), y + d, z + h), '#ffffff', null, 1, a * flash * .2);
  },
  read(cx, a) { greenFrame(rectTop(cx + 9, 148, cx + 35, 176, 119.2), a); },
  under(LT, flash, bloom) { // back bar (behind the part), low angle
    for (const x of [148, 272]) box(x - 3, 35, 110, 6, 6, 22, '#6b7585', '#454e5b', '#363d48');
    box(140, 30, 132, 140, 16, 14, '#5a6371', '#3a424e', '#2a313b');
    glowFill(PP([[142, 46, 134], [278, 46, 134], [278, 46, 144], [142, 46, 144]]), LT, flash, bloom);
    poly3([[142, 46, 134], [278, 46, 144], [250, 126, 119.5], [170, 126, 119.5]], (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createLinearGradient(0, b, 0, d); g.addColorStop(0, `rgba(255,255,255,${.24 * LT + flash * .5})`); g.addColorStop(1, 'rgba(219,230,255,0)'); return g; }, null);
  },
  over(LT, flash, bloom) { // front bar
    poly3([[142, 256, 140], [278, 256, 140], [250, 176, 119.5], [170, 176, 119.5]], (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createLinearGradient(0, d, 0, b); g.addColorStop(0, `rgba(255,255,255,${.2 * LT + flash * .5})`); g.addColorStop(1, 'rgba(219,230,255,0)'); return g; }, null);
    for (const x of [148, 272]) box(x - 3, 261, 110, 6, 6, 22, '#6b7585', '#454e5b', '#363d48');
    box(140, 256, 132, 140, 16, 14, '#5a6371', '#3a424e', '#2a313b');
    glowStroke(PP([[143, 257, 145], [277, 257, 145]]), LT, flash, bloom, 2.6);
    const c = P(210, 150, 140); softBlob(c[0], c[1], 300 * K * cam.zoom, 180 * K * cam.zoom, 'rgba(235,242,255,A)', bloom * .8);
  },
  screen(Wd, Hd) {
    ctx.fillStyle = '#1a1f27'; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    ctx.fillStyle = '#e9edf2'; for (const [yy, len] of [[16, 40], [24, 30], [32, 36]]) ctx.fillRect(16, yy, len, 4);
    drawDM(66, 15, 34, '#e9edf2');
  }
};

// ---- RING: ring light around the lens, label on top of a carton ----
FAMS.ring = {
  label: 'ring light', focus: [210, 150, 262], fp: [210, 150, 95, .6],
  part(cx, lit, A, B, a, flash) {
    const x0 = cx - 32, x1 = cx + 32, y = 124, d = 52, z = 110, h = 34;
    if (!cbox(x0, x1, y, z, d, h, lerpCol('#7a6648', '#d2b98f', lit), lerpCol('#5a4a34', '#a88f66', lit * .6), lerpCol('#4a3d2b', '#8e7752', lit * .6), A, B, a)) return;
    onTop(x0, y, z + h, 64, d, A, B, a, () => {
      ctx.fillStyle = lerpCol('#9aa1ab', '#ffffff', lit); ctx.fillRect(10, 8, 44, 36);
      const ink = lerpCol('#59616d', '#0b1424', lit);
      ctx.fillStyle = ink; ctx.fillRect(14, 12, 18, 2.4); ctx.fillRect(14, 17, 14, 2); ctx.fillRect(14, 21, 16, 2);
      drawDM(34, 12, 17, ink);
      ctx.fillRect(14, 33, 36, 1.6); ctx.fillRect(14, 37, 28, 1.6);
      // tape seam
      ctx.globalAlpha *= .5; ctx.fillStyle = lerpCol('#5a4a34', '#b89f74', lit); ctx.fillRect(0, 24, 10, 4); ctx.fillRect(54, 24, 10, 4);
    });
    if (flash > 0) poly(rectTop(Math.max(x0, A), y, Math.min(x1, B), y + d, z + h), '#ffffff', null, 1, a * flash * .25);
  },
  read(cx, a) { greenFrame(rectTop(cx + 0, 134, cx + 20, 154, 144.2), a); },
  under() {},
  over(LT, flash, bloom) {
    const cone = hull3(circ(210, 150, 262, 46).concat(circ(210, 150, 150, 40)));
    poly(cone, (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createLinearGradient(0, b, 0, d); g.addColorStop(0, `rgba(255,255,255,${.2 * LT + flash * .55})`); g.addColorStop(1, 'rgba(219,230,255,0)'); return g; }, null);
    // ring body (annulus) under the lens
    const o0 = circ(210, 150, 262, 48), o1 = circ(210, 150, 274, 48);
    poly(hull3(o0.concat(o1)), metalH([[0, '#2a313b'], [.45, '#6b7585'], [1, '#2a313b']]), EDGE);
    poly3(circ(210, 150, 274, 24), '#0b1017', null); poly3(circ(210, 150, 262, 24), null, `rgba(255,255,255,${.5 * LT})`, 1.5);
    ctx.save(); const ring = PP(o1), hole = PP(circ(210, 150, 274, 24)); ctx.beginPath(); ring.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); hole.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = metalH([[0, '#3a424e'], [.5, '#7b8595'], [1, '#3a424e']])(ring); ctx.fill('evenodd'); ctx.strokeStyle = EDGE; ctx.lineWidth = lw(1); ctx.stroke(); ctx.restore();
    const yd = cam.yaw / D2R;
    glowStroke(PP(circ(210, 150, 262, 48, 60, -45 - yd, 135 - yd)), LT, flash, bloom, 3);
    const c = P(210, 150, 200); softBlob(c[0], c[1], 320 * K * cam.zoom, 230 * K * cam.zoom, 'rgba(235,242,255,A)', bloom);
  },
  screen(Wd, Hd) { ctx.fillStyle = '#e9edf2'; ctx.fillRect(8, 8, Wd - 16, Hd - 28); ctx.fillStyle = '#0b1424'; ctx.fillRect(16, 16, 30, 4); ctx.fillRect(16, 24, 22, 3); ctx.fillRect(16, 31, 26, 3); drawDM(60, 14, 36, '#0b1424'); }
};

// ---- BACKLIGHT: panel under a glass section of the belt, gasket silhouette ----
FAMS.backlight = {
  label: 'backlight', focus: [210, 150, 112], fp: null, ownBelt: true,
  holes: [[14, 14, 6], [58, 14, 6], [14, 46, 6], [58, 46, 6], [36, 30, 11]],
  part(cx, lit, A, B, a, flash) {
    const x0 = cx - 36, x1 = cx + 36, y = 120, d = 60, z = 110, h = 3;
    const sil = clamp(lit);
    if (!cbox(x0, x1, y, z, d, h, lerpCol('#9aa3af', '#0c1118', sil), lerpCol('#6b7585', '#0c1118', sil), lerpCol('#5a6371', '#0c1118', sil), A, B, a)) return;
    onTop(x0, y, z + h, 72, d, A, B, a, () => {
      for (const [u, v, r] of this.holes) {
        ctx.beginPath(); ctx.arc(u, v, r, 0, Math.PI * 2);
        ctx.fillStyle = lerpCol('#1c222b', '#ffffff', sil); ctx.fill();
        if (sil > .05) { ctx.save(); ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = 10 * sil * K * cam.zoom; ctx.fill(); ctx.restore(); }
      }
    });
    if (flash > 0) poly(rectTop(Math.max(x0, A), y, Math.min(x1, B), y + d, z + h), '#ffffff', null, 1, a * flash * .15);
  },
  read(cx, a) {
    if (a <= 0) return;
    const z = 113.2, x0 = cx - 36, y0 = 120;
    for (const [u, v, r] of this.holes) greenFrame(PP(circ(x0 + u, y0 + v, z, r + 2.5, 28)), a);
    ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([lw(4), lw(3)]); greenFrame(PP([[x0 + 14, y0 + 14, z], [x0 + 58, y0 + 46, z]]), a); ctx.restore();
  },
  under(LT, flash, bloom) {
    // belt in two halves, the light panel and glass in between
    belt(0, 150, 1); belt(270, 420, 1);
    box(150, 110, 92, 120, 80, 14, lerpCol('#2a313b', '#f4f7fb', LT), '#3a424e', '#2a313b');
    const top = PP([[150, 110, 106], [270, 110, 106], [270, 190, 106], [150, 190, 106]]);
    ctx.save(); ctx.globalAlpha = LT; ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = (18 + flash * 40 + bloom * 20) * K * cam.zoom; trace(top); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    poly3([[150, 110, 110], [270, 110, 110], [270, 190, 110], [150, 190, 110]], 'rgba(228,232,237,.06)', GL, .8);
    const c = P(210, 150, 140); softBlob(c[0], c[1], 260 * K * cam.zoom, 170 * K * cam.zoom, 'rgba(235,242,255,A)', bloom * .9);
  },
  over(LT, flash) { const c = P(210, 150, 115); softBlob(c[0], c[1], 150 * K * cam.zoom, 90 * K * cam.zoom, 'rgba(240,245,255,A)', flash * .6); },
  screen(Wd, Hd) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    ctx.fillStyle = '#0c1118'; ctx.fillRect(30, 13, 50, 42);
    ctx.fillStyle = '#ffffff'; for (const [u, v, r] of [[39, 22, 4], [71, 22, 4], [39, 46, 4], [71, 46, 4], [55, 34, 7]]) { ctx.beginPath(); ctx.arc(u, v, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#20B25C'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(55, 34, 8.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#20B25C'; ctx.font = '700 6px Archivo, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Ø 22.00', 82, 37);
  }
};

// ---- COAXIAL: housing with beam splitter between camera and a polished plate ----
FAMS.coaxial = {
  label: 'coaxial light', focus: [215, 150, 228], fp: [210, 150, 40, .7],
  part(cx, lit, A, B, a, flash) {
    const R = 31, z = 110, h = 2.5, cy = 150;
    if (a <= 0 || cx + R < A || cx - R > B) return;
    const cl = (pts) => pts.map((q) => [Math.min(Math.max(q[0], A), B), q[1], q[2]]);
    const top = cl(circ(cx, cy, z + h, R, 64)), bot = cl(circ(cx, cy, z, R, 64));
    poly(hull3(top.concat(bot)), lerpCol('#3a424e', '#9aa3af', lit), EDGE, 1, a);
    poly3(top, (pts) => { const [x0, y0, x1, y1] = bbox(pts); const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, lerpCol('#1e2531', '#e6ebf1', lit)); g.addColorStop(.45, lerpCol('#2c2a44', '#f6f8fb', lit)); g.addColorStop(.7, lerpCol('#1d3340', '#dfe6ee', lit)); g.addColorStop(1, lerpCol('#1a1f27', '#eef1f5', lit)); return g; }, EDGE, 1, a);
    onTop(cx - R, cy - R, z + h, 2 * R, 2 * R, A, B, a, () => {
      ctx.beginPath(); ctx.arc(R, R, R - .8, 0, Math.PI * 2); ctx.clip();
      // die grid
      ctx.strokeStyle = lerpCol('#39414e', '#aab3bf', lit); ctx.lineWidth = .35;
      for (let k = -R; k <= R; k += 7) { ctx.beginPath(); ctx.moveTo(R + k, 0); ctx.lineTo(R + k, 2 * R); ctx.moveTo(0, R + k); ctx.lineTo(2 * R, R + k); ctx.stroke(); }
      // glare streaks when unlit
      const g = 1 - lit; if (g > .01) { ctx.save(); ctx.globalAlpha *= g * .8; ctx.fillStyle = '#c9d0d9'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(24, 0); ctx.lineTo(8, 2 * R); ctx.lineTo(-2, 2 * R); ctx.fill(); ctx.restore(); }
      // laser-scribed ID near the flat
      drawDM(R - 4, 2 * R - 14, 9, lerpCol('#353c47', '#0b1424', lit));
      ctx.fillStyle = lerpCol('#353c47', '#0b1424', lit); ctx.fillRect(R - 11, 2 * R - 12, 6, 1.4); ctx.fillRect(R - 11, 2 * R - 9, 5, 1.4); ctx.fillRect(R + 6, 2 * R - 12, 5, 1.4);
    });
    if (flash > 0) poly(PP(top), '#ffffff', null, 1, a * flash * .18);
  },
  read(cx, a) { greenFrame(rectTop(cx - 13, 164, cx + 13, 178, 112.7), a); },
  under() {},
  over(LT, flash, bloom) {
    // light column down to the part
    const col = hull3(circ(210, 150, 200, 22).concat(circ(210, 150, 118, 24)));
    poly(col, (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createLinearGradient(0, b, 0, d); g.addColorStop(0, `rgba(255,255,255,${.28 * LT + flash * .6})`); g.addColorStop(1, 'rgba(219,230,255,.02)'); return g; }, null);
    // housing: back faces, splitter, front glass
    const x = 180, y = 120, z = 200, s = 60;
    poly3([[x, y, z], [x + s, y, z], [x + s, y, z + s], [x, y, z + s]], '#1a2029', EDGE);
    poly3([[x, y, z], [x, y + s, z], [x, y + s, z + s], [x, y, z + s]], '#151b24', EDGE);
    poly3([[x, y, z], [x + s, y, z + s], [x + s, y + s, z + s], [x, y + s, z]], `rgba(190,215,255,${.18 + .3 * LT})`, 'rgba(228,232,237,.5)', 1);
    poly3([[x, y + s, z], [x + s, y + s, z], [x + s, y + s, z + s], [x, y + s, z + s]], 'rgba(228,232,237,.07)', GL, 1);
    poly3([[x + s, y, z], [x + s, y + s, z], [x + s, y + s, z + s], [x + s, y, z + s]], '#3a424e', EDGE);
    poly3([[x, y, z + s], [x + s, y, z + s], [x + s, y + s, z + s], [x, y + s, z + s]], '#5a6371', EDGE);
    vcyl(210, 150, z + s, 14, 292 - z - s, metalH([[0, '#2a313b'], [.5, '#5a6371'], [1, '#2a313b']]), '#454d59');
    // aperture on the bottom glows
    glowStroke(PP(circ(210, 150, 200, 22, 40, -45 - cam.yaw / D2R, 135 - cam.yaw / D2R)), LT, flash, bloom, 2.4);
    // LED module on the right side
    box(x + s, y + 8, z + 10, 22, s - 16, s - 20, '#6b7585', '#454e5b', '#363d48');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = P(x + s + 22, y + 16 + i * 9.5, z + 18 + j * 11); ctx.save(); ctx.globalAlpha = .4 + .6 * LT; ctx.fillStyle = lerpCol('#2a313b', '#ffffff', LT); ctx.shadowColor = '#fff'; ctx.shadowBlur = 8 * LT * K * cam.zoom; ctx.beginPath(); ctx.arc(c[0], c[1], 1.6 * K * cam.zoom, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    const c = P(210, 150, 160); softBlob(c[0], c[1], 220 * K * cam.zoom, 200 * K * cam.zoom, 'rgba(235,242,255,A)', bloom * .9);
  },
  screen(Wd, Hd) {
    ctx.fillStyle = '#e9edf2'; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    ctx.strokeStyle = '#aab3bf'; ctx.lineWidth = .6; for (let x = 12; x < Wd - 8; x += 9) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, Hd - 20); ctx.stroke(); } for (let y = 12; y < Hd - 20; y += 9) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(Wd - 8, y); ctx.stroke(); }
    ctx.fillStyle = '#fbfcfd'; ctx.fillRect(28, 16, 54, 30); drawDM(58, 19, 22, '#0b1424'); ctx.fillStyle = '#0b1424'; ctx.fillRect(32, 22, 20, 3); ctx.fillRect(32, 29, 16, 3); ctx.fillRect(32, 36, 18, 3);
  }
};

// ---- SPOT: spot light on an arm, aimed from a distance at a small connector ----
const SP_HEAD = [286, 72, 232], SP_T = [210, 150, 142];
FAMS.spot = {
  label: 'spot light', focus: [250, 110, 190], fp: [183, 178, 20, .7],
  part(cx, lit, A, B, a, flash) {
    const x0 = cx - 34, x1 = cx + 34, y = 122, d = 56, z = 110, h = 32;
    if (!cbox(x0, x1, y, z, d, h, '#3a424e', '#2a313b', '#232a33', A, B, a)) return;
    const near = clamp(1 - Math.abs(cx - 210) / 40);
    onTop(x0, y, z + h, 68, d, A, B, a, () => {
      const L = lit * near;
      // pool of light
      const pu = 210 - x0, pv = 150 - y;
      if (lit > 0) { const g = ctx.createRadialGradient(pu, pv, 0, pu, pv, 17); g.addColorStop(0, `rgba(255,255,255,${.55 * lit})`); g.addColorStop(.75, `rgba(255,255,255,${.35 * lit})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 68, d); }
      // socket with 4 pins
      ctx.fillStyle = lerpCol('#151a21', '#2a313b', L); ctx.fillRect(25, 19, 18, 18);
      ctx.strokeStyle = lerpCol('#4b5463', '#cfd5dd', L); ctx.lineWidth = 1; ctx.strokeRect(25, 19, 18, 18);
      for (const [u, v] of [[30, 24], [38, 24], [30, 32], [38, 32]]) { ctx.beginPath(); ctx.arc(u, v, 1.8, 0, Math.PI * 2); ctx.fillStyle = lerpCol('#5a6371', '#ffe6a8', L); ctx.fill(); }
      ctx.fillStyle = '#5a6371'; ctx.fillRect(6, 6, 14, 2); ctx.fillRect(6, 10, 10, 2);
    });
  },
  read(cx, a) { greenFrame(rectTop(cx - 11, 139, cx + 11, 161, 142.2), a); },
  under() {},
  over(LT, flash, bloom) {
    const dv = SP_T.map((v, i) => v - SP_HEAD[i]); const L = Math.hypot(...dv), u = dv.map((v) => v / L);
    const back = SP_HEAD.map((v, i) => v - u[i] * 32);
    // where the axis meets the part top (z 142) or the belt (z 110)
    const hz = this.hitZ ?? 142, k = (SP_HEAD[2] - hz) / -u[2], hit = SP_HEAD.map((v, i) => v + u[i] * k);
    const beam = hull(PP(circAx(SP_HEAD, dv, 11).concat(circAx(hit, dv, 15))));
    poly(beam, (pts) => { const p0 = P(...SP_HEAD), p1 = P(...hit); const g = ctx.createLinearGradient(p0[0], p0[1], p1[0], p1[1]); g.addColorStop(0, `rgba(255,255,255,${.32 * LT + flash * .5})`); g.addColorStop(1, `rgba(219,230,255,${.06 * LT})`); return g; }, null);
    line3([406, 14, 330], [back[0], back[1], back[2] + 4], '#6b7585', 4);
    // square body, round beam: the lens faces away, so a halo shows around the front edge
    
    const sb = circAx(back, dv, 21, 4), sh = circAx(SP_HEAD, dv, 21, 4);
    const area = (q) => { let A = 0; for (let i = 0; i < q.length; i++) { const p = q[i], r = q[(i + 1) % q.length]; A += p[0] * r[1] - r[0] * p[1]; } return A; };
    const faces = [];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; faces.push([sb[i], sb[j], sh[j], sh[i]]); }
    faces.push(sb.slice().reverse(), sh.slice());
    const ref = area(PP(faces[4])) > 0 ? 1 : -1;
    const shades = ['#7b8595', '#5a6371', '#3a424e', '#4b5463', '#454e5b', '#454e5b'];
    faces.forEach((f, i) => { const q = PP(f); if (area(q) * ref > 0) poly(q, shades[i], EDGE); });
    glowStroke(PP(sh), LT * .8, flash, bloom, 1.6, true);
    for (let j = 1; j < 3; j++) { const r = circAx(back.map((v, i) => v + u[i] * j * 6), dv, 21.1, 4); for (let i = 0; i < 4; i++) { const p = PP([r[i], r[(i + 1) % 4]]); const f = PP([sb[i], sb[(i + 1) % 4], sh[(i + 1) % 4], sh[i]]); if (area(f) * ref > 0) { ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.strokeStyle = 'rgba(11,20,36,.55)'; ctx.lineWidth = lw(.9); ctx.stroke(); } } }
    const c = P(...SP_HEAD); softBlob(c[0], c[1], 110 * K * cam.zoom, 110 * K * cam.zoom, 'rgba(235,242,255,A)', bloom * .9);
    const f = P(...hit); softBlob(f[0], f[1], 60 * K * cam.zoom, 36 * K * cam.zoom, 'rgba(255,250,235,A)', .35 * LT + flash * .5);
  },
  screen(Wd, Hd) {
    ctx.fillStyle = '#2a313b'; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    const g = ctx.createRadialGradient(55, 34, 0, 55, 34, 24); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    ctx.strokeStyle = '#cfd5dd'; ctx.lineWidth = 1; ctx.strokeRect(43, 22, 24, 24);
    ctx.fillStyle = '#ffe6a8'; for (const [u, v] of [[49, 28], [61, 28], [49, 40], [61, 40]]) { ctx.beginPath(); ctx.arc(u, v, 2.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#20B25C'; ctx.font = '700 6px Archivo, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('4/4 PINS', 72, 37);
  }
};

const F = FAMS[FAM];
// ---------- timeline ----------
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
const rv = (t, start, dur = .9) => ease(clamp((t - start) / dur));
const T_PULL0 = 1.1, T_PULL1 = 4.1, T_MOVE = 3.6;
const IGN = [[.2, 0], [.25, .75], [.3, .04], [.4, 0], [.45, .9], [.51, .2], [.56, .35], [.95, 1]];
function lightAt(t) {
  if (t <= IGN[0][0]) return 0; if (t >= IGN[IGN.length - 1][0]) return 1;
  for (let i = 1; i < IGN.length; i++) if (t < IGN[i][0]) { const [ta, va] = IGN[i - 1], [tb, vb] = IGN[i]; return va + (vb - va) * (t - ta) / (tb - ta); }
  return 1;
}
const SPEED = 75, SPACING = 280, N = 4, XMIN = -340, SPAN = N * SPACING;
let STILL = null, t0 = performance.now(), prevX = null, partNo = 18402, lastScan = -10;
function canXs(t) {
  const tau = Math.max(0, t - T_MOVE);
  const off = SPEED * (tau - .9 * (1 - Math.exp(-tau / .9)));
  beltShift = off;
  const xs = [];
  for (let k = 0; k < N; k++) { let x = 210 + (k - 1) * SPACING + off; x = ((x - XMIN) % SPAN + SPAN) % SPAN + XMIN; xs.push(x); }
  return xs;
}
const FOCUS = isoF(...F.focus);

function frame(now) {
  const t = STILL !== null ? STILL : reduce ? 30 : (now - t0) / 1000;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const pull = reduce ? 1 : ease(clamp((t - T_PULL0) / (T_PULL1 - T_PULL0)));
  const drift = reduce ? 0 : Math.sin(Math.max(0, t - T_PULL1) / 9) * 1.6 * clamp((t - T_PULL1) / 3);
  cam.zoom = 3.3 + (ZF - 3.3) * pull;
  cam.yaw = (-28 + 28 * pull + drift) * D2R;
  cam.fX = FOCUS[0] + (FOC[0] - FOCUS[0]) * pull; cam.fY = FOCUS[1] + (FOC[1] - FOCUS[1]) * pull;

  const bg = ctx.createRadialGradient(W * .55, H * .45, 0, W * .55, H * .45, Math.max(W, H) * .75);
  bg.addColorStop(0, '#131c2b'); bg.addColorStop(.55, '#0a111d'); bg.addColorStop(1, '#050a12');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const R = {
    camera: rv(t, 1.2, .7), cabinet: rv(t, 1.55, .7), glass: rv(t, 1.9, .8), frame: rv(t, 2.25, .7), outside: rv(t, 2.55, .7),
    cans: rv(t, 2.85, .7), screen: rv(t, 3.15, .7), stack: rv(t, 3.35, .7), labels: rv(t, 3.8, .8)
  };
  if (reduce) for (const k in R) R[k] = 1;
  const drop = (r) => (1 - r) * 60;

  const xs = canXs(t);
  if (prevX) xs.forEach((x, i) => { if (prevX[i] < 210 && x >= 210 && x - prevX[i] < 100) { lastScan = t; partNo++; } });
  prevX = xs;
  const since = t - lastScan;
  const flash = since >= 0 && since < 1.4 ? Math.exp(-since / .22) : 0;
  const LT = reduce ? 1 : lightAt(t);
  const bloom = LT * (.14 + .55 * Math.exp(-Math.max(0, t - .6) / 1.0));
  const litOf = (x) => clamp(1 - (Math.abs(x - 210) - 30) / 60);
  const fadeOf = (x) => clamp((x + 300) / 60) * clamp((690 - x) / 60);
  const visCan = (x) => (Math.abs(x - 210) < 1 && t < T_MOVE ? 1 : R.cans) * fadeOf(x);
  const part = (x, l, A, B, a, fl) => F.part.call(F, x, l, A, B, a, fl);

  ZOFF = 0; softShadow(PP([[-300, -20, 0], [720, -20, 0], [720, 330, 0], [-300, 330, 0]]), .5 * R.outside, 28 * K * cam.zoom);

  ZOFF = drop(R.outside); legs(-250, R.outside); belt(-280, 0, R.outside);
  ZOFF = 0; xs.forEach((x) => part(x, 0, -1e9, 0, visCan(x) * R.outside, 0));

  ZOFF = drop(R.cabinet);
  box(0, 0, 0, 420, 300, ZB, '#3d4654', '#2a313c', '#1f252e', R.cabinet);
  poly3([[0, 0, ZB], [420, 0, ZB], [420, 0, ZT], [0, 0, ZT]], '#151b24', EDGE, 1, R.cabinet);
  { const wall = PP([[0, 0, ZB], [0, 300, ZB], [0, 300, ZT], [0, 0, ZT]]), hole = PP([[0, 104, ZB], [0, 104, 178], [0, 196, 178], [0, 196, ZB]]);
    ctx.globalAlpha = R.cabinet; ctx.beginPath(); wall.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); hole.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
    ctx.fillStyle = '#11161e'; ctx.fill('evenodd'); ctx.strokeStyle = EDGE; ctx.lineWidth = lw(1); ctx.stroke(); ctx.globalAlpha = 1;
    slotFrame(0, R.cabinet); }
  ZOFF = 0;
  const pool = P(210, 150, 180);
  softBlob(pool[0], pool[1], 300 * K * cam.zoom, 190 * K * cam.zoom, 'rgba(219,230,255,A)', (.16 * LT + flash * .12) * Math.max(R.cabinet, .6));
  ZOFF = drop(R.cabinet); box(0, 0, ZB, 14, 14, ZT - ZB, '#6b7585', '#454e5b', '#363d48', R.cabinet);

  ZOFF = 0;
  if (!F.ownBelt) belt(0, 420, 1);
  if (FAM === 'spot') F.hitZ = xs.some((x) => Math.abs(x - 210) < 34) ? 142 : 110;
  F.under(LT, flash, bloom);
  if (F.fp && !(FAM === 'spot' && F.hitZ !== 110)) {
    const [fx, fy, fr, fa] = F.fp;
    const fp = PP([[fx - fr * 1.3, 112, 110.5], [fx + fr * 1.3, 112, 110.5], [fx + fr * 1.3, 188, 110.5], [fx - fr * 1.3, 188, 110.5]]);
    const c0 = P(fx, fy, 110.5);
    const g = ctx.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], fr * K * cam.zoom); g.addColorStop(0, `rgba(255,255,255,${fa * LT + flash * .4})`); g.addColorStop(1, 'rgba(255,255,255,0)'); poly(fp, g, null);
  }

  let readCan = null;
  xs.forEach((x) => {
    const near = litOf(x), l = clamp(near * LT + flash * .25 * near);
    part(x, l, 0, 420, visCan(x), Math.abs(x - 210) < 60 ? flash * 1.6 : 0);
    if (Math.abs(x - 210) < 40) readCan = x;
  });
  if (readCan !== null && since >= 0 && since < .9) F.read.call(F, readCan, (since < .1 ? since / .1 : 1) * clamp((.9 - since) / .3));

  F.over(LT, flash, bloom);
  ZOFF = drop(R.camera);
  vcyl(210, 150, 292, 18, 24, '#2a313b', '#454d59', R.camera);
  box(188, 128, 316, 44, 44, 62, '#8a94a3', '#5a6371', '#454d59', R.camera);
  ZOFF = 0;

  const gR = PP([[420, 0, ZB], [420, 300, ZB], [420, 300, ZT], [420, 0, ZT]]);
  const gL = PP([[0, 300, ZB], [420, 300, ZB], [420, 300, ZT], [0, 300, ZT]]);
  const gp = clamp(R.glass * 1.6), gf = clamp(R.glass * 2 - 1);
  { const hole = PP([[420, 104, ZB], [420, 104, 178], [420, 196, 178], [420, 196, ZB]]);
    ctx.globalAlpha = gf; ctx.beginPath(); gR.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); hole.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
    ctx.fillStyle = 'rgba(228,232,237,.045)'; ctx.fill('evenodd'); ctx.globalAlpha = 1; drawIn(gR, gp, GL, 1); }
  poly(gL, 'rgba(228,232,237,.045)', null, 1, gf); drawIn(gL, gp, GL, 1);
  slotFrame(420, gf);

  ZOFF = drop(R.outside); legs(640, R.outside); belt(420, 700, R.outside);
  ZOFF = 0; xs.forEach((x) => part(x, 0, 420, 1e9, visCan(x) * R.outside, 0));

  for (const [a, b, w] of [[[60, 300, 430], [200, 300, 140], 10], [[110, 300, 430], [230, 300, 190], 4], [[420, 60, 430], [420, 170, 150], 10], [[420, 110, 430], [420, 200, 230], 4]]) line3(a, b, '#ffffff', w, .03 * gf);

  ZOFF = drop(R.frame);
  for (const [x, y] of [[406, 286], [406, 0], [0, 286]]) box(x, y, ZB, 14, 14, ZT - ZB, '#6b7585', '#454e5b', '#363d48', R.frame);
  const top = PP([[0, 0, ZT], [420, 0, ZT], [420, 300, ZT], [0, 300, ZT]]);
  poly(top, 'rgba(228,232,237,.06)', null, 1, R.frame); drawIn(top, R.frame, GL, 1.2);
  for (const [x, y, w, d] of [[0, 0, 420, 14], [0, 286, 420, 14], [0, 0, 14, 300], [406, 0, 14, 300]]) box(x, y, ZT, w, d, 10, '#7b8595', '#4d5664', '#3a414c', R.frame);

  ZOFF = drop(R.stack);
  const green = since >= 0 && since < 1.8 ? clamp(Math.min(since / .08, (1.8 - since) / .5)) : 0;
  vcyl(380, 40, 500, 9, 40, '#3a424e', '#5a6371', R.stack);
  vcyl(380, 40, 540, 12, 18, metalH([[0, '#2a313b'], [.5, '#5a6371'], [1, '#2a313b']]), '#5a6371', R.stack);
  vcyl(380, 40, 558, 12, 18, metalH([[0, lerpCol('#2a313b', '#2f9a5a', green)], [.5, lerpCol('#4b5463', '#6fe3a0', green)], [1, lerpCol('#2a313b', '#2f9a5a', green)]]), lerpCol('#5a6371', '#a7f0c6', green), R.stack);
  if (green > 0) { const s = P(380, 40, 567); softBlob(s[0], s[1], 46 * K * cam.zoom, 46 * K * cam.zoom, 'rgba(32,178,92,A)', .55 * green * R.stack); }

  ZOFF = drop(R.screen);
  box(420, 40, 372, 40, 10, 10, '#5a6371', '#3a424e', '#2a313b', R.screen);
  poly3([[460, 120, 420], [460, 10, 420], [460, 10, 340], [460, 120, 340]], '#0b1424', '#8a94a3', 1.2, R.screen);
  if (R.screen > 0) {
    const o = P(460, 120, 420), u = P(460, 119, 420), v = P(460, 120, 419);
    ctx.save(); ctx.globalAlpha = R.screen;
    ctx.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
    const Wd = 110, Hd = 80;
    ctx.save(); ctx.beginPath(); ctx.rect(8, 8, Wd - 16, Hd - 28); ctx.clip(); F.screen.call(F, Wd, Hd); ctx.restore();
    const sweep = since >= 0 && since < .35 ? since / .35 : -1;
    if (sweep >= 0) { ctx.fillStyle = 'rgba(32,178,92,.85)'; ctx.fillRect(8 + (Wd - 16) * sweep - 1, 8, 2, Hd - 28); }
    const ok = since < .35 ? 0 : clamp((since - .35) / .15);
    ctx.globalAlpha = R.screen * (t < T_MOVE + 1 ? 1 : ok);
    ctx.fillStyle = '#20B25C'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(8, Hd - 16, 30, 10, 5) : ctx.rect(8, Hd - 16, 30, 10); ctx.fill();
    ctx.fillStyle = '#050E1F'; ctx.font = '700 7px Archivo, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('OK', 23, Hd - 8.5);
    ctx.globalAlpha = R.screen; ctx.fillStyle = '#A7B3C6'; ctx.font = '400 7px Archivo, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('PART ' + String(partNo).replace(/(\d{2})(\d{3})$/, '$1 $2'), Wd - 8, Hd - 8.5);
    ctx.restore();
  }
  ZOFF = 0;
  if (!reduce && STILL === null && running) requestAnimationFrame(frame);
}

function start() { resize(); t0 = performance.now(); prevX = null; partNo = 18402; lastScan = -10; requestAnimationFrame(frame); }
if (replayBtn) replayBtn.addEventListener('click', () => { if (reduce) return; t0 = performance.now(); prevX = null; lastScan = -10; partNo = 18402; });
cv.__still = (sec, scanAt) => { resize(); STILL = sec; prevX = null; lastScan = scanAt ?? -10; frame(0); };
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 13px Archivo'), document.fonts.load('400 13px Archivo')]) : Promise.resolve()).then(start, start);
}

{ const c = document.querySelector('canvas[data-family]'); if (c) levanAnim(c, c.dataset.family, document.getElementById('heroReplay')); }
