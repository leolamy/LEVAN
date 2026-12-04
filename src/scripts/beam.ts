// The light line: one continuous stroke drawn from the header logo down the whole page, in the spirit of
// the logo's swoosh (a main strand and a fainter one beside it). It wavers gently down the side margins,
// crosses over only inside the empty padding between blocks (about once per screen and a bit, so it never
// reads as a divider) and passes behind the navy panels, like light going behind them. It draws itself as
// the page scrolls; with reduced motion it is shown whole.
const NS = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(NS, "svg");
svg.setAttribute("class", "beam");
svg.setAttribute("aria-hidden", "true");
document.body.append(svg);

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let strands: { path: SVGPathElement; length: number; samples: [length: number, y: number][] }[] = [];

function box(el: Element) {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left + scrollX, right: r.right + scrollX };
}
const pad = (el: Element, side: "Top" | "Bottom") => parseFloat(getComputedStyle(el)[`padding${side}`]);

function build() {
  svg.setAttribute("height", "0"); // measure the page without the line itself
  const W = document.documentElement.clientWidth;
  const H = document.body.scrollHeight;
  const logo = document.querySelector(".site-header .logo");
  const footer = document.querySelector(".site-footer");
  const wrap = document.querySelector("main .wrap");
  const blocks = [...document.querySelectorAll("main > :is(div, section)")].filter((el) => el.clientHeight);
  if (!logo || !footer || !wrap || !blocks.length) return;

  const margin = box(wrap).left + parseFloat(getComputedStyle(wrap).paddingLeft); // empty side margin
  const start = box(logo);
  const sy = start.bottom + 8;
  const narrow = margin < 48; // too thin to sweep under the logo without crossing the menu

  // Crossings: inside the empty padding around a boundary between two blocks, at most about one per
  // 1.2 screens.
  const crossings: [number, number][] = [];
  let lastY = sy + 90;
  blocks.slice(1).forEach((block, i) => {
    const prev = blocks[i];
    const y0 = box(prev).bottom - pad(prev, "Bottom") * 0.6;
    const y1 = box(block).top + pad(block, "Top") * 0.6;
    if (y0 - lastY < innerHeight * 1.2) return;
    crossings.push([y0, y1]);
    lastY = y1;
  });
  const endY = box(footer).top + 40; // the end is behind the footer

  // Strand k is the fainter one: a little further in, waving with its own rhythm, so the two drift apart
  // and back together like brush strokes. Every joint has a vertical tangent, so the line stays smooth.
  const strand = (k: number) => {
    const xs = [margin / 2 + k * 7, W - margin / 2 - k * 7];
    const amp = Math.min(16, margin * 0.22);
    const wave = k ? [-0.6, 0.9, -0.4, 0.7] : [0.8, -0.7, 1, -0.5];
    let side = 0;
    let waveAt = 0;
    let d = narrow
      ? `M ${xs[0]} ${start.top}`
      : `M ${(start.left + start.right) / 2} ${sy} C ${start.left - 10 + k * 14} ${sy + k * 4} ${xs[0]} ${sy + 12} ${xs[0]} ${sy + 90}`;
    let y = narrow ? start.top : sy + 90;
    let x = xs[0];
    // Down one margin from y to y1 in gentle waves, back on the margin line at y1.
    const run = (y1: number) => {
      const n = Math.max(1, Math.round((y1 - y) / 520));
      const step = (y1 - y) / n;
      for (let i = 1; i <= n; i++) {
        const nx = xs[side] + (i < n ? amp * wave[waveAt++ % wave.length] : 0);
        d += ` C ${x} ${y + step / 2} ${nx} ${y + step / 2} ${nx} ${y + step}`;
        x = nx;
        y += step;
      }
    };
    for (const [y0, y1] of crossings) {
      run(y0);
      const to = xs[(side ^= 1)], mid = (y0 + y1) / 2;
      d += ` C ${x} ${mid + k * 10} ${to} ${mid - k * 10} ${to} ${y1}`;
      x = to;
      y = y1;
    }
    run(endY);
    return d;
  };

  // The navy panels hide the line: it passes behind them.
  const navy = [...document.querySelectorAll(".hero, .band, .site-footer")]
    .map((el) => {
      const b = box(el);
      return `<rect x="${b.left}" y="${b.top}" width="${b.right - b.left}" height="${b.bottom - b.top}" rx="32"/>`;
    })
    .join("");
  svg.setAttribute("width", String(W));
  svg.setAttribute("height", String(H));
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><mask id="beam-mask"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${navy}</g></mask></defs>
    <g fill="none" stroke="#002459" stroke-linecap="round" mask="url(#beam-mask)">
      <path d="${strand(0)}" stroke-width="2" stroke-opacity=".5"/><path d="${strand(1)}" stroke-width="1" stroke-opacity=".3"/>
    </g>`;

  strands = [...svg.querySelectorAll("path")].map((path) => {
    const length = path.getTotalLength();
    const samples: [number, number][] = [];
    for (let at = 0; at <= length; at += 12) samples.push([at, path.getPointAtLength(at).y]);
    samples.push([length, Infinity]);
    path.style.strokeDasharray = `${length} ${length}`;
    return { path, length, samples };
  });
  draw();
}

// Each strand is drawn down to the same height, 80% of the screen (y only goes down along a strand, so a
// binary search works), and whole once the bottom of the page is reached.
function draw() {
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const target = scrollY + innerHeight * 0.8;
  for (const { path, length, samples } of strands) {
    let drawn = length;
    if (!reduce.matches && !atBottom) {
      let lo = 0, hi = samples.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid][1] < target) lo = mid + 1;
        else hi = mid;
      }
      drawn = samples[lo][0];
    }
    path.style.strokeDashoffset = String(length - drawn);
  }
}

let queued = false;
const rebuild = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    build();
  });
};
new ResizeObserver(rebuild).observe(document.body);
addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
reduce.addEventListener("change", draw);
