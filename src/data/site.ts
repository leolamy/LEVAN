// All catalog text. Sources: current levancorp.com pages, the brochure (docs/spec.md),
// and the public C-Bar datasheets (JDS-CBE-V1.0, JDS-CBS-V1.0). Do not add claims that are in none of them.

export const PHONE = "+1 (951) 415-5582";
export const PHONE_HREF = "tel:+19514155582";

export interface Family {
  slug: string;
  name: string;
  title: string;
  description?: string;
}

// Order is the brochure catalog order (01 to 06).
export const FAMILIES: Family[] = [
  { slug: "bar", name: "Bar lights", title: "Bar Lights", description: "Compact and powerful vision lighting, available with different configurations." },
  { slug: "ring", name: "Ring lights", title: "Ring Lights", description: "Bright, uniform, and shadow-free illumination centered on a target." },
  { slug: "backlight", name: "Backlights & light panels", title: "Backlights & Light Panels", description: "Measure outer dimensions, find edges, check holes, and inspect transparent parts like glass or films." },
  { slug: "coaxial", name: "Coaxial", title: "Coaxial Lights" },
  { slug: "dome", name: "Dome", title: "Dome Lights" },
  { slug: "spot", name: "Spot", title: "Spot Lights" },
];

export const SETUP = [
  "Variable sizes",
  "UV, Blue, Green, Red, NIR, SWIR, White",
  "Filter and polarizer compatible",
  "Programmable intensity and strobe",
  "Customization",
];

// Values are copied from the datasheets as published. A string is shared by both models; [E, S] differs.
type Value = string | [string, string];
const SPEC_ROWS: [string, [string, Value][]][] = [
  ["Lighting", [
    ["Type", "Barlight"],
    ["Mode", "Direct"],
    ["Lighting source", "White, Red, Green, Blue, IR, UV"],
    ["Wavelength (nm)", "R 625, G 530, B 480, IR 850, UV 365"],
    ["White temperature", "4000K (std), 2700K, 6500K"],
    ["Useful dimensions (mm)", "40mm, 75 to 2500mm"],
    ["LED spacing", "75mm"],
    ["LED lifetime", "50,000 h"],
    ["Warranty", "3 years"],
  ]],
  ["Electronics", [
    ["Power supply", "24 Vdc ±10%"],
    ["Strobe function", ["Yes, Strobe C (continuous)", "Yes, Strobe C (continuous and pulse), Strobe P (pulse only)"]],
    ["Strobe C input", "10-30 Vdc (light power = 100%), continuous or pulse on pin C"],
    ["Boost function", ["No", "Yes, on pin P"]],
    ["Strobe P input", ["", "10-30 Vdc (light power = 300%), only pulse on pin P. Max time on 400 ms. Min time off 100 ms."]],
    ["Consumption (W)", ["2W to 95W (150mm to 2500mm), according to color", "2W to 190W (150mm to 2500mm), according to color"]],
    ["Consumption (A)", ["83mA to 253mA (150mm to 2500mm), according to color", "83mA to 506mA (150mm to 2500mm), according to color"]],
    ["Connector", "M8-4P-M (socket)"],
    ["Connector pins", ["C, NC, GND, 24V", "C, P, GND, 24V"]],
  ]],
  ["Optics", [
    ["Diffuser", "Clear (other options available)"],
    ["Lenses", "Without, 6°, 15°, 25°, 45°, 60° (UV), 70°, 10x50°"],
    ["Filter", "Polarized (optional)"],
  ]],
  ["Environment", [
    ["Operating temperature", "0°C to 40°C (no thermal shock)"],
    ["Cooling", "Passive (through body)"],
    ["Storage temperature", "-20°C to 70°C (no thermal shock)"],
    ["Ambient humidity", "≤ 80%"],
    ["IP protection", "IP50 (standard), IP64 (option), IP69K (other model)"],
    ["Labels", "RoHS, CE"],
  ]],
  ["Options", [
    ["Filter", "Polarized"],
    ["Diffuser material", "Satin, white opal"],
    ["Power supply", "General power supply, no feedback control required"],
  ]],
  ["Accessories", [
    ["Power cord", "M8-4P-F (2m, 5m, 10m)"],
    ["Square nuts", "M4 cage nut"],
  ]],
  ["Mechanical", [
    ["Format", "Aluminum profile, diam. 26mm"],
    ["Overall dimensions", "Useful length (15cm, 30cm, 45cm, 60cm) + 37mm x ø26mm"],
    ["Overall length", "Useful length (15cm, 30cm, 45cm, 60cm) + 30mm"],
    ["Body material", "Anodized aluminum (natural)"],
    ["End caps material", "Anodized aluminum (natural)"],
    ["Diffuser material", "PMMA"],
    ["Fixing", "M4 cage nuts (free position, quantity according to size)"],
    ["Weight", "239g in 30cm"],
  ]],
];

const INTRO =
  "is a miniature high-power LED barlight developed for industrial vision, inspection, and automated quality control. Designed to provide direct, powerful and uniform illumination in a compact package, it is available in multiple wavelengths and lengths to support a broad range of machine vision integration requirements.";

export const CBARS = [
  {
    variant: "e",
    name: "C-Bar E",
    datasheet: "JDS-CBE-V1.0",
    summary: "Compact design, efficient, continuous control.",
    intro: [`C-Bar E (Compact Bar Efficient) ${INTRO}`],
  },
  {
    variant: "s",
    name: "C-Bar S",
    datasheet: "JDS-CBS-V1.0",
    summary: "Compact design, high power strobe and continuous control.",
    intro: [
      `C-Bar S (Compact Bar Super Boost) ${INTRO}`,
      "This model includes a boost feature for very high power strobe pulses for short periods of time.",
    ],
  },
];

export function specs(variant: string) {
  const column = variant === "s" ? 1 : 0;
  return SPEC_ROWS.map(([group, rows]) => ({
    group,
    rows: rows
      .map(([label, value]) => [label, typeof value === "string" ? value : value[column]])
      .filter(([, value]) => value),
  }));
}
