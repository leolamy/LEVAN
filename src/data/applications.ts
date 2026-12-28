// Lighting by application (/lighting-techniques). Feeds the 3D lab (public/js/lighting-lab.js), the guide and the table.
// The lab draws each part by id: a new application also needs a part in lighting-lab.js.
// Verdicts: "b" best choice, "o" can work, "n" poor choice.
export type V = "b" | "o" | "n";
export const lights: { id: string; name: string; short: string; href: string }[] = [
  { id: "back", name: "Backlight", short: "Backlight", href: "/backlights" },
  { id: "ring", name: "Ring light", short: "Ring", href: "/ring-lights" },
  { id: "dome", name: "Dome light", short: "Dome", href: "/dome-lights" },
  { id: "sky", name: "Skylight (flat dome)", short: "Skylight", href: "/backlights#models" },
  { id: "coax", name: "Coaxial light", short: "Coaxial", href: "/coaxial-lights" },
  { id: "low", name: "Low-angle bars", short: "Low-angle bars", href: "/bar-lights" },
  { id: "spot", name: "Spot light", short: "Spot", href: "/spot-lights" },
  { id: "uv", name: "UV ring and filter", short: "UV + filter", href: "/ring-lights" },
];

export interface App {
  id: string;
  name: string; // lab button
  h: string; // guide heading
  start: string; // the light first shown in the lab: a common wrong pick
  p: string;
  tip: string;
  alt: [string, string]; // [start light, best light]
  r: Record<string, [V, string]>;
}

export const apps: App[] = [
  {
    id: "codes", name: "Code on a shiny can", h: "Codes on curved, reflective parts", start: "ring",
    p: "A curved, shiny surface acts like a mirror: it reflects a small light source as a bright line that covers the code. A dome lights the part from all around, so there is no single bright line left to reflect.",
    tip: "Mount the dome close to the part. The further away it sits, the less it covers the curve.",
    alt: ["Barcode on a can under a ring light, with bright glare lines over the bars", "The same barcode under a dome light, evenly lit and readable"],
    r: {
      back: ["n", "You see the outline of the can, but not the code."],
      ring: ["n", "The can mirrors the ring as bright lines, right over the bars."],
      dome: ["b", "Light comes from all around. No glare line, and all the bars show."],
      sky: ["o", "The top of the curve reads well, but the sides fall into the dark."],
      coax: ["n", "Only the top of the curve reflects back. The sides stay dark."],
      low: ["o", "The center is free of glare but dim, and the sides get too bright."],
      spot: ["n", "One side is bright and the other falls into the dark."],
      uv: ["n", "This ink does not glow, so the picture stays dark."],
    },
  },
  {
    id: "pouch", name: "Date on a foil pouch", h: "Print on wrinkled foil", start: "ring",
    p: "Each wrinkle reflects light in a different direction, so a small light leaves random bright spots over the text. A dome lights all the wrinkles from everywhere, and the foil becomes one even background.",
    tip: "Short on height? Try a skylight on smoother foil. With both, keep the text away from the camera opening.",
    alt: ["Date code on a wrinkled foil pouch under a ring light, broken up by bright and dark patches", "The same date code under a dome light, dark on an even bright foil"],
    r: {
      back: ["n", "Foil blocks the light. You only see the outline."],
      ring: ["n", "The wrinkles sparkle and break up the text."],
      dome: ["b", "The wrinkles fade away and the date stands out."],
      sky: ["o", "Soft wrinkles fade, but steep folds stay dark."],
      coax: ["n", "Flat areas shine, slopes turn dark. The text gets lost."],
      low: ["n", "The wrinkles light up instead of the text."],
      spot: ["n", "Random bright spots, and most of the foil stays dark."],
      uv: ["n", "This ink does not glow, so the picture stays dark."],
    },
  },
  {
    id: "edges", name: "Edges and holes", h: "Dimensions, holes and outlines", start: "ring",
    p: "To measure a part, the camera needs a clean edge. A backlight sits behind the part, so holes turn white and metal turns black, whatever the color or finish of the surface.",
    tip: "Choose a panel larger than the part, so the light reaches past the outline on all sides.",
    alt: ["Metal plate with holes under a ring light, with surface texture and soft contrast at the edges", "The same plate on a backlight, a sharp black silhouette with white holes"],
    r: {
      back: ["b", "A sharp black silhouette. Holes and edges are ready to measure."],
      ring: ["o", "The holes show, but the metal texture disturbs the edge."],
      dome: ["o", "Even light. Good to check a hole is there, less so to measure it."],
      sky: ["o", "Bright metal, dark holes. Good to check, less so to measure."],
      coax: ["o", "Bright metal, dark holes. It works while the part stays flat and level."],
      low: ["n", "Only the rims glow. The rest of the part disappears."],
      spot: ["n", "Uneven light: one side is bright, the other fades away."],
      uv: ["n", "Nothing on this part glows, so the picture stays dark."],
    },
  },
  {
    id: "thread", name: "Screw thread", h: "Threads and round parts", start: "ring",
    p: "A round metal part reflects bright lines that move with every small turn. With a backlight, only the outline counts: each thread shows as a clean black tooth, ready to count or measure.",
    tip: "For a sharper edge on round parts, add a collimating film to the backlight.",
    alt: ["Metal screw under a ring light, with bright reflections and an unclear outline", "The same screw on a backlight, a black silhouette with sharp threads"],
    r: {
      back: ["b", "A clean black outline. Each thread is easy to measure."],
      ring: ["n", "Bright lines on the metal, and the sides fade into the dark."],
      dome: ["o", "The threads show, but the outline is less sharp."],
      sky: ["n", "The top of the screw is bright, but the sides fade out."],
      coax: ["n", "Only the top of the screw reflects. The outline is lost."],
      low: ["n", "The slopes glow in patches, not along the whole outline."],
      spot: ["n", "One side is lit, the other disappears."],
      uv: ["n", "Bare metal does not glow, so the picture stays dark."],
    },
  },
  {
    id: "print", name: "Print on a matte box", h: "Print and labels on matte surfaces", start: "low",
    p: "Matte paper and cardboard spread light in all directions, so glare is rarely a problem. A ring light around the lens, or a bar light, gives simple, even light and the ink does the rest.",
    tip: "If the label has a glossy film, treat it as a shiny part and compare with a dome.",
    alt: ["Printed label under low-angle bar lights, dim and gray", "The same label under a ring light, bright with dark, clear print"],
    r: {
      back: ["n", "The box blocks the light. You only see its outline."],
      ring: ["b", "Even light on matte paper. The print is dark and clear."],
      dome: ["o", "It reads well too, but a dome takes more space than you need here."],
      sky: ["o", "Clear, even light. Most useful when the area is large."],
      coax: ["o", "It reads, but this light is made for flat, shiny parts."],
      low: ["n", "The light skims over the paper, so the picture is dim."],
      spot: ["o", "Readable in the center, darker at the corners."],
      uv: ["n", "This ink does not glow, so the picture stays dark."],
    },
  },
  {
    id: "laser", name: "Laser mark on metal", h: "Laser marking on flat metal", start: "ring",
    p: "Flat polished metal is a mirror. A coaxial light sends light down the camera axis, so the metal reflects it straight back and turns bright. The rough laser mark scatters the light and stays dark.",
    tip: "Keep the part level. If the metal is not perfectly flat, compare with a dome.",
    alt: ["Laser-marked code on polished metal under a ring light, with a dark center and bright reflections at the corners", "The same code under a coaxial light, dark on an even bright background"],
    r: {
      back: ["n", "Metal blocks the light. The mark is on the wrong side."],
      ring: ["n", "The metal mirrors the ring itself, so the background is uneven."],
      dome: ["o", "Bright metal, but the camera opening shows as a dark spot."],
      sky: ["o", "Bright metal, but the camera opening shows as a dark spot."],
      coax: ["b", "The metal turns evenly bright and the mark stands out dark."],
      low: ["o", "The mark is bright on dark metal. Dust and scratches show too."],
      spot: ["n", "The light bounces away from the lens, so contrast is weak."],
      uv: ["n", "Bare metal does not glow, so the picture stays dark."],
    },
  },
  {
    id: "pcb", name: "Circuit board pads", h: "Pads on a circuit board", start: "ring",
    p: "Bare metal pads are small flat mirrors. A coaxial light makes them all bright at the same time, while the board around them stays dark, so position and missing pads are easy to check.",
    tip: "Red light makes copper stand out from a green board. Solder joints are curved: compare with a dome.",
    alt: ["Circuit board under a ring light, with some pads bright and others dark", "The same board under a coaxial light, with all the pads bright on a dark board"],
    r: {
      back: ["n", "The board blocks the light. The pads are hidden."],
      ring: ["n", "Pads near the corners shine, those in the center stay dark."],
      dome: ["o", "Most pads are bright, but those in the center look darker."],
      sky: ["o", "Most pads are bright, but those in the center look darker."],
      coax: ["b", "All the pads are bright and the board stays dark."],
      low: ["n", "Flat pads send this light away and stay dark."],
      spot: ["n", "The pads reflect the beam away from the lens."],
      uv: ["n", "The pads do not glow, so the picture stays dark."],
    },
  },
  {
    id: "scratch", name: "Engraving and scratches", h: "Engraving, dot peen and scratches", start: "ring",
    p: "These marks have the same color as the metal; only their shape is different. Light from a low angle passes over the flat surface and only catches the slopes, so the marks glow on a dark background.",
    tip: "Light from all four sides. With one bar, a scratch in line with the light can stay hidden.",
    alt: ["Engraved metal under a ring light, with the marks lost in a patchy reflection", "The same metal under low-angle bar lights, with engraving and scratches glowing on black"],
    r: {
      back: ["n", "You see the outline, but nothing on the surface."],
      ring: ["n", "The metal mirrors the ring, so half of the marks get lost."],
      dome: ["n", "Light from all sides fills in the slopes. The marks fade."],
      sky: ["o", "Marks show dark on bright metal, but the center is darker."],
      coax: ["o", "Marks show dark on bright metal. It needs a smooth, level surface."],
      low: ["b", "Flat metal turns black. Engraving and scratches glow."],
      spot: ["n", "Only the slopes that face the light show up."],
      uv: ["n", "Bare metal does not glow, so the picture stays dark."],
    },
  },
  {
    id: "rubber", name: "Raised text on rubber", h: "Raised text on black rubber", start: "ring",
    p: "Black on black gives the camera nothing to read: text and background have the same color. Light from a low angle catches the sides of the raised letters and leaves the flat rubber dark.",
    tip: "Rough or curved rubber, like a tire? Combine several pictures, each lit from a different side.",
    alt: ["Raised letters on black rubber under a ring light, almost invisible", "The same letters under low-angle bar lights, with bright outlines on black"],
    r: {
      back: ["n", "Rubber blocks the light. The text is hidden."],
      ring: ["n", "Black text on black rubber, with very little contrast."],
      dome: ["n", "Even light on an even black. The text almost disappears."],
      sky: ["n", "Black text on black rubber, with very little contrast."],
      coax: ["o", "The letter edges turn dark, but the contrast is low."],
      low: ["b", "The sides of the letters glow and the rubber stays black."],
      spot: ["n", "Only the sides that face the light show up."],
      uv: ["n", "Rubber does not glow, so the picture stays dark."],
    },
  },
  {
    id: "hole", name: "Screw in a deep hole", h: "Parts at the bottom of a deep hole", start: "dome",
    p: "Light has to get down the hole and back up to the camera. Light from the sides stops at the rim, so the bottom stays black. A spot light right beside the lens sends a narrow beam almost straight down.",
    tip: "Keep the light as close to the lens axis as you can. The deeper the hole, the smaller the angle must be.",
    alt: ["A metal block under a dome light: the surface is bright and the hole looks black", "The same block under a spot light: the screw at the bottom of the hole is clearly visible"],
    r: {
      back: ["n", "The hole does not go through, so only the outline of the block shows."],
      ring: ["o", "Part of the light gets in. The screw shows, but it is dim."],
      dome: ["n", "The light comes from the sides and stops at the rim."],
      sky: ["n", "Most of the light lands on the surface, and little gets down."],
      coax: ["o", "The light goes straight down and reaches the screw, but it must sit close to the part."],
      low: ["n", "The light skims the surface and never enters the hole."],
      spot: ["b", "The narrow beam goes down the hole. The screw is bright and clear."],
      uv: ["n", "Metal does not glow, so the picture stays dark."],
    },
  },
  {
    id: "uv", name: "Clear glue", h: "Adhesives and fluorescent marks", start: "ring",
    p: "Clear glue is almost invisible in normal light. Many adhesives contain a tracer that glows under ultraviolet. A filter on the lens blocks the UV and passes the glow, so gaps in the bead are easy to find.",
    tip: "Check that your adhesive contains a tracer, and shield the station: never look into a UV light.",
    alt: ["Clear glue bead on a gray plate under a ring light, hard to see", "The same bead under UV light with a filter, glowing on black with the gap clearly visible"],
    r: {
      back: ["n", "The plate blocks the light. The glue is hidden."],
      ring: ["n", "The clear glue has almost the same gray as the plate."],
      dome: ["n", "Even light hides the clear glue even more."],
      sky: ["n", "Even light hides the clear glue even more."],
      coax: ["o", "The rounded bead looks darker, but other marks do too."],
      low: ["o", "The sides of the bead glow, but so do dust and scratches."],
      spot: ["n", "A few bright reflections, not the whole bead."],
      uv: ["b", "The glue glows and the rest goes dark. The gap is easy to see."],
    },
  },
  {
    id: "hidden", name: "Invisible code", h: "Invisible codes on packaging", start: "ring",
    p: "Some codes are printed with an ink that nobody can see, to trace a product or keep the design clean. Under ultraviolet the ink glows, and a filter on the lens leaves only the code in the picture.",
    tip: "White paper often glows a little too. Test the ink on your real packaging.",
    alt: ["White box under a ring light, showing only the normal print", "The same box under UV light with a filter, with a hidden code glowing on black"],
    r: {
      back: ["n", "The box blocks the light. You only see its outline."],
      ring: ["n", "The normal print shows. The hidden code does not."],
      dome: ["n", "The normal print shows. The hidden code does not."],
      sky: ["n", "The normal print shows. The hidden code does not."],
      coax: ["n", "The normal print shows. The hidden code does not."],
      low: ["n", "A dim view of the normal print. No hidden code."],
      spot: ["n", "The normal print shows. The hidden code does not."],
      uv: ["b", "The hidden code glows and the normal print disappears."],
    },
  },
];

export const faqs: { q: string; a: string }[] = [
  { q: "What are the main machine vision lighting techniques?", a: "Backlighting puts the light behind the part to show its outline. Bright field sends light back to the camera from the front, with a ring, bar or coaxial light. Dark field uses a low angle so that only edges, engraving and scratches shine. Diffuse lighting uses a dome, or a skylight where height is limited, to light the part evenly and remove glare. UV fluorescence makes some inks and glues glow." },
  { q: "How do I stop glare on a shiny part?", a: "Change the shape of the light before you change its power. Use a dome for curved or uneven parts and a coaxial light for flat, mirror-like parts. If space is limited, a skylight above the part, a change of angle, or a polarizer on both the light and the lens can also help." },
  { q: "What is the difference between bright field and dark field?", a: "In bright field, the surface reflects light into the camera: the background is bright and marks are dark. In dark field, the light comes from a low angle and the flat surface reflects it away: the background is dark and edges or scratches are bright." },
  { q: "Can I use a ring light for everything?", a: "A ring light is a good first choice for matte parts, labels and general checks. On shiny parts, the camera often sees the reflection of the ring itself. That is when a dome, a coaxial light or low-angle bars work better." },
  { q: "Should I choose the light before the camera?", a: "Choose them together, but test the light early. The light creates the contrast, and the camera can only record it. The size of the part, the working distance and the space around it decide which lights can fit." },
];
