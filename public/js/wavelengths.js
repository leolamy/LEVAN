// Contrast simulator on /wavelengths. The gray levels are in site.css (.wl-sim[data-light]).
(() => {
  const sim = document.getElementById("wlSim");
  if (!sim) return;
  const cap = document.getElementById("wlCap");
  const text = {
    white: "White: red, green and blue ink show as similar grays. The UV ink stays invisible.",
    uv: "UV 365 nm with a filter on the lens: the invisible UV ink glows, the rest goes dark.",
    blue: "Blue 480 nm: red ink turns dark, blue ink fades.",
    green: "Green 535 nm: red and blue ink turn dark, green ink fades.",
    red: "Red 625 nm: red ink vanishes. Green, blue and black ink turn dark.",
    ir: "Infrared 850 nm: the colored inks fade, black ink stays dark.",
  };
  sim.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-l]");
    if (!b) return;
    sim.dataset.light = b.dataset.l;
    cap.textContent = text[b.dataset.l];
    sim.querySelectorAll("button[data-l]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
})();
