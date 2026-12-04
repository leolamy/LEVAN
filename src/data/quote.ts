// Shared by the contact form and functions/api/quote.ts so limits and options cannot drift.
export const CONTACT_EMAIL = "contact@levancorp.com";

export const LIMITS = {
  name: 100,
  email: 200,
  company: 150,
  phone: 40,
  product: 20,
  wavelength: 20,
  quantity: 50,
  message: 5000,
} as const;

export const REQUIRED = ["name", "email", "company", "message"] as const;

export const PRODUCTS: Record<string, string> = {
  bar: "Bar lights",
  ring: "Ring lights",
  backlight: "Backlights and light panels",
  coaxial: "Coaxial",
  dome: "Dome",
  spot: "Spot",
  // akena: "AKENA surgical headlight",
  custom: "Custom lighting or hardware",
};

export const WAVELENGTHS = ["White", "UV", "Blue", "Green", "Red", "NIR", "SWIR", "Other / not sure"];

// C-Bar configurator (/products/c-bar). Options from the owner's configurator
// (github.com/levancorpllc/CBar_Web-0381), checked against datasheets JDS-CBE-V1.0, JDS-CBS-V1.0 and
// JDS-CBI-V1.0 (same options for the three models). The first option of each list is the default.
export const CBAR_OPTIONS: Record<string, [label: string, options: string[]]> = {
  model: ["Model", ["C-Bar E", "C-Bar S", "C-Bar I"]],
  source: ["Light source", ["White 4000K", "White 2700K", "White 6500K", "Red 625 nm", "Green 530 nm", "Blue 480 nm", "IR 850 nm", "UV 365 nm"]],
  size: ["Useful length", ["15 cm", "30 cm", "45 cm", "60 cm"]],
  lens: ["Lens", ["Without", "6°", "15°", "25°", "45°", "60° (UV)", "70°", "10×50°"]],
  diffuser: ["Diffuser", ["Clear", "Satin", "White opal"]],
  filter: ["Filter", ["None", "Polarized"]],
  ip: ["IP protection", ["IP50", "IP64"]],
  cord: ["Power cord M8-4P-F", ["Not included", "2 m", "5 m", "10 m"]],
};

// Hidden field that people never see. Named so that browser autofill ignores it.
export const HONEYPOT = "hp_check";
