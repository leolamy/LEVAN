// Wavelength guide (/wavelengths). Availability comes from the reference builder data (public/js/ref-data.js):
// "std" = standard option, "req" = on request, "no" = not offered on that family.

export interface Band {
  id: string;
  c: string; // CSS colour variable
  name: string;
  nm: string;
  h: string;
  p: string;
  best: string[];
  watch: string;
  lights: { t: string; href: string }[];
}

const allVisible = [
  { t: "Bar", href: "/bar-lights" },
  { t: "Ring", href: "/ring-lights" },
  { t: "Backlight", href: "/backlights" },
  { t: "Dome", href: "/dome-lights" },
  { t: "Coaxial", href: "/coaxial-lights" },
];

export const picks: { see: string; light: string; id: string; why: string }[] = [
  { see: "Glue, invisible ink, security marks", light: "UV 365 nm", id: "uv", why: "The material glows; a filter hides everything else" },
  { see: "Fine scratches and surface texture", light: "Blue 480 nm", id: "blue", why: "Short wavelengths scatter more on small defects" },
  { see: "Red print or red parts, shown dark", light: "Green or blue", id: "green", why: "Red absorbs green and blue light" },
  { see: "Blue or green print, shown dark", light: "Red 625 nm", id: "red", why: "Blue and green inks absorb red light" },
  { see: "A code under colored artwork", light: "IR 850 nm", id: "ir", why: "Many colored inks fade; black carbon ink stays dark" },
  { see: "Water, moisture, clear liquid level", light: "IR 1450 nm", id: "swir", why: "Water absorbs it and turns dark" },
  { see: "Color itself: sorting, matching", light: "White", id: "white", why: "A color camera needs the whole visible range" },
];

export const bands: Band[] = [
  {
    id: "uv", c: "var(--uv)", name: "UV", nm: "365, 385, 405 nm",
    h: "UV makes hidden materials glow",
    p: "Many adhesives, inks, oils and coatings absorb ultraviolet light and give it back as visible light. The camera sees a bright mark on a dark part, even when the mark is clear to the eye.",
    best: ["Glue beads and adhesive coverage", "Invisible codes and security marks", "Clear coatings and labels"],
    watch: "Put a filter on the lens that blocks the UV and passes the glow. Test on your own material: some respond better at 385 or 405 nm than at 365 nm.",
    lights: [{ t: "C-Bar and N-Bar", href: "/bar-lights" }, { t: "UV ring", href: "/ring-lights" }],
  },
  {
    id: "blue", c: "var(--blue)", name: "Blue", nm: "480 nm",
    h: "Blue brings out fine surface detail",
    p: "Shorter wavelengths scatter more on small surface features, which helps scratches, texture and edges stand out on metal. Blue also turns red, orange and yellow features dark.",
    best: ["Scratches on machined metal", "Red or orange print shown dark", "Reducing the effect of red ambient light"],
    watch: "Blue print and blue parts turn bright under blue light, so they can disappear on a white background.",
    lights: allVisible,
  },
  {
    id: "green", c: "var(--green)", name: "Green", nm: "535 nm",
    h: "Green suits monochrome cameras",
    p: "Many monochrome sensors are most sensitive around green, so you get more signal from the same light. Red features turn dark, which makes green a good choice for red print and copper tones.",
    best: ["Red print on white or green", "Copper against green circuit board", "Short exposures with a monochrome camera"],
    watch: "Green looks very bright to people nearby. For an open station next to operators, compare it with red or infrared.",
    lights: allVisible,
  },
  {
    id: "red", c: "var(--red)", name: "Red", nm: "625 nm",
    h: "Red is the everyday choice",
    p: "Black, blue and green print turn dark under red light on a white label, so codes and text read well. Red is a solid first test for general monochrome inspection.",
    best: ["Black, blue or green print", "Barcodes on white labels", "Presence and position checks"],
    watch: "Red print vanishes on a white background under red light. Use green or blue instead.",
    lights: allVisible,
  },
  {
    id: "ir", c: "var(--ir)", name: "Near infrared", nm: "850 nm",
    h: "Infrared 850 nm ignores color",
    p: "Many dyes and colored inks barely absorb near infrared, so artwork fades while carbon black print stays dark. Parts of different colors look alike, which makes the inspection more stable.",
    best: ["Codes printed over artwork", "Parts that change color between batches", "Lines where visible flashing bothers people"],
    watch: "The light is almost invisible, with a faint red glow, but still intense. Do not look into it. Check that your camera has no infrared-cut filter.",
    lights: allVisible,
  },
  {
    id: "swir", c: "#5b1220", name: "Short-wave infrared", nm: "1300, 1450 nm",
    h: "Beyond 1000 nm, materials change",
    p: "Water absorbs strongly near 1450 nm and turns dark, so moisture and clear liquids become visible. Silicon starts to let light through above about 1100 nm, so 1300 nm can look inside a wafer. Both are available on request.",
    best: ["Moisture and fill level", "Water-based clear liquids", "Inspection through silicon"],
    watch: "Standard silicon cameras do not see this light. You need a camera with a short-wave infrared sensor, and a lens made for it.",
    lights: allVisible,
  },
  {
    id: "white", c: "#cfcab8", name: "White", nm: "2700 K to 6500 K",
    h: "White is for judging color",
    p: "A color camera needs light across the whole visible range. 4000 K is our standard white; 2700, 5000 and 6500 K are available on request.",
    best: ["Color sorting and matching", "Print checks with a color camera", "Parts people also look at"],
    watch: "With a monochrome camera, different colors can end up the same gray. A single color often gives more contrast.",
    lights: allVisible,
  },
];

type A = "std" | "req" | "no";
export const columns = ["UV 365", "UV 385, 405", "Blue 480", "Green 535", "Red 625", "IR 850", "IR 1300, 1450", "White 4000 K", "Other whites"];
export const availability: { name: string; href: string; v: A[] }[] = [
  { name: "C-Bar, N-Bar", href: "/bar-lights", v: ["std", "req", "std", "std", "std", "std", "req", "std", "req"] },
  { name: "N-Bar EW, IW (sealed)", href: "/bar-lights", v: ["no", "no", "std", "std", "std", "std", "req", "std", "req"] },
  { name: "RING-AE", href: "/ring-lights", v: ["no", "no", "std", "std", "std", "std", "req", "std", "req"] },
  { name: "RING-QAE", href: "/ring-lights", v: ["std", "req", "no", "no", "no", "no", "no", "no", "no"] },
  { name: "Backlights and skylights", href: "/backlights", v: ["no", "no", "std", "std", "std", "std", "req", "std", "req"] },
  { name: "Dome", href: "/dome-lights", v: ["no", "no", "std", "std", "std", "std", "req", "std", "req"] },
  { name: "Coaxial", href: "/coaxial-lights", v: ["no", "no", "std", "std", "std", "std", "req", "std", "req"] },
];

export const faqs: { q: string; a: string }[] = [
  { q: "What is the best wavelength for reading barcodes?", a: "Red 625 nm is a good first test for black print on a white or light label. If the code is printed in red, use green or blue. If it sits on colored artwork and is printed in carbon black, try infrared 850 nm. On curved or shiny parts, the shape of the light matters more than its color: use a dome to remove glare." },
  { q: "Should I use 365 nm or 405 nm UV light?", a: "Start with 365 nm for most fluorescent inks and adhesives: it is further from visible light, so the glow is easier to separate from the light source. Some materials respond better at 385 or 405 nm. The material's datasheet often gives the wavelength it absorbs; a test on your own part settles it." },
  { q: "Can a standard camera see infrared light?", a: "A monochrome camera with a silicon sensor sees 850 nm, with lower sensitivity than in visible light. Many color cameras have a filter that blocks infrared. At 1300 and 1450 nm, a silicon sensor sees nothing and you need a short-wave infrared camera." },
  { q: "Do I need a filter on the camera?", a: "For UV fluorescence, yes: a filter that blocks the UV and passes the glow. For a single-color light, a bandpass filter matched to the wavelength is optional but useful, because it blocks most of the ambient light from the workshop." },
  { q: "Is UV or infrared light safe for operators?", a: "Treat both with care. The eye does not react to them as it does to visible light, so a strong source can look dim. Never look into the light, shield the inspection area, and follow the instructions supplied with the product." },
  { q: "Can one light combine several wavelengths?", a: "Yes. Custom LEVAN lights can mix wavelengths in one housing, so one station can take several images of the same part under different colors. Tell us which features you need to see and we propose a combination." },
];
