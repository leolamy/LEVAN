// The LEVAN line: one straight navy line that starts just below and right of the header logo, runs down
// the side margin and changes side with rounded corners, only in the empty space between two white blocks
// (about once per screen and a bit, so it never reads as a divider). It passes behind the navy blocks.
// It draws itself as the page scrolls, easing so a crossing sweeps across instead of popping in; with
// reduced motion it is shown whole.
const NS = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(NS, "svg");
svg.setAttribute("class", "beam");
svg.setAttribute("aria-hidden", "true");
document.body.append(svg);

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const RADIUS = 28;
let path: SVGPathElement | null = null;
let total = 0;
let samples: [length: number, y: number][] = [];
let shown = 0; // drawn total on screen
let goal = 0; // drawn total the scroll position asks for

function box(el: Element) {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left + scrollX, right: r.right + scrollX };
}
const pad = (el: Element, side: "Top" | "Bottom") => parseFloat(getComputedStyle(el)[`padding${side}`]);
const isNavy = (el: Element) => el.matches(".hero, .band");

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
  const xs = [margin / 2, W - margin / 2];
  const r = Math.min(RADIUS, margin / 2);
  const start = box(logo);
  const sy = start.bottom + 10;

  // Start: on pages that open with the navy hero (home, applications), the line comes out of the bottom of
  // the hero. Elsewhere it starts just below the right end of the logo, then goes left and down into the
  // margin. On narrow screens the menu wraps under the logo, so the line simply starts in the margin.
  let d: string;
  let y: number;
  if (blocks[0].matches(".hero")) {
    y = box(blocks[0]).bottom;
    d = `M ${xs[0]} ${y}`;
  } else if (margin < 48) {
    d = `M ${xs[0]} ${start.top}`;
    y = start.top;
  } else {
    d = `M ${start.right + 6} ${sy} L ${xs[0] + r} ${sy} Q ${xs[0]} ${sy} ${xs[0]} ${sy + r}`;
    y = sy + r;
  }

  // Crossings: halfway between two white blocks, at most about one per 1.2 screens.
  let side = 0;
  blocks.slice(1).forEach((block, i) => {
    const prev = blocks[i];
    if (isNavy(prev) || isNavy(block)) return;
    const mid = (box(prev).bottom + box(block).top) / 2;
    if (mid - y < innerHeight * 1.2) return;
    const x = xs[side], to = xs[(side ^= 1)], dir = Math.sign(to - x);
    d += ` L ${x} ${mid - r} Q ${x} ${mid} ${x + dir * r} ${mid} L ${to - dir * r} ${mid} Q ${to} ${mid} ${to} ${mid + r}`;
    y = mid + r;
  });
  d += ` L ${xs[side]} ${box(footer).top + 40}`; // the end is behind the footer

  // The navy blocks hide the line: it passes behind them.
  const navy = [...document.querySelectorAll(".hero, .band, .site-footer")]
    .map((el) => {
      const b = box(el);
      return `<rect x="${b.left}" y="${b.top}" width="${b.right - b.left}" height="${b.bottom - b.top}"/>`;
    })
    .join("");
  svg.setAttribute("width", String(W));
  svg.setAttribute("height", String(H));
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><mask id="beam-mask"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${navy}</g></mask></defs>
    <path d="${d}" fill="none" stroke="#002459" stroke-width="2" stroke-linecap="round" mask="url(#beam-mask)"/>`;

  path = svg.querySelector("path")!;
  total = path.getTotalLength();
  samples = [];
  for (let at = 0; at <= total; at += 10) samples.push([at, path.getPointAtLength(at).y]);
  samples.push([total, Infinity]);
  path.style.strokeDasharray = `${total} ${total}`;
  shown = Math.min(shown, total);
  update();
}

// The line reaches 80% of the screen height (y never goes up along the line, so a binary search works),
// and its end once the bottom of the page is reached.
function update() {
  if (!path) return;
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  if (reduce.matches || atBottom) goal = total;
  else {
    const target = scrollY + innerHeight * 0.8;
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid][1] < target) lo = mid + 1;
      else hi = mid;
    }
    goal = samples[lo][0];
  }
  if (reduce.matches) shown = goal;
  requestAnimationFrame(ease);
}

let easing = false;
function ease() {
  if (!path || easing) return;
  easing = true;
  const step = () => {
    shown += (goal - shown) * 0.15;
    if (Math.abs(goal - shown) < 0.5) shown = goal;
    path!.style.strokeDashoffset = String(total - shown);
    if (shown !== goal) requestAnimationFrame(step);
    else easing = false;
  };
  step();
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
addEventListener("scroll", update, { passive: true });
reduce.addEventListener("change", update);
