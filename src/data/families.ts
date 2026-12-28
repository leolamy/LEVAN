// Product family pages (/bar-lights, /ring-lights, ...). One entry per page.
// Facts come from the reference builder data (public/js/ref-data.js), the home page and the SEO plan.
// Datasheet and STEP links stay empty until the files exist; the page then shows "Coming soon".

export interface Model {
  ref: string; // reference builder code, used for the Configure link
  name: string;
  kind: string; // short description of the version
  conn: string;
  ip?: string;
  datasheet?: string; // e.g. "/datasheets/c-bar-e.pdf" (files in public/datasheets/)
  step?: string; // e.g. "/step/c-bar-e.step" (files in public/step/)
}
export interface ModelGroup {
  title?: string;
  note?: string;
  models: Model[];
}
export interface Family {
  slug: string;
  anim: "dome" | "bar" | "ring" | "backlight" | "coaxial" | "spot";
  name: string; // short name for breadcrumbs and menus
  photo: string; // product cut-out shown in the black "Why this light" band
  one: string; // singular with article, used in headings
  seoTitle: string;
  description: string;
  h1: string;
  lead: string;
  animLabel: string;
  configure?: string; // default model for the Configure button
  strengths: { t: string; d: string }[];
  uses: string[];
  wavelengths: string;
  options: string[];
  groups: ModelGroup[];
  aside?: { t: string; d: string; href: string; link: string };
  faqs: { q: string; a: string }[];
}

const E = "Direct: on and off or continuous, 24 V DC";
const I = "Programmable over USB-C, thermally regulated in overdrive";
const WL_ALL = "UV 365, 385 and 405 nm, blue 480 nm, green 535 nm, red 625 nm, IR 850, 1300 and 1450 nm, and white from 2700 K to 6500 K.";
const WL_STD = "Blue 480 nm, green 535 nm, red 625 nm, IR 850, 1300 and 1450 nm, and white from 2700 K to 6500 K. Other wavelengths on request.";

// Shared by every family: the edge over the large vision lighting brands.
export const common = [
  { t: "Designed in Texas", d: "Design, engineering, quotes and support from The Woodlands, TX, for North America." },
  { t: "2 to 3 weeks lead time", d: "Standard lights ship in 2 to 3 weeks, built to your size and wavelength." },
  { t: "No minimum order", d: "One light for a test bench or a full line: same price list, same support." },
  { t: "I versions: overdrive without drift", d: "Programmable over USB-C, thermally regulated even in overdrive, with a lifetime warranty." },
];

export const families: Family[] = [
  {
    slug: "bar-lights",
    photo: "/img/cut-c-bar-e.webp",
    anim: "bar",
    name: "Bar lights",
    one: "a bar light",
    seoTitle: "Machine Vision Bar Lights, UV to IR",
    description: "LED bar lights for machine vision: C-Bar and N-Bar, UV 365 nm to IR 1450 nm, lenses from 6° to 70°, direct or programmable with overdrive.",
    h1: "Machine vision bar lights",
    lead: "Compact, powerful and directional. Use them straight on, at an angle, in pairs or at a low angle for dark field: engraving, dot peen, embossing and scratches stand out.",
    animLabel: "Animated diagram: two LEVAN bar lights at a low angle switch on, then the view pulls back to the inspection machine. Engraved plates pass between the bars, the engraving glows, each serial number and code is read and the screen shows OK.",
    configure: "CBE",
    strengths: [
      { t: "Dark field at a low angle", d: "Placed low and to the side, the light only returns from edges and marks, so engraving and scratches glow on a dark surface." },
      { t: "Lenses from 6° to 70°", d: "Narrow lenses throw light far and hard; wide lenses cover a large field close to the part." },
      { t: "Two sizes, one system", d: "C-Bar is a Ø26 mm miniature bar; N-Bar covers long lengths for conveyors and large fields of view." },
    ],
    uses: ["Engraving, dot peen and embossed marks", "Scratches and surface defects on machined metal", "Long parts, webs and conveyors", "Codes and print at an angle, avoiding glare", "Several bars around a part for even light", "Lighting and signals inside machines"],
    wavelengths: WL_ALL,
    options: ["Lenses: none, 6°, 15°, 25°, 45°, 70°", "Clear diffuser, others on request", "Polarizer and filters", "IP54 option on N-Bar", "M8 or M12 connector"],
    groups: [
      { title: "Vision bar lights", models: [
        { ref: "CBE", name: "C-Bar E", kind: E, conn: "M8, 3 pins", datasheet: "/datasheets/c-bar-e.pdf" },
        { ref: "CBI", name: "C-Bar I", kind: I, conn: "M8, 4 pins", datasheet: "/datasheets/c-bar-i.pdf" },
        { ref: "NBE", name: "N-Bar E", kind: E, conn: "M12, 4 pins", ip: "IP54 option", datasheet: "/datasheets/n-bar-e.pdf" },
        { ref: "NBI", name: "N-Bar I", kind: I, conn: "M12, 4 pins", ip: "IP54 option", datasheet: "/datasheets/n-bar-i.pdf" },
        { ref: "NBEW", name: "N-Bar EW", kind: "Direct, in a sealed tube housing", conn: "M12, 4 pins", ip: "IP68", datasheet: "/datasheets/n-bar-ew.pdf" },
        { ref: "NBIW", name: "N-Bar IW", kind: "Programmable, in a sealed tube housing", conn: "M12, 4 pins" },
      ] },
      { title: "Machine bar lights", note: "General lighting and signal lights for inside machines, in white or RGB/RGBW.", models: [
        { ref: "MCL", name: "MBARC-L", kind: "Machine lighting, white or RGBW", conn: "Cord" },
        { ref: "MCG", name: "MBARC-G", kind: "Signal light, RGB or RGBW", conn: "M12, 4 pins" },
        { ref: "MNL", name: "MBARN-L", kind: "Machine lighting, white or RGBW", conn: "Socket", ip: "IP54 option" },
        { ref: "MNG", name: "MBARN-G", kind: "Signal light, RGB or RGBW", conn: "M12, 4 pins", ip: "IP54 option" },
      ] },
    ],
    faqs: [
      { q: "What is a bar light used for in machine vision?", a: "A bar light is a long, directional LED light. Straight above the part it gives bright, even light along a line, which suits conveyors and long parts. Tilted to a low angle it gives dark field lighting: the flat surface stays dark and only edges, engraving, dot peen marks and scratches send light back to the camera." },
      { q: "What is the difference between C-Bar and N-Bar?", a: "C-Bar is a miniature Ø26 mm bar light for tight spaces, with an M8 connector. N-Bar is the larger bar for long lengths and large fields of view, with an M12 connector and an IP54 option. Both come in E (direct) and I (programmable) versions, from UV to IR." },
      { q: "Which lens angle should I choose?", a: "Use a narrow lens (6° to 25°) when the light sits far from the part or must be intense on a small strip, and a wide lens (45° to 70°) when the light is close and must cover a wide field evenly. Without a lens the light is the widest and softest. LEVAN engineers can confirm the choice on your parts." },
    ],
  },
  {
    slug: "ring-lights",
    photo: "/img/cut-ring.webp",
    anim: "ring",
    name: "Ring lights",
    one: "a ring light",
    seoTitle: "Machine Vision Ring Lights, Visible, IR and UV",
    description: "LED ring lights for machine vision: even, shadow-free light around the lens for labels, print and codes. Visible, infrared and UV 365 nm versions.",
    h1: "Machine vision ring lights",
    lead: "Mounted around the lens, a ring light sends even, shadow-free light straight onto the target. The simple, reliable choice for labels, print and codes on matte surfaces.",
    animLabel: "Animated diagram: a LEVAN ring light around the camera lens switches on, then the view pulls back to the inspection machine. Cartons pass under the camera, the label code on each is read and the screen shows OK.",
    configure: "RGAE",
    strengths: [
      { t: "On the camera axis", d: "The light follows the lens: no shadows from the part, and one light to mount instead of several." },
      { t: "Even bright field", d: "Diffusers and lenses spread the light evenly across the field of view." },
      { t: "UV version", d: "RING-QAE lights at 365 nm to make fluorescent inks, glue and marks glow." },
    ],
    uses: ["Labels and print on matte surfaces", "Data Matrix codes on matte surfaces", "Presence and absence checks", "Cartons, boxes and packaging", "Fluorescent marks and glue under UV", "General purpose inspection"],
    wavelengths: "RING-AE: " + WL_STD + " RING-QAE: UV 365 nm, with 385 and 405 nm on request.",
    options: ["Lenses: none, 15°, 25°, 45°, 70° (60° on the UV version)", "Clear diffuser", "Polarizer and filters", "M12 cord connector"],
    groups: [{ models: [
      { ref: "RGAE", name: "RING-AE", kind: E, conn: "M12, 4 pins, cord" },
      { ref: "RGQAE", name: "RING-QAE", kind: "UV 365 nm, direct, 24 V DC", conn: "M12, 4 pins, cord" },
    ] }],
    faqs: [
      { q: "When should I use a ring light instead of a dome light?", a: "Choose a ring light when the surface is matte or only slightly reflective: labels, print, cardboard and plastic. On shiny, curved parts a ring light reflects as a bright ring in the image; there a dome light, which lights from every angle, removes the glare." },
      { q: "How far from the part should a ring light be?", a: "Most ring lights work best close enough for the light to cover the field of view evenly. A lens on the LEDs lets the ring work from further away by concentrating the light. Give us the working distance and field of view and we suggest the size and lens." },
      { q: "Can a ring light detect fluorescent marks?", a: "Yes. The RING-QAE version lights at 365 nm UV. Fluorescent inks, glue beads, coatings and security marks glow under it, usually seen through a filter on the camera that blocks the UV itself." },
    ],
  },
  {
    slug: "backlights",
    photo: "/img/cut-backlight.webp",
    anim: "backlight",
    name: "Backlights and skylights",
    one: "a backlight",
    seoTitle: "Machine Vision Backlights and Skylights",
    description: "LED backlights for machine vision: sharp silhouettes to measure edges, holes and outlines, plus skylights (flat domes) for diffuse light from above.",
    h1: "Machine vision backlights and skylights",
    lead: "Placed behind the part, a backlight turns it into a sharp black silhouette: edges, holes and outlines are measured to the pixel. Skylights use the same flat, even panel above the part, with an opening for the camera.",
    animLabel: "Animated diagram: a LEVAN backlight under a glass section of the conveyor switches on, then the view pulls back to the inspection machine. Metal gaskets pass over the light, each becomes a black silhouette, its holes are measured and the screen shows OK.",
    configure: "BL20",
    strengths: [
      { t: "Sharp silhouettes", d: "An even opal panel gives high contrast at every edge, for repeatable gauging and measurement." },
      { t: "Panels, bars and skylights", d: "Square and rectangular panels from 50 mm, bar-format backlights for long parts, and skylights with a camera opening." },
      { t: "IP67 versions", d: "BL20-W, BLNBAR-EW and BLNBAR-IW are sealed for washdown areas." },
    ],
    uses: ["Dimensions, gauging and edge positions", "Holes, slots and outlines", "Presence and absence checks", "Clear and translucent parts: bottles, films, glass", "Long and narrow parts, with bar backlights", "Skylights: flat, diffuse light on flat parts seen from above"],
    wavelengths: WL_STD,
    options: ["Opal white diffuser", "Size to your field of view", "IP67 versions", "M8 or M12 connector, socket or cord"],
    groups: [
      { title: "Backlight panels", models: [
        { ref: "BL20", name: "BL20", kind: "Backlight panel, 24 V DC", conn: "M8, 3 pins" },
        { ref: "BL20W", name: "BL20-W", kind: "Backlight panel, sealed", conn: "M8, 3 pins", ip: "IP67" },
        { ref: "BL20A", name: "BL20-A", kind: "Backlight panel, 24 V DC", conn: "M12, 4 pins, cord" },
        { ref: "BL40AE", name: "BL40-AE", kind: E, conn: "M12, 4 pins, cord" },
        { ref: "BL40AI", name: "BL40-AI", kind: I, conn: "M12, 4 pins, cord" },
      ] },
      { title: "Bar backlights", note: "The N-Bar body with an opal diffuser, for long and narrow parts.", models: [
        { ref: "BLNBE", name: "BLNBAR-E", kind: E, conn: "M12, 4 pins", ip: "IP54 option" },
        { ref: "BLNBI", name: "BLNBAR-I", kind: I, conn: "M12, 4 pins", ip: "IP54 option" },
        { ref: "BLNBEW", name: "BLNBAR-EW", kind: "Direct, sealed", conn: "M12, 4 pins", ip: "IP67" },
        { ref: "BLNBIW", name: "BLNBAR-IW", kind: "Programmable, sealed", conn: "M12, 4 pins", ip: "IP67" },
      ] },
      { title: "Skylights (flat domes)", note: "A flat panel above the part with an opening for the lens: diffuse light where a dome would not fit.", models: [
        { ref: "KL40AE", name: "KL40-AE", kind: E, conn: "M12, 4 pins, cord", datasheet: "/datasheets/kl4x-ae.pdf" },
        { ref: "KL41AE", name: "KL41-AE", kind: E, conn: "M12, 4 pins, cord", datasheet: "/datasheets/kl4x-ae.pdf" },
        { ref: "KL40AI", name: "KL40-AI", kind: I, conn: "M12, 4 pins, cord" },
        { ref: "KL41AI", name: "KL41-AI", kind: I, conn: "M12, 4 pins, cord" },
      ] },
    ],
    faqs: [
      { q: "What is a backlight used for in machine vision?", a: "A backlight sits behind the part, facing the camera. The part blocks the light and appears as a sharp dark silhouette on a bright background, which makes edges, holes and outlines easy to measure. It is also the standard way to inspect clear and translucent parts such as bottles, films and glass." },
      { q: "What is a skylight?", a: "A skylight, also called a flat dome light, is a flat, diffuse LED panel placed above the part, with an opening in the middle for the camera lens. It gives soft, even light on flat and slightly reflective parts, and fits where a dome light would be too tall." },
      { q: "How big should the backlight be?", a: "Slightly larger than the field of view, so the edges of the part sit on an even area of the panel. For long parts, a bar backlight is often enough. Send us the field of view and we size it." },
    ],
  },
  {
    slug: "dome-lights",
    photo: "/img/cut-dome.webp",
    anim: "dome",
    name: "Dome lights",
    one: "a dome light",
    seoTitle: "Machine Vision Dome Lights for Shiny Parts",
    description: "Dome lights for machine vision: diffuse light from every angle removes glare on cans, foil, chrome and reflective barcodes. IP67 versions available.",
    h1: "Machine vision dome lights",
    lead: "A dome surrounds the part with diffuse light coming from every angle. Glare and hot spots disappear on curved, shiny and uneven parts, so codes and defects read on the first try.",
    animLabel: "Animated diagram: a LEVAN dome light switches on, then the view pulls back to the inspection machine it is built into. Cans pass under the dome, each barcode is read, the operator screen shows OK and the stack light turns green.",
    configure: "DMAE",
    strengths: [
      { t: "No glare on shiny parts", d: "Light from every direction leaves no single reflection for the camera to see." },
      { t: "Codes on curved surfaces", d: "Barcodes and Data Matrix codes on cans, foil and blister packs read reliably." },
      { t: "IP67 versions", d: "DOM-AEW and DOM-AIW are sealed for washdown areas." },
    ],
    uses: ["Barcodes on cans and curved packaging", "Foil, blister packs and wrinkled film", "Chrome and polished metal", "Bearings", "Embossed and uneven surfaces", "Reflective labels"],
    wavelengths: WL_STD,
    options: ["Diameter to your part", "IP67 versions", "M12 cord connector"],
    groups: [{ models: [
      { ref: "DMAE", name: "DOM-AE", kind: E, conn: "M12, 4 pins, cord" },
      { ref: "DMAI", name: "DOM-AI", kind: I, conn: "M12, 4 pins, cord" },
      { ref: "DMAEW", name: "DOM-AEW", kind: "Direct, sealed", conn: "M12, 4 pins, cord", ip: "IP67" },
      { ref: "DMAIW", name: "DOM-AIW", kind: "Programmable, sealed", conn: "M12, 4 pins, cord", ip: "IP67" },
    ] }],
    aside: { t: "Low on space? Use a skylight", d: "A skylight is a flat panel above the part with an opening for the lens. It gives soft, diffuse light on flat parts and fits where a dome would be too tall.", href: "/backlights#models", link: "See the skylights" },
    faqs: [
      { q: "Why use a dome light for barcode reading on cans?", a: "A can is curved and shiny, so any direct light shows up as a bright reflection across the code. A dome lights the can from every angle at once, so there is no single reflection: the barcode reads with even contrast all around the curve." },
      { q: "What is the difference between a dome light and a coaxial light?", a: "A dome removes glare on curved and uneven shiny parts by lighting from every angle. A coaxial light sends light straight down the camera axis and is made for flat, mirror-like surfaces seen head-on, such as wafers, laser marking on flat metal and PCBs." },
      { q: "How large should the dome be?", a: "The part should sit well inside the dome's opening, and the dome close enough that its light wraps around the part. We size the diameter from your part and working distance." },
    ],
  },
  {
    slug: "coaxial-lights",
    photo: "/img/cut-coaxial.webp",
    anim: "coaxial",
    name: "Coaxial lights",
    one: "a coaxial light",
    seoTitle: "Machine Vision Coaxial Lights for Flat Parts",
    description: "Coaxial lights for machine vision: light along the camera axis for flat, reflective surfaces such as wafers, PCBs, mirrors and laser-marked metal.",
    h1: "Machine vision coaxial lights",
    lead: "Light enters from the side and a beam splitter turns it down the camera axis. Flat, mirror-like surfaces turn evenly bright, and anything that breaks the surface, like an etched code or a scratch, shows dark.",
    animLabel: "Animated diagram: a LEVAN coaxial light between the camera and the conveyor switches on, then the view pulls back to the inspection machine. Silicon wafers pass under the light, each wafer turns bright, its laser-scribed ID is read and the screen shows OK.",
    configure: "CXLAE",
    strengths: [
      { t: "Made for mirror finishes", d: "On flat polished surfaces, light that comes straight back to the lens gives an even bright field." },
      { t: "Marks and defects show dark", d: "Etching, laser marking, scratches and dents scatter the light away and appear dark and sharp." },
      { t: "Compact on the axis", d: "The light, the beam splitter and the camera line up in one compact stack." },
    ],
    uses: ["Wafers and dies", "Laser marking on flat metal", "Data Matrix codes on flat metal", "PCBs and shiny solder pads", "Mirrors, glass and polished parts", "Scratches and dents on flat reflective surfaces"],
    wavelengths: WL_STD,
    options: ["Window size to your field of view", "Opal diffuser", "M12 cord connector"],
    groups: [{ models: [
      { ref: "CXLAE", name: "COAXL-AE", kind: E, conn: "M12, 4 pins, cord" },
      { ref: "CXLAI", name: "COAXL-AI", kind: I, conn: "M12, 4 pins, cord" },
    ] }],
    faqs: [
      { q: "How does a coaxial light work?", a: "The LEDs sit on the side of the housing. A semi-transparent mirror at 45°, the beam splitter, reflects their light straight down onto the part, and the camera looks through the same mirror from above. The light and the view share one axis, hence the name." },
      { q: "When should I use a coaxial light?", a: "When the surface is flat and reflective and seen head-on: wafers, laser marks on flat metal, PCBs, glass and mirrors. On curved shiny parts the reflection leaves the lens, so a dome light works better there." },
      { q: "Why is a coaxial light less bright than other lights?", a: "The beam splitter lets only part of the light reach the part and only part of the reflection reach the camera. The mirror surface sends almost all of the light back, so the image is still bright, but programmable I versions with overdrive help at short exposure times." },
    ],
  },
  {
    slug: "spot-lights",
    photo: "/img/cut-spot.webp",
    anim: "spot",
    name: "Spot lights",
    one: "a spot light",
    seoTitle: "Machine Vision Spot Lights, Long Distance",
    description: "Spot lights for machine vision: a hard, focused beam on pins, connectors, holes and small marks from a long working distance. Built to order.",
    h1: "Machine vision spot lights",
    lead: "A compact, square-bodied light with a focused round beam. It puts a hard, intense spot on one small feature from a long working distance, leaving the rest of the scene dark.",
    animLabel: "Animated diagram: a LEVAN spot light on an arm switches on, then the view pulls back to the inspection machine. Housings pass on the conveyor, the round beam lights the connector on each one, its four pins are checked and the screen shows OK.",
    strengths: [
      { t: "Long working distance", d: "The focused beam keeps its intensity far from the part, out of the way of robots and tooling." },
      { t: "One feature, lit hard", d: "Only the area that matters is lit, so it stands out from a busy background." },
      { t: "Built to order", d: "Beam angle, wavelength and mounting are chosen for your application." },
    ],
    uses: ["Pins and connectors", "Holes and threads", "Small marks", "Spots inside deep parts", "Long working distances", "Highlighting one feature in a busy scene"],
    wavelengths: WL_STD,
    options: ["Beam angle to your distance", "Wavelength to your part", "Mounting to your machine"],
    groups: [],
    faqs: [
      { q: "When should I use a spot light?", a: "When the feature is small and the light must stay far from the part, or when only one area should be lit so it stands out from its surroundings: pins in a connector, a hole, a small mark, the bottom of a deep part." },
      { q: "How do I choose the beam angle?", a: "From the working distance and the size of the area to light. A narrow beam keeps the spot small and intense far away; a wider beam covers more at a short distance. Send us both and we choose the optics." },
      { q: "Are spot lights available from stock?", a: "LEVAN spot lights are built to order, so the beam, wavelength and mounting match your machine. Contact us with your application for a quote." },
    ],
  },
];
