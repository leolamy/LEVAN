// Home page FAQ. Each answer is a list of paragraphs. The same text feeds the visible
// FAQ and the FAQPage structured data, so search engines read exactly what visitors see.
// Only facts already stated elsewhere on the site; no invented specs, clients or certifications.

export interface Faq {
  q: string;
  a: string[];
}

export const faqs: Faq[] = [
  {
    q: "What is machine vision lighting, and why does it matter so much for inspection?",
    a: [
      "Machine vision lighting is the industrial LED lighting placed around a camera in an automated inspection system. Its job is not to make a scene look bright, but to create contrast: to make the feature the camera must measure, read or reject stand out clearly from everything around it. A smart camera, vision sensor, barcode reader or OCR system can only analyze what the light shows it.",
      "In most machine vision and factory automation projects, the lighting decides whether the inspection is stable. The wrong light creates glare, hot spots, shadows and low contrast, and the vision software then fails, gives false rejects or needs constant retuning. The right vision light, with the right geometry and wavelength, turns a difficult inspection into an easy one: a barcode on a curved, shiny can reads on the first try, a scratch on machined metal becomes obvious, a hole or edge is measured to the pixel.",
      "LEVAN designs industrial lighting for machine vision in Texas: LED bar lights, ring lights, dome lights, coaxial lights, spot lights and backlights, from UV to infrared, built to your size and wavelength, for quality control, inspection, robotics guidance and code reading on production lines across North America.",
    ],
  },
  {
    q: "Which type of machine vision light should I choose: bar, ring, dome, coaxial, spot or backlight?",
    a: [
      "Start from what the camera must see, then choose the light geometry that makes that feature obvious. As a general guide used in industrial vision lighting:",
      "Backlights and skylights place the part between the light and the camera. They create a sharp silhouette, ideal for measuring dimensions, checking holes and outlines, gauging, presence and absence checks, and inspecting clear or translucent parts such as bottles, films and glass.",
      "Ring lights mount around the lens and give even, shadow-free bright field illumination on the target. They suit printed text, labels and codes on matte surfaces, and general purpose inspection.",
      "Bar lights are compact, powerful and directional. They are the most flexible industrial lights: used straight on, at an angle, in pairs or in groups to light long parts, conveyors and large fields of view, or at a low angle for dark field inspection of engraving, dot peen marks, embossing and scratches. LEVAN makes the C-Bar and N-Bar LED bar lights.",
      "Dome lights surround the part with diffuse light coming from every angle. They remove glare and reflections on curved, shiny and uneven parts: cans, foil, blister packs, chrome, polished metal, bearings and reflective barcodes.",
      "Coaxial lights send light along the camera axis through a beam splitter. They are made for flat, reflective surfaces seen head-on, such as laser marking on flat metal, wafers, PCBs, mirrors and polished parts.",
      "Spot lights focus a hard, intense beam on a small feature at a long working distance.",
      "Most real applications combine several factors (surface finish, part shape, working distance, line speed, camera and lens), so LEVAN engineers recommend a geometry and wavelength for your application and confirm the choice by testing on your own parts before anything is built.",
    ],
  },
  {
    q: "Which wavelength is best for machine vision: UV, blue, green, red, infrared or white light?",
    a: [
      "Wavelength is one of the strongest tools in vision lighting, because colored light changes contrast. A light of the same color as a feature makes it look bright; a light of the opposite color makes it look dark. LEVAN machine vision lights are available in UV, visible and IR:",
      "UV (365 nm, with 385 nm and 405 nm on request, on C-Bar, N-Bar and the UV ring light) makes fluorescent inks, adhesives, glue beads, coatings, threads and security marks glow, so they can be detected even when invisible under white light. UV lighting is usually paired with a filter on the camera.",
      "Blue (480 nm) gives high contrast on many metals and fine surface details, and short wavelengths scatter more on surface features. Green (around 530 nm) matches the peak sensitivity of many monochrome camera sensors. Red (625 nm) is a classic, cost effective choice for monochrome inspection and for reading dark print on light backgrounds.",
      "Infrared (850 nm, with 1300 nm and 1450 nm on request) sees through many colored inks, plastics and printing, reduces the effect of color variations, and is almost invisible, with only a faint red glow. It is still intense, so nobody should look into the light.",
      "White light, from 2700 K to 6500 K, is used with color cameras for color inspection, sorting and verification.",
      "Mixed wavelengths are also possible in custom LEVAN lights, and the wavelength can be matched to your camera sensor and filters.",
    ],
  },
  {
    q: "What is the difference between bright field and dark field illumination?",
    a: [
      "In bright field lighting, light reflects from the part straight back into the camera lens. Flat, smooth areas appear bright and features that scatter light appear dark. Ring lights, coaxial lights and bar lights mounted near the camera axis are typical bright field lights, used for print, labels, codes and general inspection.",
      "In dark field lighting, light hits the part at a low, grazing angle. Flat surfaces reflect the light away from the camera and look dark, while any edge, scratch, engraving, dot peen mark, embossing or particle scatters light into the lens and appears bright. Low-angle ring lights and bar lights are used for dark field inspection of surface defects, scratches on metal and glass, and engraved or stamped codes.",
      "Choosing between bright field and dark field is often the single most important decision in an inspection setup, and LEVAN helps you test both on your parts.",
    ],
  },
  {
    q: "How do I remove glare and reflections on shiny, curved or metallic parts?",
    a: [
      "Glare is the most common cause of failed reads and unstable inspection on reflective parts. Several machine vision lighting techniques remove it:",
      "Use a dome light, which lights the part evenly from every angle so no single hot spot reflects into the camera. This is the standard answer for barcodes, 2D codes and labels on curved, shiny parts such as cans, bottles, foil and chrome.",
      "Use a coaxial light for flat, mirror-like surfaces seen head-on.",
      "Add diffusion. LEVAN lights offer clear, satin and opal white diffusers that soften the light and hide individual LED points.",
      "Add polarization. A polarizer on the light, combined with a polarizer on the lens, cuts specular reflections from shiny and wet surfaces.",
      "Change the angle. Moving a bar light or using a low-angle light sends reflections away from the lens.",
      "LEVAN's interactive comparison on this page shows the same barcode on a curved can under a direct ring light, where glare hides the code, and under a LEVAN dome light, where it reads cleanly.",
    ],
  },
  {
    q: "What do strobe, overdrive and boost mean for LED machine vision lighting?",
    a: [
      "Many inspections run on fast production lines where parts move past the camera. To freeze motion without blur, the camera uses a very short exposure, and the light must be much brighter for that short moment. In strobe mode, the light flashes in sync with the camera trigger instead of staying on continuously.",
      "Overdrive (also called boost or super boost) pushes more current through the LEDs during each short pulse, so the light delivers far more intensity than in continuous mode. LEVAN C-Bar S models offer Super Boost strobe, and C-Bar I models deliver up to 350% strobe boost, adjustable in software.",
      "The risk of overdrive is heat: pushing LEDs too hard, too long or too often shortens their life and makes the light output drift. LEVAN I products (I stands for intelligent, such as the C-Bar I) keep thermal regulation active even in overdrive: the light watches its own temperature and stays within safe limits whatever the settings. The Light Programmer app shows live how far you can push intensity and stay regulated, so you get maximum brightness for high speed inspection without damaging the light.",
    ],
  },
  {
    q: "Can I adjust and program the light intensity myself?",
    a: [
      "Yes. LEVAN Light Programmer is the configuration app for the whole LEVAN catalog. It works with every LEVAN light through the external extension programming cable, and connects from your laptop over USB-C. Plug the light in and the app finds it and reads its parameters.",
      "You can then set power, overdrive and trigger: continuous or strobe operation, NPN or PNP trigger input, and closed loop control. On I products, the app shows the thermally regulated limits live, and on segmented lights you can tune each segment independently to compensate edge effects and get a perfectly uniform field of view.",
      "LEVAN also offers models for continuous control (C-Bar E), Super Boost strobe (C-Bar S) and dimming, independent zones and built-in control on custom lights.",
    ],
  },
  {
    q: "Can LEVAN design a custom industrial light for my machine?",
    a: [
      "Yes. When no catalog light fits, LEVAN designs one. Custom engineering at LEVAN covers lighting: the shape, the color and the function of your light.",
      "Shape: any length or diameter, custom mounting and compact housings sized to fit your machine, robot cell or inspection station. Color: UV, visible, IR or white, mixed wavelengths, and a wavelength matched to your camera and to the defect you need to see. Function: strobe and overdrive, independent zones, segmented lighting and dimming built in.",
      "Custom lights are designed by a team of hands-on engineers in Texas with more than 20 years of combined experience in lighting integration and reliability experience at Apple. The geometry and wavelength are chosen with your camera before anything is built, and the result is validated on your real parts. Use the contact page to start a custom machine vision lighting project.",
    ],
  },
  {
    q: "How do I find the right part number and get a price for a LEVAN light?",
    a: [
      "Use the LEVAN reference builder. It covers 31 machine vision lighting models with every option: family, color and wavelength, lens angle (from 6° to 70° depending on the model), diffuser, polarizer or collimating film, electronics, connector and size. As you choose, it builds the exact ordering code for your light.",
      "One click then sends your configuration with a quote request. You can also request a quote directly and simply describe the application, the size and the wavelength: LEVAN comes back with a recommendation and a price. Datasheets for the C-Bar E, C-Bar S and C-Bar I are available, and other datasheets are available on request.",
    ],
  },
  {
    q: "What is the lead time, is there a minimum order, and can I test a light before buying?",
    a: [
      "Standard LEVAN machine vision lights ship in about 2 weeks. Custom lights, built to your shape, wavelength or function, ship in about 3 weeks. Lights ship from Texas, in the Houston region, so US customers avoid long overseas transit times and customs delays.",
      "There is no minimum order quantity: you can order a single light for a prototype, a test bench or one machine, or larger quantities for a production rollout or an OEM program.",
      "Samples and demo units are available for testing on your own parts for a limited time. Testing the light in your real setup, with your camera, lens, working distance and line speed, is the surest way to confirm the right geometry and wavelength before you order.",
    ],
  },
  {
    q: "What warranty comes with LEVAN lights?",
    a: [
      "Standard LEVAN LED lights carry a 3-year (36-month) warranty. UV lights (405 nm and below) carry a 1-year warranty. Polarizers are not covered by warranty.",
      "LEVAN I products (I stands for intelligent, such as the C-Bar I), which have an embedded current control driver and thermal regulation, carry a lifetime warranty within the LED lifespan of 50,000 hours, except UV LEDs.",
      "For products without an embedded current control driver, the warranty covers manufacturing defects only. It does not cover operation outside the datasheet specifications, or cases excluded by LEVAN's general terms of sale.",
    ],
  },
  {
    q: "How robust are LEVAN lights, and how long do the LEDs last?",
    a: [
      "LEVAN lights are built for industrial environments and production lines. They pair the latest LED technology with high-quality anodized aluminum housings and passive cooling, which keeps them compact with no fan to fail.",
      "The LEDs are rated for a 50,000 hour lifetime. Protection is IP50 as standard on the C-Bar, with an IP64 option for dusty or splash-exposed environments. The lights run on industry-standard 24 V DC power and connect with an M8 connector, so they integrate easily with PLCs, cameras, vision controllers and existing automation wiring. LEVAN lights are CE marked and RoHS compliant.",
    ],
  },
  {
    q: "Which applications and industries is LEVAN machine vision lighting made for?",
    a: [
      "LEVAN industrial lights are designed for any place where a camera must inspect, measure, read or guide on a production line. Typical machine vision applications are barcode and 2D code reading, OCR and print inspection, label verification, dimension measurement and gauging, presence and absence checks, surface defect and scratch detection, fluorescent adhesive and glue bead inspection, laser marking verification, and robot guidance.",
      "These inspections are found in packaging, food and beverage, pharmaceutical and medical device production, automotive and parts manufacturing, electronics and PCB assembly, metal processing, logistics and warehouse automation, and in the machines built by system integrators and OEMs.",
    ],
  },
  {
    q: "Where is LEVAN based, and who does LEVAN serve?",
    a: [
      "LEVAN is an American machine vision lighting company based in The Woodlands, Texas, in the Greater Houston area. Design, engineering, support, quotes and shipping for North America happen in Texas, with engineers who work side by side with your team.",
      "LEVAN is backed by French manufacturing know-how in vision lighting since 2005, through its trusted partner JRLEDS SAS. LEVAN counts more than 1,200 clients in more than 51 countries. LEVAN serves engineers, buyers, system integrators and machine builders across the United States and North America who need reliable industrial LED lighting for vision systems.",
    ],
  },
];
