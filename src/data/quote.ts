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
  akena: "AKENA surgical headlight",
  custom: "Custom lighting or hardware",
};

export const WAVELENGTHS = ["White", "UV", "Blue", "Green", "Red", "NIR", "SWIR", "Other / not sure"];

// Hidden field that people never see. Named so that browser autofill ignores it.
export const HONEYPOT = "hp_check";
