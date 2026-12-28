/* Lighting lab on /lighting-techniques: a 3D scene you can turn, and the picture the camera takes.
   One WebGL context draws both. The camera picture is computed from the shape of each light:
   for every pixel, where does the surface reflect to, and is there light in that direction? */
(() => {
  "use strict";
  const lab = document.getElementById("lab");
  if (!lab) return;
  const DATA = JSON.parse(document.getElementById("labData").textContent);
  const $ = (s) => lab.querySelector(s), $$ = (s) => [...lab.querySelectorAll(s)];
  const LI = ["back", "ring", "dome", "coax", "low", "spot", "uv", "sky"], AI = ["codes", "edges", "print", "laser", "scratch", "hole", "uv", "thread", "pouch", "rubber", "pcb", "hidden"];
  const st = { app: "codes", light: "ring", shown: "ring", pow: 1 };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveal = document.getElementById("labBest");

  /* ---------- controls and texts (work without WebGL too) ---------- */
  const WORD = { b: "Best choice", o: "Can work", n: "Poor choice" };
  function texts() {
    const a = DATA.apps[st.app], v = a.r[st.light], best = LI.find((l) => a.r[l][0] === "b");
    $$("[data-app]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.app === st.app)));
    $$("[data-light]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.light === st.light)));
    $(".lab-verdict").dataset.v = v[0]; $(".lab-cam").dataset.v = v[0];
    $("#labWord").textContent = WORD[v[0]]; $("#labText").textContent = v[1];
    const L = DATA.lights[v[0] === "b" ? st.light : best];
    // on phones the buttons scroll sideways: keep the chosen one in view
    $$('[aria-pressed="true"]').forEach((b) => { const box = b.parentElement; if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: b.offsetLeft - box.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" }); });
    reveal.hidden = v[0] === "b"; $("#labLink").hidden = v[0] !== "b";
    $("#labLink").href = L.href; $("#labLinkT").textContent = "See " + L.more;
  }
  let switchT = -9, dirty = true, kick = () => {};
  function set(app, light) {
    const changed = app !== st.app;
    if (changed) { st.app = app; if (light) st.light = light; st.shown = st.light; switchT = now() - .3; } // a new part keeps the light in use
    else if (light && light !== st.light) { st.light = light; switchT = now(); }
    texts(); dirty = true; kick();
  }
  const now = () => performance.now() / 1000;
  $$("[data-app]").forEach((b) => b.addEventListener("click", () => set(b.dataset.app)));
  $$("[data-light]").forEach((b) => b.addEventListener("click", () => set(st.app, b.dataset.light)));
  reveal.addEventListener("click", () => set(st.app, LI.find((l) => DATA.apps[st.app].r[l][0] === "b")));
  // "Try it in 3D": pick the scenario, then glide back up to the lab
  let glideId = 0;
  function glideTo(el) {
    const y0 = scrollY, y1 = Math.max(0, el.getBoundingClientRect().top + y0 - 92), d = y1 - y0, id = ++glideId, t0 = performance.now(), dur = Math.min(1500, Math.max(700, Math.abs(d) * .4));
    if (calm) { scrollTo(0, y1); return; }
    const step = (t) => { if (id !== glideId) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); scrollTo(0, y0 + d * (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)); if (p < 1) requestAnimationFrame(step); else switchT = now(); };
    requestAnimationFrame(step);
  }
  for (const n of ["wheel", "touchstart"]) addEventListener(n, () => { glideId++; }, { passive: true });
  document.querySelectorAll("[data-try]").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); set(a.dataset.try); $(`[data-app="${a.dataset.try}"]`).focus({ preventScroll: true }); glideTo(lab); }));
  document.querySelectorAll(".ap-table a").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); glideTo(document.querySelector(a.getAttribute("href"))); }));

  /* ---------- WebGL ---------- */
  const glc = document.createElement("canvas");
  const gl = glc.getContext("webgl", { antialias: true, alpha: false });
  const sceneC = $("#labScene"), camC = $("#labCam");
  if (!gl) { lab.classList.add("no-gl"); texts(); window.labReady = true; return; }
  gl.getExtension("OES_standard_derivatives");
  const s2 = sceneC.getContext("2d"), c2 = camC.getContext("2d");
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.bindAttribLocation(p, 1, "n"); gl.linkProgram(p);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }

  /* ---------- the picture the camera takes ---------- */
  const FIELD = 64;
  const DEEP = `// light that gets down the hole (radius 12, depth 40) to a point q at depth d
float into(vec2 q, vec2 k, float d){ return 1.-smoothstep(11.4,12.6,length(q+k*d)); }
float deep(int L, vec2 q, float d){
  if(L==1){ float s=0.; for(int i=0;i<24;i++){float a=float(i)*.2618; s+=into(q,(vec2(31.*cos(a),31.*sin(a))-q)/(95.+d),d);} return s/24.*9025./((95.+d)*(95.+d)); }
  if(L==2||L==7){ float s=0.,o=L==2?14./(69.+d):14./(38.+d); for(int i=0;i<12;i++){float a=float(i)*.5236; vec2 u=vec2(cos(a),sin(a)); for(int j=0;j<6;j++){float k=o+.06*(float(j)+.5); s+=into(q,u*k,d)*k*.06;}} return s*.1667; }
  if(L==3) return .62*(1.-smoothstep(8.,12.,length(q)));
  if(L==5) return 1.05*(1.-smoothstep(10.2,13.8,length(q+vec2(.16,-.053)*d)))+.3*d/40.;
  return 0.; }
`;
  const camP = prog("attribute vec3 a;varying vec2 v;void main(){v=a.xy*.5+.5;gl_Position=vec4(a.xy,0.,1.);}", `
precision highp float; varying vec2 v; uniform sampler2D T; uniform int app, light; uniform float pow_, neutral, time;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// how much light comes from direction r at point p; b = blur from the roughness of the surface
float spec(int L, vec2 p, vec3 r, float b){
  float e=max(r.z,.02), k=1./(1.+b*5.);
  if(L==1||L==6){ vec2 q=p+r.xy/e*95.; float d=length(q),w=2.+b*90.; float a=smoothstep(22.-w,22.+w*.2,d)*(1.-smoothstep(40.-w*.2,40.+w,d));
    float led=mix(.72+.42*cos(atan(q.y,q.x)*22.),1.,clamp(b*9.,0.,1.)); return r.z>0.?a*led*3.2*k:0.; }
  if(L==2){ vec3 c=vec3(p,-6.); float B=dot(c,r),C=dot(c,c)-62.*62.; vec3 q=c+r*(-B+sqrt(max(B*B-C,0.))); float o=smoothstep(8.5-b*8.,10.5+b*30.,length(q.xy)+step(q.z,0.)*50.); return smoothstep(-.12-b,.05+b,r.z)*mix(1.,o,app==0?.1:app==1?.4:app==8?.2:1.-b*1.4)*.98; }
  if(L==3){ float a=acos(clamp(r.z,-1.,1.)); return (1.-smoothstep(.09,.16+b*1.3,a))*1.0/(1.+b*1.2); }
  if(L==4){ float el=atan(r.z,length(r.xy)); float az=atan(r.y,r.x); float w=.07+b*1.1; return exp(-pow((el-.3)/(.17+w),2.))*(.62+.38*cos(az*4.))*2.0/(1.+b*1.6); }
  if(L==5){ vec3 s=app==5?vec3(.158,-.052,.986):normalize(vec3(.52,-.3,.8)); float c=acos(clamp(dot(r,s),-1.,1.)); return exp(-pow(c/(.07+b*.9),2.))*4.*k; }
  if(L==7){ vec2 q=p+r.xy/e*38.; float w=2.+b*60.,s=max(abs(q.x),abs(q.y)); float o=smoothstep(9.-b*8.,11.+b*30.,length(q)); return (1.-smoothstep(88.-w,88.+w,s))*step(0.,r.z)*mix(1.,o,app==0?.1:app==1?.4:app==8?.2:1.-b*1.4)*.98; }
  return 0.; }
float diff(int L, vec2 p, vec3 n){
  if(L==1||L==6){ float s=0.; for(int i=0;i<12;i++){float a=float(i)*.5236; vec3 l=vec3(31.*cos(a)-p.x,31.*sin(a)-p.y,95.); s+=max(dot(n,normalize(l)),0.)*9900./dot(l,l);} return s/12.; }
  if(L==2) return .92*(.62+.38*n.z);
  if(L==7) return .92*(.5+.5*n.z);
  if(L==3) return .5*n.z*n.z;
  if(L==4){ float s=0.; for(int i=0;i<4;i++){float a=float(i)*1.5708; vec3 l=vec3(66.*cos(a)-p.x,66.*sin(a)-p.y,16.); s+=max(dot(n,normalize(l)),0.)*2100./dot(l,l);} return s*.62; }
  if(L==5&&app==5) return 1.1*max(dot(n,vec3(.158,-.052,.986)),0.)*(1.-smoothstep(14.,21.,length(p)));
  if(L==5) return max(dot(n,normalize(vec3(.52,-.3,.8))),0.)*1.45*exp(-dot(p,p)/700.);
  return 0.; }
${DEEP}void main(){
  vec2 p=(v-.5)*${FIELD}.; vec4 t=texture2D(T,v); float ink=t.b, m=smoothstep(.4,.6,t.a);
  vec2 nn=(t.rg-.5019)*2.; float alb=.6, rough=.3, metal=0., sh=1.;
  float br=ns(vec2(p.x*.7,p.y*26.)), g=ns(p*7.);
  if(app==0){ nn=vec2(p.x/24.,0.); alb=mix(.8,.03,ink); rough=.07; metal=.42; }
  if(app==1){ nn+=vec2((ns(vec2(p.x*1.2,p.y*16.))-.5)*.05,(br-.5)*.24); alb=.3; rough=.2; metal=.8; }
  if(app==2){ alb=mix(.8+.06*g,.05,ink); rough=.8; metal=.03; }
  if(app==3){ nn+=vec2(0.,(br-.5)*.02); alb=mix(.05,.24,ink); rough=mix(.03,.6,ink); metal=mix(.86,.1,ink); }
  if(app==4){ nn+=vec2(0.,(br-.5)*.05); alb=.07; rough=light==4?.17:.07; metal=.85; }
  if(app==5){ nn+=vec2(0.,(br-.5)*.05); alb=mix(.46+.05*g,.05,ink); rough=.55; metal=.12; }
  if(app==6){ alb=.42+.05*g-.02*ink; rough=mix(.5,.09,ink); metal=mix(.05,.16,ink); }
  if(app==7){ nn.y+=(br-.5)*.03; alb=.12; rough=.12; metal=.8; }
  if(app==8){ alb=mix(.2,.03,ink); rough=mix(.1,.5,ink); metal=mix(.82,.04,ink); }
  if(app==9){ alb=.035+.012*g; rough=.3; metal=light==4?.22:.06; }
  if(app==10){ nn+=vec2(0.,(g-.5)*.02*ink); alb=mix(.11,.05,ink); rough=mix(.25,.05,ink); metal=mix(.05,.86,ink); }
  if(app==11){ float pr=t.r; nn=vec2(0.); alb=mix(.8+.05*g,.05,pr); rough=.8; metal=.03; }
  nn=clamp(nn,-.97,.97); vec3 n=normalize(vec3(nn,sqrt(max(1.-dot(nn,nn),.03))));
  vec3 r=reflect(vec3(0,0,-1),n);
  float c;
  if(light==0){ c=m>.5?.025:.93; c=mix(.93,.025,m); }
  else if(light==6){ c=.02; if(app==6) c+=ink*(.8+.25*ns(p*.7))+.05*exp(-3.*(1.-ink)); if(app==11) c+=ink*(.85+.15*g)*(1.-.8*t.r); }
  else {
    c=(alb*(1.-metal*.6)*diff(light,p,n)+metal*spec(light,p,r,rough)*(1.-(app==0?ink*(light==2||light==7?.9:.3):0.)))+.012;
    float bg=light==4?.02:.05; c=mix(bg,c,m);
  }
  if(light==4&&m>.5){ if(app==3) c=c*2.6-.02; if(app==4) c=c*2.1-.05; if(app==9) c=c*3.4-.03; }
  float hz=length(p), well=0.;
  if(app==5&&hz<12.2){ // look down the hole: bore wall, then the screw at the bottom
    float d=139.*(12./max(hz,.1)-1.); vec2 q=p*(139.+min(d,40.))/139.; float a=0.;
    if(d<40.){ a=(.3+.1*ns(vec2(d*3.,2.)))*(light==5?.55:.5)*deep(light,q*.97,d)*(1.-.4*d/40.)+(light==4||light==6?0.:.2*exp(-d/5.)); alb=.12; }
    else { float r2=length(q); vec2 h2=abs(q); float hex=max(h2.x*.866+h2.y*.5,h2.y), head=1.-smoothstep(9.3,9.6,r2), sock=1.-smoothstep(4.2,4.45,hex);
      alb=mix(.05,mix(.62+.06*ns(q*vec2(2.,9.))-.16*smoothstep(8.3,9.3,r2),.04,sock),head); a=alb*deep(light,q,40.); }
    well=1.-smoothstep(11.8,12.2,hz); if(light!=0) c=mix(c,a+.012,well); metal=0.; }
  c*=pow_;
  float N=mix(.08,alb*(1.-metal*.3)*(.55+.45*n.z)+metal*.34,m)*.8; c=mix(c,N,neutral);
  c=1.-exp(-c*1.55); c=c/.80; c+=(h(v*611.+fract(time))-.5)*.022*(1.-neutral);
  gl_FragColor=vec4(vec3(clamp(c,0.,1.)),mix(1.,m,step(.001,neutral))); }`);

  /* ---------- parts, drawn flat then turned into slopes ---------- */
  const N = 512, texs = {};
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function matrix(x, X, Y, S, n, seed) { const r = rnd(seed), c = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i === 0 || j === n - 1 || (j === 0 && i % 2 === 0) || (i === n - 1 && j % 2 === 1) || (i > 0 && j > 0 && i < n - 1 && j < n - 1 && r() > .5)) x.fillRect(X + i * c, Y + j * c, c + .4, c + .4); }
  function layer(fn) { const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#000"; x.fillRect(0, 0, N, N); x.fillStyle = x.strokeStyle = "#fff"; x.lineCap = x.lineJoin = "round"; x.textAlign = "center"; x.textBaseline = "middle"; if (fn) fn(x); const d = x.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o; }
  function blur(a, r, times = 2) { const b = new Float32Array(a.length), w = 2 * r + 1; for (let k = 0; k < times; k++) { for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x < N; x++) { if (x + r < N) s += a[y * N + x + r]; if (x - r - 1 >= 0) s -= a[y * N + x - r - 1]; if (x >= 0) b[y * N + x] = s / w; } } for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y < N; y++) { if (y + r < N) s += b[(y + r) * N + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * N + x]; if (y >= 0) a[y * N + x] = s / w; } } } return a; }
  const rr = (x, X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.fill(); };
  const plate = (x) => rr(x, 36, 36, 440, 440, 18);
  const HOLES = [[150, 150, 44], [362, 150, 26], [362, 362, 44], [256, 256, 18]];
  const font = (w, s) => `${w} ${s}px Archivo, Arial, sans-serif`;
  const PART = {
    codes: { ink: (x) => { const w = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 1, 2, 4, 1, 2, 3, 1, 1, 3]; const g = [1, 2, 1, 1, 2], u = 300 / w.reduce((s, k, i) => s + k + (i < w.length - 1 ? g[i % 5] : 0), 0); let X = 106; w.forEach((k, i) => { x.fillRect(X, 118, k * u, 276); X += (k + g[i % 5]) * u; }); }, mask: (x) => x.fillRect(64, 26, 384, 460) },
    edges: { mask: (x) => { rr(x, 56, 56, 400, 400, 46); x.fillStyle = "#000"; HOLES.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); rr(x, 92, 338, 128, 44, 22); }, bevel: 1 },
    print: { ink: (x) => { x.font = font(800, 58); x.fillText("LOT 2047", 256, 122); x.font = font(600, 32); x.fillText("USE BY 11 / 2027", 256, 180); matrix(x, 84, 232, 176, 14, 77); x.fillRect(300, 236, 130, 14); x.fillRect(300, 268, 96, 14); x.fillRect(300, 300, 118, 14); x.fillRect(300, 332, 74, 14); x.lineWidth = 6; x.strokeRect(300, 366, 130, 40); }, mask: plate },
    laser: { ink: (x) => { matrix(x, 116, 92, 280, 16, 4242); x.font = font(700, 40); x.fillText("SN 0418-77", 256, 424); }, mask: plate },
    scratch: { height: (x) => { x.font = font(800, 104); x.fillText("LV 47", 256, 170); const r = rnd(9); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if (r() > .35) { x.beginPath(); x.arc(118 + i * 25, 262 + j * 25, 7.5, 0, 7); x.fill(); } x.lineWidth = 2.6; for (const [a, b, c, d] of [[70, 430, 300, 372], [330, 230, 452, 450], [90, 92, 170, 60], [250, 452, 440, 396]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + 14, (b + d) / 2 + 10, c, d); x.stroke(); } }, mask: plate, depth: 15 },
    hole: { ink: (x) => { for (const [a, b] of [[104, 104], [408, 104], [104, 408], [408, 408]]) { x.beginPath(); x.arc(a, b, 19, 0, 7); x.fill(); } }, height: (x) => { x.lineWidth = 5; x.beginPath(); x.arc(256, 256, 104, 0, 7); x.stroke(); for (const [a, b] of [[104, 104], [408, 104], [104, 408], [408, 408]]) { x.beginPath(); x.arc(a, b, 25, 0, 7); x.stroke(); } }, mask: plate, depth: 6 },
    uv: { ink: (x) => { x.lineWidth = 27; x.beginPath(); x.moveTo(286, 116); x.lineTo(372, 116); x.quadraticCurveTo(396, 116, 396, 140); x.lineTo(396, 372); x.quadraticCurveTo(396, 396, 372, 396); x.lineTo(140, 396); x.quadraticCurveTo(116, 396, 116, 372); x.lineTo(116, 140); x.quadraticCurveTo(116, 116, 140, 116); x.lineTo(214, 116); x.stroke(); }, bead: 1, mask: plate, depth: 15 },
    thread: { fn: (x, y) => { const R = screwR(y), s = (screwR(y + .06) - screwR(y - .06)) / .12; if (Math.abs(x) >= R) return [0, 0, 0]; const c = x / R, n = Math.hypot(1, s); return [c / n, -s / n, 1]; } },
    pouch: { ink: (x) => { x.font = font(800, 50); x.fillText("EXP 06 / 2027", 256, 206); x.fillText("LOT 7K31", 256, 274); x.fillRect(104, 322, 304, 12); x.fillRect(104, 348, 210, 12); }, mask: (x) => { x.beginPath(); x.moveTo(50, 40); for (let i = 0; i < 24; i++) x.lineTo(50 + (i + .5) * 412 / 24, i % 2 ? 48 : 34); x.lineTo(462, 40); x.lineTo(462, 472); for (let i = 24; i > 0; i--) x.lineTo(50 + (i - .5) * 412 / 24, i % 2 ? 464 : 478); x.lineTo(50, 472); x.fill(); }, relief: 1 },
    rubber: { height: (x) => { x.font = font(800, 92); x.fillText("LV 205", 256, 158); x.font = font(800, 62); x.fillText("48 26 7K", 256, 262); x.lineWidth = 9; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(84 + i * 41, 340); x.lineTo(100 + i * 41, 430); x.stroke(); } }, mask: plate, depth: -13 },
    pcb: { ink: pads, height: (x) => { x.lineWidth = 6; const T = [[[118, 172], [118, 110], [206, 110]], [[166, 172], [166, 132], [300, 132], [330, 102]], [[142, 330], [142, 400], [232, 400]], [[190, 330], [190, 372], [330, 372], [368, 410]], [[260, 220], [330, 220], [352, 242]], [[260, 280], [320, 280], [352, 312]], [[424, 150], [424, 220]], [[392, 330], [392, 280], [430, 262]]]; T.forEach((l) => { x.beginPath(); l.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.stroke(); }); x.fillStyle = "#000"; pads(x, 5); }, mask: plate, depth: 5 },
    hidden: { ink: (x) => matrix(x, 196, 206, 208, 14, 808), print: (x) => { x.font = font(800, 62); x.textAlign = "left"; x.fillText("SERIES 4", 84, 116); x.fillRect(84, 164, 300, 12); x.fillRect(84, 190, 220, 12); for (let i = 0; i < 4; i++) x.fillRect(84, 252 + i * 34, [70, 54, 78, 46][i], 12); x.lineWidth = 6; x.strokeRect(68, 66, 376, 380); }, mask: plate },
  };
  // a machine screw, seen from the side: radius at each height, in mm
  function screwR(y) { if (y < -27 || y > 26) return 0; if (y > 17) return 13 - Math.max(0, y - 25); if (y > 13.5) return 8.6; const k = Math.abs((((y + 27) / 3) % 1) * 2 - 1); return Math.min(6.7 + 2 * k, 5.6 + (y + 27) * 1.1); }
  function pads(x, grow = 0) { const g = grow; for (let i = 0; i < 6; i++) { x.fillRect(110 + i * 24 - g / 2, 172 - g, 14 + g, 44 + 2 * g); x.fillRect(110 + i * 24 - g / 2, 288 - g, 14 + g, 44 + 2 * g); } for (const [a, b, w, h] of [[206, 92, 46, 36], [352, 232, 36, 46], [352, 300, 36, 46], [232, 382, 46, 36], [404, 96, 40, 54]]) x.fillRect(a - g, b - g, w + 2 * g, h + 2 * g); for (const [a, b, R] of [[330, 102, 15], [368, 410, 17], [430, 262, 13], [96, 96, 14], [418, 420, 14]]) { x.beginPath(); x.arc(a, b, R + g, 0, 7); x.fill(); } }
  // wrinkles of the foil
  function wrinkles() { const r = rnd(31), G = Array.from({ length: 4096 }, r), o = new Float32Array(N * N), at = (i, j) => G[((j & 63) * 64 + (i & 63))], n = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / 78 + y / 210, b = y / 92 - x / 260; o[y * N + x] = 26 * (1 - Math.abs(2 * n(a, b) - 1)) + 11 * (1 - Math.abs(2 * n(a * 2.3 + 9, b * 1.9 + 4) - 1)) + 2.5 * n(a * 6, b * 6); } return blur(o, 2); }
  function partTex(id) {
    if (texs[id]) return texs[id];
    const P = PART[id], ink = layer(P.ink), mask = layer(P.mask), print = P.print && layer(P.print), o = new Uint8Array(N * N * 4);
    let H = null, k = P.depth || 0;
    if (P.height) { H = blur(layer(P.height), 3); k = -k; }
    if (P.bead) { H = blur(Float32Array.from(ink), 6); k = 8; }
    if (P.bevel) { H = blur(Float32Array.from(mask), 2); k = 5; }
    if (P.relief) { H = wrinkles(); k = 1; }
    const edge = P.bevel ? blur(Float32Array.from(mask), 1, 1) : mask;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, j = ((N - 1 - y) * N + x) * 4; let nx = 0, ny = 0;
      if (H && x > 0 && y > 0 && x < N - 1 && y < N - 1) { nx = -(H[i + 1] - H[i - 1]) * k / 2; ny = (H[i + N] - H[i - N]) * k / 2; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l; }
      let M1 = edge[i]; if (P.fn) { const q = P.fn((x / N - .5) * FIELD, (.5 - y / N) * FIELD); nx = q[0]; ny = q[1]; M1 = q[2]; }
      if (print) nx = print[i] * 2 - 1;
      o[j] = Math.max(0, Math.min(255, 128 + nx * 127)); o[j + 1] = 128 + ny * 127; o[j + 2] = ink[i] * 255; o[j + 3] = M1 * 255;
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    return (texs[id] = t);
  }
  // the lit part, reused as the surface of the part in the 3D scene
  const skin = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, skin);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skin, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- 3D meshes ---------- */
  function mesh(v) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n: v.length / 6 }; }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a) || 1, norm = (a) => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function quad(o, a, b, c, d, n) { n = n || norm(cross(sub(b, a), sub(d, a))); for (const p of [a, b, c, a, c, d]) o.push(...p, ...n); }
  function box(x0, y0, z0, x1, y1, z1, faces = "xXyYzZ") { const o = [], f = { x: [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], X: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], y: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], Y: [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], z: [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], Z: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] }; for (const k of faces) quad(o, ...f[k]); return o; }
  // profile of [radius, z] points turned around the z axis; flat = one normal per band
  function lathe(pr, seg = 64, smooth = false) { const o = []; for (let i = 0; i < pr.length - 1; i++) { const [r0, z0] = pr[i], [r1, z1] = pr[i + 1], nl = Math.hypot(z1 - z0, r1 - r0) || 1, nr = (z1 - z0) / nl, nz = -(r1 - r0) / nl; for (let k = 0; k < seg; k++) { const a = k / seg * 2 * Math.PI, b = (k + 1) / seg * 2 * Math.PI, P = (r, z, t) => [r * Math.cos(t), r * Math.sin(t), z], M = (t, r, z) => smooth ? norm([r * Math.cos(t), r * Math.sin(t), z]) : [nr * Math.cos(t), nr * Math.sin(t), nz]; for (const [r, z, t] of [[r0, z0, a], [r0, z0, b], [r1, z1, b], [r0, z0, a], [r1, z1, b], [r1, z1, a]]) o.push(...P(r, z, t), ...M(t, r, z)); } } return o; }
  function xf(v, f) { const o = []; for (let i = 0; i < v.length; i += 6) { const p = f([v[i], v[i + 1], v[i + 2]], 1), n = f([v[i + 3], v[i + 4], v[i + 5]], 0); o.push(...p, ...n); } return o; }
  const rotY = (a) => ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
  const rotZ = (a) => ([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  // square panel with a round opening, facing up (1) or down (-1)
  function holed(S, R, z, up) { const o = [], q = (a) => { const c = Math.cos(a), s = Math.sin(a), k = S / Math.max(Math.abs(c), Math.abs(s)); return [[R * c, R * s, z], [k * c, k * s, z]]; }; for (let i = 0; i < 64; i++) { const [a, b] = q(i / 32 * Math.PI), [d, c] = q((i + 1) / 32 * Math.PI); quad(o, a, b, c, d, [0, 0, up]); } return o; }
  const M = {};
  const domeP = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 1.35; domeP.push([64 * Math.cos(a), 6 + 64 * Math.sin(a)]); }
  const bar = (o) => { for (let i = 0; i < 4; i++) o.v.push(...xf(o.s, (p, w) => { let q = rotY(-.3)(p); if (w) q = add(q, [68, 0, 17]); return rotZ(i * Math.PI / 2)(q); })); return o.v; };
  const sdir = norm([.52, -.3, .8]);
  const steep = norm([.158, -.052, .986]); // the spot stands right beside the lens to look down a hole
  const toSpot = (p, w, z = sdir) => { const x = norm(cross([0, 0, 1], z)), y = cross(z, x); const q = [0, 1, 2].map((i) => x[i] * p[0] + y[i] * p[1] + z[i] * p[2]); return w ? add(q, z, 168) : q; }, toHole = (p, w) => toSpot(p, w, steep);
  Object.assign(M, {
    cam: mesh([...box(-17, -17, 168, 17, 17, 214), ...box(-6, -6, 214, 6, 6, 220)]),
    lens: mesh(lathe([[0, 140], [12.5, 140], [12.5, 152], [14.5, 152], [14.5, 164], [11, 164], [11, 168]])),
    glass: mesh(lathe([[0, 139.6], [9.5, 139.6]])), filter: mesh(lathe([[0, 136], [14, 136], [14, 139.4], [0, 139.4]])),
    ringB: mesh(lathe([[21, 96], [21, 107], [42, 107], [42, 96]])), ringF: mesh(lathe([[21, 95.6], [42, 95.6]])), ringBeam: mesh(lathe([[42, 95], [40, 0], [39, -60]])),
    domeS: mesh(lathe(domeP, 64)), domeR: mesh(lathe([[64, 2], [67, 2], [67, 8], [64, 8]])),
    skyB: mesh([...box(-88, -88, 38, 88, 88, 46, "xXyY"), ...lathe([[14, 46], [14, 38]], 40)]), skyF: mesh(holed(88, 14, 38, -1)),
    barB: mesh(bar({ v: [], s: box(0, -34, -6, 12, 34, 6) })), barF: mesh(bar({ v: [], s: box(-.4, -31, -4.2, 0, 31, 4.2, "x") })),
    coaxH: mesh(box(-34, -34, 58, 34, 34, 118, "xXyY")), coaxF: mesh(box(32.6, -29, 62, 33, 29, 114, "x")), coaxB: mesh(box(33.4, -32, 60, 42, 32, 116)),
    coaxS: mesh((() => { const o = []; quad(o, [-29, -29, 114], [29, -29, 62], [29, 29, 62], [-29, 29, 114]); return o; })()), coaxBeam: mesh(box(-29, -29, 0, 29, 29, 62, "xXyY")),
    backB: mesh(box(-54, -54, -34, 54, 54, -26)), backF: mesh(box(-50, -50, -26, 50, 50, -25.7, "Z")),
    spotB: mesh(xf(lathe([[0, 0], [10, 0], [12, 4], [12, 46], [0, 46]], 40), toSpot)), spotF: mesh(xf(lathe([[0, -.4], [9, -.4]], 40), toSpot)), spotBeam: mesh(xf(lathe([[9, 0], [17, -168]], 48), toSpot)),
    spotB2: mesh(xf(lathe([[0, 0], [9, 0], [11, 4], [11, 46], [0, 46]], 40), toHole)), spotF2: mesh(xf(lathe([[0, -.4], [8, -.4]], 40), toHole)), spotBeam2: mesh(xf(lathe([[8, 0], [10.6, -168], [10.6, -207]], 48), toHole)),
    floor: mesh(box(-260, -260, -40.2, 260, 260, -40, "Z")),
    flat: mesh(box(-32, -32, 0, 32, 32, .01, "Z")),
    block: mesh(box(-27.4, -27.4, -22, 27.4, 27.4, -.05, "xXyYz")), thin: mesh(box(-27.4, -27.4, -7, 27.4, 27.4, -.05, "xXyYz")),
    can: mesh(xf(lathe([[0, -28.7], [21, -28.7], [21.6, -27.8], [23, -27.8], [24, -26.5], [24, 26.5], [23, 27.8], [21.6, 27.8], [21, 28.7], [0, 28.7]], 72), ([x, y, z], w) => [x, z, -y - (w ? 24 : 0)])),
  });
  const meshP = prog("attribute vec3 a,n;uniform mat4 m;uniform vec3 off;varying vec3 P,Q;void main(){P=a+off;Q=n;gl_Position=m*vec4(P,1.);}", `
#extension GL_OES_standard_derivatives : enable
precision highp float; varying vec3 P,Q; uniform vec3 col,eye,lc; uniform float mode,alpha,glow; uniform int light; uniform sampler2D T;
${DEEP}void main(){ vec3 n=normalize(Q),e=normalize(eye-P); float f=abs(dot(n,e));
  if(mode<.5){ if(dot(n,e)<0.) n=-n; vec3 l=normalize(vec3(-.35,-.6,.9)); float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+e)),0.),42.); float rim=pow(1.-f,3.);
    float under=max(-n.z,0.)*.5+exp(-abs(P.z)*.03)*.25; gl_FragColor=vec4(col*(.2+.75*d)+vec3(.5)*s+vec3(.25,.33,.48)*rim*.5+lc*glow*under*.35*col,alpha); }
  else if(mode<1.5){ vec4 t=texture2D(T,P.xy/${FIELD}.+.5); if(t.a<.5) discard; float d=glow; gl_FragColor=vec4(t.rgb*d*mix(vec3(1.),lc,.3),1.); }
  else if(mode<2.5){ gl_FragColor=vec4(col*alpha,1.); }
  else if(mode<3.5){ gl_FragColor=vec4(col*alpha*pow(1.-f,1.4),1.); }
  else if(mode<4.5){ float k=exp(-dot(P.xy,P.xy)*.000055); gl_FragColor=vec4(mix(vec3(.012,.025,.058),vec3(.07,.115,.21),k)+lc*glow*.12*exp(-dot(P.xy,P.xy)*.00022),1.); }
  else if(mode>6.5){ float a=P.x+P.y+P.z,q=abs(fract(a/3.4)-.5)*3.4,w=fwidth(a); float h=1.-smoothstep(.22,.22+w,q); vec3 l=normalize(vec3(-.35,-.6,.9)); gl_FragColor=vec4(col*(.72+.3*abs(dot(n,l)))*(1.-.34*h),1.); } // cut face, hatched like a drawing
  else if(mode>5.5){ if(dot(n,e)<0.) n=-n; float dp=clamp(-P.z,0.,40.); int L=light==6?1:light; float E=light==0||P.z<-46.?0.:deep(L,P.xy*.96,dp)*(.35+.65*max(n.z,0.))*glow; vec3 l=normalize(vec3(-.35,-.6,.9)); // inside the hole: lit only by what gets in
    float s=pow(max(dot(n,normalize(l+e)),0.),30.),rim=pow(1.-f,3.); gl_FragColor=vec4(col*(.09+.17*max(dot(n,l),0.)+.03*n.z)+col*lc*1.25*(1.-exp(-E*1.5))+vec3(.5)*s*(.1+E*.3)+vec3(.25,.33,.48)*rim*.12,1.); }
  else { float fall=clamp(1.-P.z/col.x,0.,1.); gl_FragColor=vec4(lc*alpha*(.35+.65*fall)*(.35+.65*(1.-f)),1.); } }`);
  const rayP = prog("attribute vec3 a,n;uniform mat4 m;uniform float asp;varying vec3 Q;uniform vec3 A,B;uniform float w;void main(){vec4 s=m*vec4(A,1.),e=m*vec4(B,1.);vec2 d=e.xy/e.w-s.xy/s.w;d.x*=asp;d=normalize(d+1e-6);vec4 p=mix(s,e,a.x);vec2 o=vec2(-d.y/asp,d.x)*a.y*w;p.xy+=o*p.w;Q=vec3(a.x,a.y,0.);gl_Position=p;}",
    "precision highp float;varying vec3 Q;uniform vec3 col;uniform float t,L,L0,fade;void main(){float s=(L0+Q.x*L)/46.-t;float k=.34+.66*pow(.5+.5*cos(s*6.2832),6.);float e=1.-abs(Q.y);float f=mix(1.,1.-Q.x,fade);gl_FragColor=vec4(col*k*e*f,1.);}");
  const ribbon = mesh([0, -1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]);
  const full = mesh([-1, -1, 0, 0, 0, 0, 3, -1, 0, 0, 0, 0, -1, 3, 0, 0, 0, 0]);
  const use = (m) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); return m; };
  const go = (m) => { use(m); gl.drawArrays(gl.TRIANGLES, 0, m.n); };

  /* ---------- rays: what the surface does with the light ---------- */
  // points on each part: [x, y, normal x, normal y]; matte parts scatter, shiny parts mirror
  const PTS = {
    codes: [[-16, 0, -.67, 0], [-3.6, 6, -.15, 0], [3.6, -6, .15, 0], [16, 0, .67, 0]], edges: [[-22, 20, 0, 0], [13, 13, 0, 0, 1], [-13, 13, 0, 0, 1], [20, -20, 0, 0]],
    print: [[-12, 10, 0, 0], [12, 10, 0, 0], [-10, -10, 0, 0], [12, -12, 0, 0]], laser: [[-10, 8, 0, 0], [10, 8, 0, 0], [0, -14, 0, 0], [6, -2, 0, 0, 2]],
    scratch: [[-14, 0, 0, 0], [14, -4, 0, 0], [-8, 11, -.6, 0], [10, 11, .6, 0]], hole: [[0, 0, 0, 0, 4], [-4, 2, 0, 0, 4], [4, -2, 0, 0, 4], [-19, 6, 0, 0], [19, -8, 0, 0]], uv: [[-17.5, 4, 0, 0, 3], [17.5, -4, 0, 0, 3], [0, -17.5, 0, 0, 3], [0, 4, 0, 0]],
    thread: [[-22, 4, 0, 0, 1], [22, -6, 0, 0, 1], [-5, -8, -.6, .3], [4, 3, .5, -.3], [0, 21, 0, 0]], pouch: [[-15, 13, -.32, .1], [-5, -10, .12, -.25], [7, 12, .3, .2], [17, -8, -.14, .05]],
    rubber: [[-16, 0, 0, 0], [15, -12, 0, 0], [-9, 12, -.58, 0], [11, 12, .58, 0]], pcb: [[-14, 7, 0, 0], [14, 0, 0, 0], [-9, -7, 0, 0], [4, 16, 0, 0]], hidden: [[-2, 2, 0, 0, 3], [12, -10, 0, 0, 3], [6, 4, 0, 0, 3], [-18, -12, 0, 0]],
  };
  // height of the surface above the table plane, and of its underside
  const topAt = (q) => st.app === "codes" ? -24 + Math.sqrt(576 - q[0] * q[0]) : st.app === "thread" && q[4] !== 1 ? -13 + Math.sqrt(Math.max(0, (q[1] > 17 ? 169 : 64) - q[0] * q[0])) : 0;
  const underAt = (q) => st.app === "codes" ? -24 - Math.sqrt(576 - q[0] * q[0]) : st.app === "thread" ? -13 - Math.sqrt(Math.max(0, (q[1] > 17 ? 169 : 64) - q[0] * q[0])) : -8;
  // dome and skylight: the lens (radius 12.5) sits in the camera opening (radius 14); a little closer for the rings too
  const camGoal = (L) => ({ dome: -72, sky: -94, ring: -20, uv: -20 }[L] || 0);
  let camZ = 0, camT = 0;
  // framing: closer on the deep hole, a step back when the spot light stands beside the camera
  const frameGoal = () => st.app !== "hole" ? [70, 0] : st.light === "spot" ? [57, 48] : [40, -40], frame = [70, 0];
  function rays() {
    const out = [], L = st.shown, z = 0, matte = ["print", "hole", "hidden"].includes(st.app), white = [1, .97, .9], lost = [1, .4, .16], uvc = [.5, .25, 1], lens = (p) => [p[0] * .12, p[1] * .12, 139 + camZ];
    PTS[st.app].forEach((q, i) => {
      if (st.app === "hole") { const t = rotZ(st.cut * Math.PI / 2)([q[0], q[1], 0]); q = [t[0], t[1], q[2], q[3], q[4]]; }
      const s = topAt(q), p = [q[0], q[1], s], kind = q[4] || 0;
      if (L === "back") { const y0 = st.app === "hole" ? -62.7 : -25; if (kind === 1) out.push([[p[0], p[1], -25], p, lens(p), white, white]); else out.push([[p[0], p[1], y0], [p[0], p[1], y0 < -30 ? -62 : underAt(q)], null, lost, lost]); return; }
      if (kind === 1) return;
      if (kind === 4) { // down the hole: does the light get past the rim?
        const b = [q[0], q[1], -39.5], a = i * 2.2 + .5 + st.cut * Math.PI / 2, at = (r, h) => [r * Math.cos(a), r * Math.sin(a), h];
        const from = { ring: at(31, 95), uv: at(31, 95), dome: at(44, 48), sky: at(56, 38), coax: [q[0], q[1], 88 - q[0] * .9], low: rotZ(st.cut * Math.PI / 2)([[67, 0, 17], [0, 67, 17], [-67, 6, 17]][i]), spot: add([q[0], q[1], 0], steep, 166) }[L];
        const k = 39.5 / (from[2] + 39.5), rim = add(b, sub(from, b), k), far = 19 / Math.hypot(rim[0], rim[1]), col = L === "uv" ? uvc : white;
        if (L === "coax") out.push([[33, q[1], from[2]], from, null, white, white, 1]);
        if (Math.hypot(rim[0], rim[1]) < 12) out.push([from, b, L === "uv" ? null : lens(b), col, white]);
        else { if (far < 1) { rim[0] *= far; rim[1] *= far; } const e = norm(sub(rim, from)); out.push([from, rim, L === "uv" ? null : add(rim, [e[0], e[1], -e[2]], 70), col, lost, 1, 1]); }
        return;
      }
      let n = norm([q[2], q[3], Math.sqrt(1 - q[2] * q[2] - q[3] * q[3])]), r = [2 * n[0] * n[2], 2 * n[1] * n[2], 2 * n[2] * n[2] - 1], src, ok = false;
      const near = (a) => [Math.cos(a), Math.sin(a)], az = Math.abs(r[0]) + Math.abs(r[1]) > .02 ? Math.atan2(r[1], r[0]) : Math.atan2(q[1], q[0]) + (i % 2 ? 0 : .5);
      if (L === "ring" || L === "uv") { const c = near(az); src = [c[0] * 31, c[1] * 31, 95 + z]; const h = add(p, r, (95 - s) / Math.max(r[2], .05)); const d = Math.hypot(h[0], h[1]); ok = d > 20 && d < 43 && r[2] > .1; if (ok) src = h; }
      if (L === "dome") { const o = r[2] > .97 && Math.hypot(p[0], p[1]) < 8; const d = o ? norm([.5, .3, .8]) : r, c = [p[0], p[1], p[2] - 6 - z], B = dot(c, d); src = add(p, d, -B + Math.sqrt(Math.max(B * B - dot(c, c) + 4096, 0))); if (r[2] > .985) { const a = i * 1.7 + .6; if (Math.hypot(p[0], p[1]) < 11) src = [62 * Math.cos(.9) * Math.cos(a), 62 * Math.cos(.9) * Math.sin(a), 6 + z + 62 * Math.sin(.9)]; } ok = true; }
      if (L === "sky") { const h = add(p, r, (38 + z - s) / Math.max(r[2], .05)), d = Math.hypot(h[0], h[1]); ok = r[2] > .1 && Math.max(Math.abs(h[0]), Math.abs(h[1])) < 86 && d > 9; const c = near(az), k = d <= 9 ? 26 : 80; src = ok ? h : [c[0] * k, c[1] * k, 38 + z]; }
      if (L === "coax") { src = [p[0], p[1], 88 - p[0] * .9 + z]; ok = r[2] > .97; }
      if (L === "low") { const a = Math.round(az / (Math.PI / 2)) * Math.PI / 2, c = near(a), sd = [-c[1], c[0]], t = p[0] * sd[0] + p[1] * sd[1]; src = [c[0] * 67 + sd[0] * t, c[1] * 67 + sd[1] * t, 17 + z]; ok = Math.abs(Math.atan2(r[2], Math.hypot(r[0], r[1])) - .3) < .35; }
      if (L === "spot") { if (st.app === "hole") return; src = add([0, 0, 0], sdir, 168); ok = dot(r, sdir) > .96; }
      if (L === "uv") { const glow = kind === 3; out.push([src, p, glow ? lens(p) : null, uvc, [.45, .8, 1]]); return; }
      const scat = matte || kind === 2 || (st.app === "uv") ;
      if (L === "coax") { const e = [33, p[1], 88 - p[0] * .9 + z]; out.push([e, src, null, white, white, 1]); }
      if (ok || scat) out.push([src, p, lens(p), white, white]);
      else { const inn = norm(sub(p, src)), b = add(inn, n, -2 * dot(inn, n)); out.push([src, p, add(p, b, 96), white, lost, 1.25, 1]); }
    });
    return out;
  }

  /* ---------- drawing ---------- */
  const view = { yaw: -.62, pitch: .3, drag: false, touched: false };
  function lookAt(asp) {
    const tz = frame[0], dist = (asp < 1.25 ? 470 : 445) + frame[1], cp = Math.cos(view.pitch), t = [0, 0, tz], eye = [dist * Math.sin(view.yaw) * cp, -dist * Math.cos(view.yaw) * cp, tz + dist * Math.sin(view.pitch)];
    const f = norm(sub(t, eye)), s = norm(cross(f, [0, 0, 1])), u = cross(s, f), F = 1 / Math.tan(.27), n = 20, g = 1600;
    const V = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1], P = [F / asp, 0, 0, 0, 0, F, 0, 0, 0, 0, (g + n) / (n - g), -1, 0, 0, 2 * g * n / (n - g), 0], m = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let k = 0; for (let i = 0; i < 4; i++) k += P[i * 4 + r] * V[c * 4 + i]; m[c * 4 + r] = k; }
    return { m, eye };
  }
  function camPass(w, h, neutral, t) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h); gl.useProgram(camP.p); const u = camP.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, partTex(st.app)); gl.uniform1i(u.T, 0);
    gl.uniform1i(u.app, AI.indexOf(st.app)); gl.uniform1i(u.light, LI.indexOf(st.shown)); gl.uniform1f(u.pow_, st.pow); gl.uniform1f(u.neutral, neutral); gl.uniform1f(u.time, t); go(full);
  }
  function scene(w, h, t) {
    const asp = w / h, { m, eye } = lookAt(asp), L = st.shown, uvL = L === "uv", lc = uvL ? [.52, .3, 1] : [1, .98, .94], on = st.pow, u = meshP.u;
    gl.viewport(0, 0, w, h); gl.clearColor(.012, .025, .058, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(meshP.p); gl.uniformMatrix4fv(u.m, false, m); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.lc, lc); gl.uniform1i(u.T, 0); gl.uniform1i(u.light, LI.indexOf(L)); gl.bindTexture(gl.TEXTURE_2D, skin); st.cut = eye[1] < 0 ? (eye[0] < 0 ? 0 : 1) : (eye[0] < 0 ? 3 : 2);
    const d = (me, mode, col, alpha = 1, glow = on, off = [0, 0, 0]) => { gl.uniform1f(u.mode, mode); gl.uniform3fv(u.col, col); gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.glow, glow); gl.uniform3fv(u.off, off); go(me); };
    const alu = [.56, .6, .68], dark = [.15, .18, .24], z = [0, 0, 0], hole = st.app === "hole", low = [0, 0, hole ? -37 : 0], beam = (me, a, top) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); d(me, 5, [top, 0, 0], a * on, on, z); gl.depthMask(true); gl.disable(gl.BLEND); };
    d(M.floor, 4, [0, 0, 0], 1, on, low);
    const cz = [0, 0, camZ]; d(M.cam, 0, alu, 1, on, cz); d(M.lens, 0, dark, 1, on, cz); d(M.glass, 2, [.1, .16, .3], 1, on, cz);
    // part
    const lit = .95;
    if (st.app === "codes") { d(M.can, 0, [.5, .54, .6]); }
    else if (st.app === "thread") d(M.screw, 0, L === "back" ? [.13, .14, .16] : uvL ? [.26, .24, .38] : [.58, .62, .68]);
    else if (st.app === "pouch") d(M.pillow, 1, [1, 1, 1], 1, lit);
    else if (st.app === "edges") for (let i = 0; i < 9; i++) d(M.flat, 1, [1, 1, 1], 1, i === 8 ? lit : .3, [0, 0, -4 + i * .5]);
    else if (hole) { const c = cutaway[st.cut]; d(c.side, 0, [.4, .44, .5]); d(c.face, 7, [.36, .42, .52]); d(c.hole, 6, [.5, .53, .58]); d(M.cap, 6, [.68, .69, .72]); d(c.top, 1, [1, 1, 1], 1, lit); }
    else d(st.app === "print" || st.app === "hidden" ? M.block : M.thin, 0, { print: [.62, .5, .36], laser: [.5, .54, .6], scratch: [.46, .5, .56], uv: [.36, .39, .45], rubber: [.07, .075, .085], pcb: [.08, .3, .2], hidden: [.62, .6, .56] }[st.app]);
    if (st.app === "codes") d(M.canTop, 1, [1, 1, 1], 1, lit); else if (!["edges", "thread", "pouch", "hole"].includes(st.app)) d(M.flat, 1, [1, 1, 1], 1, lit);
    const E = (me, k = 1) => d(me, 2, lc.map((c) => .1 + c * k * on), 1, on, z);
    if (L === "ring" || uvL) { d(M.ringB, 0, uvL ? [.34, .32, .46] : alu, 1, on, z); E(M.ringF); if (uvL) d(M.filter, 0, [.95, .62, .12], 1, on, [0, 0, camZ]); }
    if (L === "low") { d(M.barB, 0, alu, 1, on, z); E(M.barF); }
    if (L === "sky") d(M.skyB, 0, alu, 1, on, z);
    if (L === "back") { d(M.backB, 0, alu, 1, on, low); d(M.backF, 2, lc.map((c) => .1 + c * on), 1, on, low); }
    if (L === "spot") { d(hole ? M.spotB2 : M.spotB, 0, alu); E(hole ? M.spotF2 : M.spotF); }
    if (L === "coax") { d(M.coaxB, 0, alu, 1, on, z); E(M.coaxF); }
    if (L === "dome") { // cut open: only the far inside wall is solid
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); d(M.domeS, 2, [.1 + .74 * on, .1 + .76 * on, .13 + .78 * on], 1, on, z); gl.disable(gl.CULL_FACE); d(M.domeR, 0, alu, 1, on, z);
    }
    // light in the air, rays, glass
    if (L === "ring" || uvL) beam(M.ringBeam, uvL ? .2 : .17, 95); if (L === "coax") beam(M.coaxBeam, .1, 62);  if (L === "spot") beam(hole ? M.spotBeam2 : M.spotBeam, hole ? .2 : .34, 150);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    if (L === "dome") { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); d(M.domeS, 3, [.55, .62, .75], .5, on, z); gl.disable(gl.CULL_FACE); }
    if (L === "sky") d(M.skyF, 2, [.2, .22, .27], .25 + .75 * on, on, z); // see-through, so the part stays visible
    if (L === "coax") { d(M.coaxH, 2, [.05, .07, .11], 1, on, z); d(M.coaxS, 2, [.1, .16, .26], 1, on, z); }
    gl.useProgram(rayP.p); const r = rayP.u; gl.uniformMatrix4fv(r.m, false, m); gl.uniform1f(r.asp, asp); gl.uniform1f(r.t, calm ? .2 : t * 1.1); gl.uniform1f(r.w, h > 700 ? .0062 : .0078); use(ribbon);
    const seg = (a, b, c, k, L0, fade) => { gl.uniform3fv(r.A, a); gl.uniform3fv(r.B, b); gl.uniform3fv(r.col, c.map((q) => q * k * on)); gl.uniform1f(r.L, len(sub(b, a))); gl.uniform1f(r.L0, L0); gl.uniform1f(r.fade, fade); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    for (const [a, p, b, c1, c2, k = 1, f = 0] of rays()) { seg(a, p, c1, k * .85, 0, 0); if (b) seg(p, b, c2, k, len(sub(p, a)), f); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // curved label on the can: a strip that follows the surface, textured from above
  M.canTop = mesh((() => { const o = []; for (let i = 0; i < 48; i++) { const a = -1.5 + i / 48 * 3, b = -1.5 + (i + 1) / 48 * 3, P = (t, y) => [24.1 * Math.sin(t), y, -24 + 24.1 * Math.cos(t)]; quad(o, P(a, -26.4), P(b, -26.4), P(b, 26.4), P(a, 26.4)); } return o; })());

  // the block with a deep hole, one corner cut away (four versions, so the cut can face the viewer), and its cap screw
  const cutaway = [0, 1, 2, 3].map((k) => {
    const S = 27.4, D = -48, B = -62, A0 = 1.5 * Math.PI, A1 = 3 * Math.PI, turn = (v) => mesh(xf(v, rotZ(k * Math.PI / 2)));
    const arc = (pr) => { const o = [], n = 60; for (let i = 0; i < pr.length - 1; i++) { const [r0, z0] = pr[i], [r1, z1] = pr[i + 1], l = Math.hypot(z1 - z0, r1 - r0), nr = (z1 - z0) / l, nz = -(r1 - r0) / l; for (let j = 0; j < n; j++) { const a = A0 + (A1 - A0) * j / n, b = A0 + (A1 - A0) * (j + 1) / n, V = (r, z, t) => [r * Math.cos(t), r * Math.sin(t), z, nr * Math.cos(t), nr * Math.sin(t), nz]; o.push(...V(r0, z0, a), ...V(r0, z0, b), ...V(r1, z1, b), ...V(r0, z0, a), ...V(r1, z1, b), ...V(r1, z1, a)); } } return o; };
    const top = [], face = [], side = [];
    for (let j = 0; j < 48; j++) { const q = (t) => { const c = Math.cos(t), n = Math.sin(t), m = 32 / Math.max(Math.abs(c), Math.abs(n)); return [[12.8 * c, 12.8 * n, .01], [m * c, m * n, .01]]; }, [a, b] = q(A0 + (A1 - A0) * j / 48), [d, c] = q(A0 + (A1 - A0) * (j + 1) / 48); quad(top, a, b, c, d, [0, 0, 1]); }
    for (const [r, z0, z1] of [[12, D, -.9], [5.3, -58, D], [0, B, -58]]) { quad(face, [0, -S, z0], [0, -r, z0], [0, -r, z1], [0, -S, z1], [-1, 0, 0]); quad(face, [-S, 0, z0], [-r, 0, z0], [-r, 0, z1], [-S, 0, z1], [0, -1, 0]); }
    quad(face, [0, -S, -.9], [0, -12, -.9], [0, -12.8, 0], [0, -S, 0], [-1, 0, 0]); quad(face, [-S, 0, -.9], [-12, 0, -.9], [-12.8, 0, 0], [-S, 0, 0], [0, -1, 0]);
    side.push(...box(-S, 0, B, S, S, -.05, "XYxz"), ...box(0, -S, B, S, 0, -.05, "Xyz"));
    return { top: turn(top), face: turn(face), side: turn(side), hole: turn(arc([[12.8, 0], [12, -.9], [12, D], [5.3, D], [5.3, -58]])) };
  });
  M.cap = mesh((() => {
    const o = lathe([[8.5, -39.5], [9.4, -40.4], [9.4, -41.2]], 72), Z = -39.5, F = -44, hx = (a) => { const m = ((a + Math.PI / 6) % (Math.PI / 3) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6; return 4.3 / Math.cos(m); };
    for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI, b = (i + 1) / 72 * 2 * Math.PI, P = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z]; quad(o, P(hx(a), a, Z), P(8.5, a, Z), P(8.5, b, Z), P(hx(b), b, Z), [0, 0, 1]); quad(o, P(hx(a), a, F), P(hx(b), b, F), P(hx(b), b, Z), P(hx(a), a, Z)); quad(o, P(0, a, F), P(hx(a), a, F), P(hx(b), b, F), P(0, b, F), [0, 0, 1]); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, g = Math.PI / 48, P = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z]; for (const [r0, t0, r1, t1] of [[9.4, a, 8.9, a + g], [8.9, a + g, 9.4, a + 2 * g]]) quad(o, P(r0, t0, -47.9), P(r1, t1, -47.9), P(r1, t1, -41.2), P(r0, t0, -41.2)); } // knurled side
    const th = []; for (let z = -47.9, i = 0; z > -57.5; z -= .65, i++) th.push([i % 2 ? 4.3 : 5.2, z]); o.push(...lathe(th, 48)); return o; })());
  M.screw = mesh(xf(lathe((() => { const o = [[0, -26.99]]; for (let y = -26.99; y <= 13.5; y += .75) o.push([screwR(y), y]); o.push([8.6, 13.6], [8.6, 17], [13, 17.01], [13, 25], [12, 26], [0, 26]); return o; })(), 56), ([x, y, z], w) => [x, z, -y - (w ? 13 : 0)]));
  M.pillow = mesh((() => { const o = [], n = 28, P = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1; return [u * 32, v * 32, 7 * Math.max(0, 1 - (u / .82) ** 2) * Math.max(0, 1 - (v / .86) ** 2) - 6]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) quad(o, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)); return o; })());

  let W = 0, H = 0, C = 0;
  function size() { const d = Math.min(devicePixelRatio || 1, 1.75), a = sceneC.getBoundingClientRect(), b = camC.getBoundingClientRect(); W = Math.max(2, Math.round(a.width * d)); H = Math.max(2, Math.round(a.height * d)); C = Math.max(2, Math.round(b.width * d)); sceneC.width = W; sceneC.height = H; camC.width = camC.height = C; glc.width = Math.max(W, C); glc.height = Math.max(H, C); dirty = true; }
  let raf = 0, visible = true, lastCam = -1;
  function draw() {
    raf = 0; const t = now(), e = t - switchT;
    if (calm) { st.shown = st.light; st.pow = 1; }
    else if (st.shown !== st.light) { st.pow = Math.max(0, 1 - e / .16); if (st.pow <= 0) { st.shown = st.light; switchT = t; } dirty = true; }
    else { const k = Math.min(1, Math.max(0, (t - switchT) / .5)); if (st.pow !== k || k < 1) dirty = true; st.pow = k * k * (3 - 2 * k); if (k >= 1) st.pow = 1; }
    const goal = camGoal(st.light), ease = calm ? 1 : 1 - Math.exp(-Math.min(.1, t - camT) * 9); camZ += (goal - camZ) * ease; frameGoal().forEach((v, i) => { frame[i] += (v - frame[i]) * (calm ? 1 : ease * .6); }); camT = t;
    if (!view.touched && !calm) view.yaw = -.62 + Math.sin(t * .25) * .22;
    if (dirty || t - lastCam > .12) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); camPass(C, C, 0, calm ? 0 : t); c2.drawImage(glc, 0, glc.height - C, C, C, 0, 0, C, C); lastCam = t;
      if (dirty) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); camPass(512, 512, .38, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      dirty = false;
    }
    scene(W, H, t); s2.drawImage(glc, 0, glc.height - H, W, H, 0, 0, W, H);
    if (visible && !calm) raf = requestAnimationFrame(draw);
  }
  kick = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };

  /* ---------- turn the scene ---------- */
  let px = 0, py = 0;
  sceneC.addEventListener("pointerdown", (e) => { view.drag = view.touched = true; px = e.clientX; py = e.clientY; sceneC.setPointerCapture(e.pointerId); lab.classList.add("turned"); });
  sceneC.addEventListener("pointermove", (e) => { if (!view.drag) return; view.yaw -= (e.clientX - px) * .008; if (e.pointerType === "mouse") view.pitch = Math.max(.02, Math.min(1.25, view.pitch + (e.clientY - py) * .006)); px = e.clientX; py = e.clientY; kick(); });
  for (const n of ["pointerup", "pointercancel"]) sceneC.addEventListener(n, () => { view.drag = false; });
  sceneC.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return; e.preventDefault(); view.touched = true; view.yaw += k[0]; view.pitch = Math.max(.02, Math.min(1.25, view.pitch + k[1])); kick(); });
  glc.addEventListener("webglcontextlost", () => { visible = false; lab.classList.add("no-gl"); });
  new ResizeObserver(() => { size(); kick(); }).observe(lab);
  new IntersectionObserver((s) => { visible = s[0].isIntersecting; kick(); }).observe(sceneC);
  texts(); size();
  const start = () => { for (const k in texs) { gl.deleteTexture(texs[k]); delete texs[k]; } dirty = true; kick(); window.labReady = true; };
  kick(); (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("800 58px Archivo"), document.fonts.load("600 32px Archivo")]) : Promise.resolve()).then(start, start);
})();
