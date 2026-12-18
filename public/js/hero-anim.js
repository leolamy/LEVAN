(() => {
'use strict';
const cv = document.getElementById('heroAnim') || document.querySelector('canvas#stage');
if (!cv) return;
const HERO = cv.id === 'heroAnim';
const ZF = HERO ? 1.32 : 1, FOC = HERO ? [92, -48] : [150, -10];
let running = true;
const ctx = cv.getContext('2d');
const replayBtn = document.getElementById('replay') || document.getElementById('heroReplay');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C30 = Math.cos(Math.PI / 6), D2R = Math.PI / 180;
let W = 0, H = 0, K = 1, DPR = 1;
const cam = { zoom: 1, yaw: 0, fX: 150, fY: -10 };
let ZOFF = 0;            // world z offset for the group being drawn (drop-in reveal)
let LW = 1;              // line width factor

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

// ---------- geometry ----------
function circ(cx, cy, z, r, n = 48, a0 = 0, a1 = 360) {
  const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D2R; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); } return o;
}
function circX(x, cy, cz, r, n = 40) { const o = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; o.push([x, cy + r * Math.cos(a), cz + r * Math.sin(a)]); } return o; }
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
function drawIn(pts, p, col, w) { // stroke an outline progressively
  if (p <= 0) return;
  let L = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  trace(pts); ctx.setLineDash([L * Math.min(p, 1), L]); ctx.strokeStyle = col; ctx.lineWidth = lw(w); ctx.stroke(); ctx.setLineDash([]);
}
function softBlob(cx, cy, rx, ry, col, a) { // halo without filters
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

// ---------- palette ----------
const EDGE = 'rgba(228,232,237,.24)', GL = 'rgba(228,232,237,.45)';
function box(x, y, z, w, d, h, top, left, right, a = 1, edge = EDGE) {
  poly3([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left, edge, 1, a);
  poly3([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right, edge, 1, a);
  poly3([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top, edge, 1, a);
}
function vcyl(cx, cy, z, r, h, side, top, a = 1, edge = EDGE) {
  const b = circ(cx, cy, z, r), t = circ(cx, cy, z + h, r);
  poly(hull3(b.concat(t)), side, edge, 1, a);
  poly3(t, top, edge, 1, a);
}
const metalH = (stops) => (pts) => grad(pts, stops, 'h');

// ---------- scene parts ----------
const ZB = 110, ZT = 490;
let beltShift = 0;
function belt(x0, x1, a) {
  box(x0, 110, 96, x1 - x0, 80, 14, '#1c222b', '#323a46', '#252b35', a);
  const s = beltShift % 30;
  for (let x = x0 + 14 + s; x < x1; x += 30) line3([x, 113, 110], [x, 187, 110], '#2b333f', 1.1, a);
}
function legs(x, a) { for (const y of [112, 170]) box(x, y, 0, 14, 14, 96, '#4a5463', '#323a46', '#252b35', a); }

const BARS = [2.2, 1, 3, 1, 1.4, 1, 2.6, 1.4, 1, 2.2, 3, 1, 1.4, 2.2, 1];
function lerpCol(a, b, t) { // '#rrggbb'
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}
// a can lying on its side, axis along the belt; drawn between world x clipA..clipB
function can(cx, lit, clipA, clipB, a, flash) {
  const cy = 150, r = 27, L = 88, zc = 110 + r;
  const x0 = Math.max(cx - L / 2, clipA), x1 = Math.min(cx + L / 2, clipB);
  if (x1 - x0 < 0.5 || a <= 0) return;
  const S = (xx, t) => P(xx, cy + r * Math.cos(t * D2R), zc + r * Math.sin(t * D2R));
  const sil = hull3(circX(x0, cy, zc, r).concat(circX(x1, cy, zc, r)));
  const A = S(cx, 135), B = S(cx, -45);
  const mk = (stops) => { const g = ctx.createLinearGradient(A[0], A[1], B[0], B[1]); for (const [o, c] of stops) g.addColorStop(o, c); return g; };
  poly(sil, mk([[0, '#1f252e'], [.2, '#4b5463'], [.42, '#cfd5dd'], [.5, '#f4f6f8'], [.6, '#6f7987'], [.85, '#2f3641'], [1, '#1b2129']]), EDGE, 1, a);
  if (lit > 0) poly(sil, mk([[0, '#7d8796'], [.2, '#e9edf2'], [.45, '#ffffff'], [.7, '#e4e8ed'], [1, '#8a94a3']]), null, 1, a * lit);
  // label + barcode on the curved body
  const lx0 = Math.max(cx - 22, x0), lx1 = Math.min(cx + 22, x1);
  if (lx1 - lx0 > 1) {
    const patch = []; for (let t = 18; t <= 122; t += 4) patch.push(S(lx0, t)); for (let t = 122; t >= 18; t -= 4) patch.push(S(lx1, t));
    poly(patch, lerpCol('#c9cfd8', '#ffffff', lit), 'rgba(11,20,36,.25)', .8, a);
    const ink = lerpCol('#4b5463', '#0b1424', lit);
    const bx0 = Math.max(cx - 17, x0), bx1 = Math.min(cx + 17, x1);
    if (bx1 > bx0) {
      let t = 26; ctx.globalAlpha = a; ctx.strokeStyle = ink; ctx.lineCap = 'butt';
      for (const w of BARS) {
        const tm = t + w / 2, p1 = S(bx0, tm), p2 = S(bx1, tm);
        ctx.lineWidth = lw(Math.max(.4, w * .95 * Math.pow(Math.abs(Math.cos((tm - 45) * D2R)), .6)));
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); t += w * 2.6 + 2.2;
      }
      ctx.globalAlpha = 1;
    }
  }
  // metallic glare washes the code out until the dome light takes over
  const g = 1 - lit;
  if (g > 0.01) for (const [ta, tb, op] of [[52, 68, .85], [74, 78, .45]]) {
    const band = []; for (let t = ta; t <= tb; t += 2) band.push(S(x0 + 2, t)); for (let t = tb; t >= ta; t -= 2) band.push(S(x1 - 2, t));
    poly(band, '#ffffff', null, 1, a * op * g);
  }
  if (flash > 0) poly(sil, '#ffffff', null, 1, a * flash * .35);
  // lid end (only when the real end is inside this slice)
  if (cx + L / 2 <= clipB + .01) {
    const e = cx + L / 2;
    poly3(circX(e, cy, zc, r), lerpCol('#8a94a3', '#d4d9e0', lit), EDGE, 1, a);
    poly3(circX(e + .1, cy, zc, r - 4), null, 'rgba(11,20,36,.3)', 1, a);
    poly3(circX(e + .1, cy, zc, r - 9), lerpCol('#a3acb8', '#ffffff', lit), 'rgba(11,20,36,.2)', .8, a);
  }
}
function readBox(cx, a) { // the camera's read frame around the code
  if (a <= 0) return;
  const r = 27, zc = 137, S = (xx, t) => P(xx, 150 + r * Math.cos(t * D2R), zc + r * Math.sin(t * D2R));
  const pts = []; for (let t = 20; t <= 120; t += 5) pts.push(S(cx - 20, t)); for (let t = 120; t >= 20; t -= 5) pts.push(S(cx + 20, t));
  ctx.save(); ctx.shadowColor = 'rgba(32,178,92,.9)'; ctx.shadowBlur = 14 * K * cam.zoom;
  poly(pts, null, `rgba(32,178,92,${a})`, 2, 1); ctx.restore();
}

function slotFrame(x, a) {
  if (a <= 0) return;
  const f = PP([[x, 104, ZB], [x, 104, 178], [x, 196, 178], [x, 196, ZB]]);
  ctx.globalAlpha = a; ctx.beginPath(); f.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
  ctx.strokeStyle = '#8a94a3'; ctx.lineWidth = lw(3); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = lw(1); ctx.stroke(); ctx.globalAlpha = 1;
}
// ---------- timeline ----------
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rv = (t, start, dur = .9) => ease(clamp((t - start) / dur));
const T_PULL0 = 1.1, T_PULL1 = 4.1, T_MOVE = 3.6;
// the dome switching on: a short flicker, then full light
const IGN = [[.2, 0], [.25, .75], [.3, .04], [.4, 0], [.45, .9], [.51, .2], [.56, .35], [.95, 1]];
function lightAt(t) {
  if (t <= IGN[0][0]) return 0; if (t >= IGN[IGN.length - 1][0]) return 1;
  for (let i = 1; i < IGN.length; i++) if (t < IGN[i][0]) { const [ta, va] = IGN[i - 1], [tb, vb] = IGN[i]; return va + (vb - va) * (t - ta) / (tb - ta); }
  return 1;
}
const SPEED = 75, SPACING = 280, N = 4, XMIN = -340, SPAN = N * SPACING;
let STILL = null, t0 = performance.now(), lastT = 0, scans = [], prevX = null, partNo = 18402, lastScan = -10;

function canXs(t) {
  const tau = Math.max(0, t - T_MOVE);
  const off = SPEED * (tau - .9 * (1 - Math.exp(-tau / .9)));
  beltShift = off;
  const xs = [];
  for (let k = 0; k < N; k++) { let x = 210 + (k - 1) * SPACING + off; x = ((x - XMIN) % SPAN + SPAN) % SPAN + XMIN; xs.push(x); }
  return xs;
}

function frame(now) {
  const t = STILL !== null ? STILL : reduce ? 30 : (now - t0) / 1000;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // camera move: close on the dome, then pull back and turn
  const pull = reduce ? 1 : ease(clamp((t - T_PULL0) / (T_PULL1 - T_PULL0)));
  const drift = reduce ? 0 : Math.sin(Math.max(0, t - T_PULL1) / 9) * 1.6 * clamp((t - T_PULL1) / 3);
  cam.zoom = 3.3 + (ZF - 3.3) * pull;
  cam.yaw = (-28 + 28 * pull + drift) * D2R;
  const dome = [52, -48];
  cam.fX = dome[0] + (FOC[0] - dome[0]) * pull; cam.fY = dome[1] + (FOC[1] - dome[1]) * pull;

  // background
  const bg = ctx.createRadialGradient(W * .55, H * .45, 0, W * .55, H * .45, Math.max(W, H) * .75);
  bg.addColorStop(0, '#131c2b'); bg.addColorStop(.55, '#0a111d'); bg.addColorStop(1, '#050a12');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const R = {
    camera: rv(t, 1.2, .7), cabinet: rv(t, 1.55, .7), glass: rv(t, 1.9, .8), frame: rv(t, 2.25, .7), outside: rv(t, 2.55, .7),
    cans: rv(t, 2.85, .7), screen: rv(t, 3.15, .7), stack: rv(t, 3.35, .7), labels: rv(t, 3.8, .8)
  };
  if (reduce) for (const k in R) R[k] = 1;
  const drop = (r) => (1 - r) * 60;

  // cans and scan events
  const xs = canXs(t);
  if (prevX) xs.forEach((x, i) => { if (prevX[i] < 210 && x >= 210 && x - prevX[i] < 100) { scans.push(t); lastScan = t; partNo++; } });
  prevX = xs;
  const since = t - lastScan;
  const flash = since >= 0 && since < 1.4 ? Math.exp(-since / .22) : 0;
  const LT = reduce ? 1 : lightAt(t);
  const bloom = LT * (.14 + .55 * Math.exp(-Math.max(0, t - .6) / 1.0));
  const litOf = (x) => clamp(1 - (Math.abs(x - 210) - 30) / 60);
  const fadeOf = (x) => clamp((x + 300) / 60) * clamp((690 - x) / 60);
  const visCan = (x, i) => (Math.abs(x - 210) < 1 && t < T_MOVE ? 1 : R.cans) * fadeOf(x);

  // shadow
  ZOFF = 0; softShadow(PP([[-300, -20, 0], [720, -20, 0], [720, 330, 0], [-300, 330, 0]]), .5 * R.outside, 28 * K * cam.zoom);

  // outside left
  ZOFF = drop(R.outside); legs(-250, R.outside); belt(-280, 0, R.outside);
  ZOFF = 0; xs.forEach((x, i) => can(x, 0, -1e9, 0, visCan(x, i) * R.outside, 0));

  // cabinet, back walls, back post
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

  // inner belt (always there: the can rests on it)
  ZOFF = 0; belt(0, 420, 1);
  // footprint of light on the belt
  const fp = PP([[150, 112, 110.5], [270, 112, 110.5], [270, 188, 110.5], [150, 188, 110.5]]);
  const c0 = P(210, 150, 110.5);
  { const g = ctx.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], 90 * K * cam.zoom); g.addColorStop(0, `rgba(255,255,255,${.6 * LT + flash * .4})`); g.addColorStop(1, 'rgba(255,255,255,0)'); poly(fp, g, null); }

  // cans inside the machine
  let readCan = null;
  xs.forEach((x, i) => {
    const near = litOf(x), l = clamp(near * LT + flash * .25 * near);
    can(x, l, 0, 420, visCan(x, i), Math.abs(x - 210) < 60 ? flash * 1.6 : 0);
    if (Math.abs(x - 210) < 40) readCan = x;
  });
  if (readCan !== null && since >= 0 && since < .9) readBox(readCan, (since < .1 ? since / .1 : 1) * clamp((.9 - since) / .3));

  // dome light: cone, hemisphere, glowing rim, camera
  const cone = hull3(circ(210, 150, 222, 62).concat(circ(210, 150, 166, 34)));
  poly(cone, (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createLinearGradient(0, b, 0, d); g.addColorStop(0, `rgba(255,255,255,${.22 * LT + flash * .6})`); g.addColorStop(1, 'rgba(219,230,255,0)'); return g; }, null);
  const dp = [];
  for (let a = 0; a < 360; a += 10) for (let e = 0; e <= 90; e += 15) { const rr = 70 * Math.cos(e * D2R); dp.push([210 + rr * Math.cos(a * D2R), 150 + rr * Math.sin(a * D2R), 222 + 70 * Math.sin(e * D2R)]); }
  const dh = hull3(dp);
  poly(dh, (pts) => { const [a, b, c, d] = bbox(pts); const g = ctx.createRadialGradient(a + (c - a) * .38, b + (d - b) * .3, 0, a + (c - a) * .38, b + (d - b) * .3, Math.max(c - a, d - b) * .75); g.addColorStop(0, lerpCol('#3a424e', '#eef1f5', LT)); g.addColorStop(.55, lerpCol('#232a34', '#a9b2be', LT)); g.addColorStop(1, lerpCol('#141920', '#4d5664', LT)); return g; }, EDGE);
  { const yd = cam.yaw / D2R, rim = PP(circ(210, 150, 222, 70, 60, -45 - yd, 135 - yd)); ctx.save(); if (LT < .99) { trace(rim, false); ctx.strokeStyle = '#4b5463'; ctx.lineWidth = lw(3); ctx.stroke(); } ctx.globalAlpha = LT; ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = (12 + flash * 40 + bloom * 20) * K * cam.zoom; trace(rim, false); ctx.strokeStyle = '#fff'; ctx.lineWidth = lw(3 + flash * 2.5); ctx.stroke(); ctx.stroke(); ctx.restore(); }
  { const c = P(210, 150, 190); softBlob(c[0], c[1], 340 * K * cam.zoom, 240 * K * cam.zoom, 'rgba(235,242,255,A)', bloom); const f = P(210, 150, 170); softBlob(f[0], f[1], 200 * K * cam.zoom, 140 * K * cam.zoom, 'rgba(240,245,255,A)', flash * .7); }
  ZOFF = drop(R.camera);
  vcyl(210, 150, 292, 18, 24, '#2a313b', '#454d59', R.camera);
  box(188, 128, 316, 44, 44, 62, '#8a94a3', '#5a6371', '#454d59', R.camera);
  ZOFF = 0;

  // glass panels: outline draws itself, then the pane settles in
  const gR = PP([[420, 0, ZB], [420, 300, ZB], [420, 300, ZT], [420, 0, ZT]]);
  const gL = PP([[0, 300, ZB], [420, 300, ZB], [420, 300, ZT], [0, 300, ZT]]);
  const gp = clamp(R.glass * 1.6), gf = clamp(R.glass * 2 - 1);
  { const hole = PP([[420, 104, ZB], [420, 104, 178], [420, 196, 178], [420, 196, ZB]]);
    ctx.globalAlpha = gf; ctx.beginPath(); gR.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); hole.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
    ctx.fillStyle = 'rgba(228,232,237,.045)'; ctx.fill('evenodd'); ctx.globalAlpha = 1; drawIn(gR, gp, GL, 1); }
  poly(gL, 'rgba(228,232,237,.045)', null, 1, gf); drawIn(gL, gp, GL, 1);
  slotFrame(420, gf);

  // outside right
  ZOFF = drop(R.outside); legs(640, R.outside); belt(420, 700, R.outside);
  ZOFF = 0; xs.forEach((x, i) => can(x, 0, 420, 1e9, visCan(x, i) * R.outside, 0));

  // glass streaks
  for (const [a, b, w] of [[[60, 300, 430], [200, 300, 140], 10], [[110, 300, 430], [230, 300, 190], 4], [[420, 60, 430], [420, 170, 150], 10], [[420, 110, 430], [420, 200, 230], 4]]) line3(a, b, '#ffffff', w, .03 * gf);

  // front posts and top frame
  ZOFF = drop(R.frame);
  for (const [x, y] of [[406, 286], [406, 0], [0, 286]]) box(x, y, ZB, 14, 14, ZT - ZB, '#6b7585', '#454e5b', '#363d48', R.frame);
  const top = PP([[0, 0, ZT], [420, 0, ZT], [420, 300, ZT], [0, 300, ZT]]);
  poly(top, 'rgba(228,232,237,.06)', null, 1, R.frame); drawIn(top, R.frame, GL, 1.2);
  for (const [x, y, w, d] of [[0, 0, 420, 14], [0, 286, 420, 14], [0, 0, 14, 300], [406, 0, 14, 300]]) box(x, y, ZT, w, d, 10, '#7b8595', '#4d5664', '#3a414c', R.frame);

  // stack light: goes green on every good read
  ZOFF = drop(R.stack);
  const green = since >= 0 && since < 1.8 ? clamp(Math.min(since / .08, (1.8 - since) / .5)) : 0;
  vcyl(380, 40, 500, 9, 40, '#3a424e', '#5a6371', R.stack);
  vcyl(380, 40, 540, 12, 18, metalH([[0, '#2a313b'], [.5, '#5a6371'], [1, '#2a313b']]), '#5a6371', R.stack);
  vcyl(380, 40, 558, 12, 18, metalH([[0, lerpCol('#2a313b', '#2f9a5a', green)], [.5, lerpCol('#4b5463', '#6fe3a0', green)], [1, lerpCol('#2a313b', '#2f9a5a', green)]]), lerpCol('#5a6371', '#a7f0c6', green), R.stack);
  if (green > 0) { const s = P(380, 40, 567); softBlob(s[0], s[1], 46 * K * cam.zoom, 46 * K * cam.zoom, 'rgba(32,178,92,A)', .55 * green * R.stack); }

  // operator screen
  ZOFF = drop(R.screen);
  box(420, 40, 372, 40, 10, 10, '#5a6371', '#3a424e', '#2a313b', R.screen);
  poly3([[460, 120, 420], [460, 10, 420], [460, 10, 340], [460, 120, 340]], '#0b1424', '#8a94a3', 1.2, R.screen);
  if (R.screen > 0) {
    const o = P(460, 120, 420), u = P(460, 119, 420), v = P(460, 120, 419);
    ctx.save(); ctx.globalAlpha = R.screen;
    ctx.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
    const Wd = 110, Hd = 80;
    ctx.fillStyle = '#e9edf2'; ctx.fillRect(8, 8, Wd - 16, Hd - 28);
    let xx = 16; ctx.fillStyle = '#0b1424';
    for (const w of BARS) { ctx.fillRect(xx, 16, w * 1.55, Hd - 46); xx += w * 1.55 + 2.1; }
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

  // labels
  if (R.labels > 0 && !HERO) {
    const L = [[[150, 190, 222], -330, 130, '01', 'LEVAN dome light', 'Built into your machine', 'end'],
      [[188, 172, 350], -250, -170, '02', 'Camera', 'Reads under every light condition', 'end'],
      [[460, 10, 380], 130, -30, '03', 'Operator screen', 'Every part checked, every result kept', 'start'],
      [[654, 184, 60], 110, 70, '04', 'Your production line', 'Runs 24/7, the light keeps up', 'start']];
    L.forEach((l, i) => {
      const a = clamp(R.labels * 1.6 - i * .2); if (a <= 0) return;
      const [x, y] = P(...l[0]); const s = K; const ex = x + l[1] * s * a, ey = y + l[2] * s * a, dir = l[6] === 'start' ? 1 : -1;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#E4E8ED'; ctx.beginPath(); ctx.arc(x, y, 2.6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(167,179,198,.7)'; ctx.lineWidth = Math.max(1, s); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.lineTo(ex + 28 * s * dir, ey); ctx.stroke();
      ctx.textAlign = l[6] === 'start' ? 'left' : 'right';
      ctx.font = `600 condensed ${13 * s}px Archivo, sans-serif`; ctx.fillStyle = '#E4E8ED';
      if ('letterSpacing' in ctx) ctx.letterSpacing = (1.5 * s) + 'px';
      ctx.fillText(l[3] + '  ' + l[4].toUpperCase(), ex + 36 * s * dir, ey - 2 * s);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.font = `400 ${13 * s}px Archivo, sans-serif`; ctx.fillStyle = '#A7B3C6';
      ctx.fillText(l[5], ex + 36 * s * dir, ey + 16 * s);
      ctx.globalAlpha = 1;
    });
  }
  lastT = t;
  if (!reduce && STILL === null && running) requestAnimationFrame(frame);
}

function start() { resize(); t0 = performance.now(); scans = []; prevX = null; partNo = 18402; lastScan = -10; requestAnimationFrame(frame); }
if (replayBtn) replayBtn.addEventListener('click', () => { if (reduce) return; t0 = performance.now(); prevX = null; lastScan = -10; partNo = 18402; });
window.__levanAt = (sec) => { t0 = performance.now() - sec * 1000; };
window.__levanStill = (sec, scanAt) => { STILL = sec; prevX = null; lastScan = scanAt ?? -10; frame(0); }; // deterministic stills for checks
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 13px Archivo'), document.fonts.load('400 13px Archivo')]) : Promise.resolve()).then(start, start);
})();
