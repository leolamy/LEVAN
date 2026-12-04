// The light line: one continuous stroke from the header logo to the footer logo, in the spirit of the
// logo's swoosh (a main strand and a fainter one beside it). It runs down the side margins and crosses
// over only inside the empty padding between blocks, so it never covers text. Over navy blocks it turns
// white. It draws itself as the page scrolls; with reduced motion it is shown whole.
const NS = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(NS, "svg");
svg.setAttribute("class", "beam");
svg.setAttribute("aria-hidden", "true");
document.body.append(svg);

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let strands: SVGPathElement[] = [];
let lengths: number[] = [];
let samples: [length: number, y: number][] = [];
let total = 0;

function box(el: Element) {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left + scrollX, right: r.right + scrollX };
}
const pad = (el: Element, side: "Top" | "Bottom") => parseFloat(getComputedStyle(el)[`padding${side}`]);

function build() {
  svg.setAttribute("height", "0"); // measure the page without the line itself
  const W = document.documentElement.clientWidth;
  const H = document.body.scrollHeight;
  const headerLogo = document.querySelector(".site-header .logo");
  const footer = document.querySelector(".site-footer");
  const footerLogo = footer?.querySelector(".logo");
  const wrap = document.querySelector("main .wrap");
  const blocks = [...document.querySelectorAll("main > :is(div, section)")].filter((el) => el.clientHeight);
  if (!headerLogo || !footer || !footerLogo || !wrap || !blocks.length) return;

  const margin = box(wrap).left + parseFloat(getComputedStyle(wrap).paddingLeft); // empty side margin
  const start = box(headerLogo);
  const end = box(footerLogo);
  const sy = start.bottom + 8;
  const ey = end.top - 12;

  // Where the line may cross: inside the empty padding around a boundary between two blocks. It only
  // takes about one crossing per screen and a bit, so the crossings never read as section dividers.
  const crossings: [number, number][] = [];
  let lastY = sy;
  blocks.slice(1).forEach((block, i) => {
    const prev = blocks[i];
    const y0 = box(prev).bottom - pad(prev, "Bottom") * 0.6;
    const y1 = box(block).top + pad(block, "Top") * 0.6;
    if (y0 - lastY < innerHeight * 1.2) return;
    crossings.push([y0, y1]);
    lastY = y1;
  });
  const last = blocks[blocks.length - 1];
  const tail = box(last).bottom - pad(last, "Bottom") * 0.6;

  // Strand k sits k * 8 px further in and bows differently while crossing; both strands meet at the
  // two logos, like the brush strokes of the logo's swoosh.
  const strand = (k: number) => {
    const xs = [margin / 2 + k * 8, W - margin / 2 - k * 8];
    let side = 0;
    // Narrow screens: the side margin is too thin to sweep under the logo without crossing the menu.
    let d = margin < 48
      ? `M ${xs[0]} ${start.top}`
      : `M ${(start.left + start.right) / 2} ${sy} C ${start.left} ${sy + k * 6} ${xs[0]} ${sy} ${xs[0]} ${sy + 40}`;
    for (const [y0, y1] of crossings) {
      const x = xs[side], to = xs[(side ^= 1)];
      d += ` L ${x} ${y0} C ${x} ${y1 + k * 10} ${to} ${y0 - k * 10} ${to} ${y1}`;
    }
    return d + ` L ${xs[side]} ${tail} C ${xs[side]} ${ey} ${end.left} ${ey - k * 6} ${(end.left + end.right) / 2} ${ey}`;
  };

  // Navy blocks: the line is white over them and navy everywhere else.
  const navy = [...document.querySelectorAll(".hero, .band, .site-footer")]
    .map((el) => {
      const b = box(el);
      return `<rect x="${b.left}" y="${b.top}" width="${b.right - b.left}" height="${b.bottom - b.top}" rx="32"/>`;
    })
    .join("");
  const pair = `<path d="${strand(0)}" stroke-width="2" stroke-opacity=".5"/><path d="${strand(1)}" stroke-width="1" stroke-opacity=".3"/>`;
  svg.setAttribute("width", String(W));
  svg.setAttribute("height", String(H));
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><clipPath id="beam-navy">${navy}</clipPath><mask id="beam-light"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${navy}</g></mask></defs>
    <g fill="none" stroke="#002459" stroke-linecap="round" mask="url(#beam-light)">${pair}</g>
    <g fill="none" stroke="#fff" stroke-linecap="round" clip-path="url(#beam-navy)">${pair}</g>`;

  strands = [...svg.querySelectorAll("path")];
  lengths = strands.map((path) => path.getTotalLength());
  total = lengths[0];
  samples = [];
  for (let length = 0; length <= total; length += 16) samples.push([length, strands[0].getPointAtLength(length).y]);
  samples.push([total, Infinity]);
  strands.forEach((path, i) => (path.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`));
  draw();
}

// Draw the line down to 80% of the screen height (y only goes down along the path, so a binary search
// works), and all of it once the bottom of the page is reached.
function draw() {
  let drawn = total;
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4; // finish into the footer logo
  if (!reduce.matches && !atBottom) {
    const target = scrollY + innerHeight * 0.8;
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid][1] < target) lo = mid + 1;
      else hi = mid;
    }
    drawn = samples[lo][0];
  }
  // the second strand is a little longer: draw the same share of it
  strands.forEach((path, i) => (path.style.strokeDashoffset = String(lengths[i] * (1 - drawn / total))));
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
