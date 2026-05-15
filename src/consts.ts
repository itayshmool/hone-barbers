// Site-wide constants for HONE Barbers
export const SITE = {
  name: "HONE Barbers",
  tagline: "Sharpened to perfection.",
  description:
    "Modern neighbourhood barber on Bermondsey Street, London SE1. Classic cuts, skin fades, hot towel shaves.",
  address: {
    street: "78 Bermondsey Street",
    city: "London",
    postcode: "SE1 3UD",
  },
  phone: "+44 20 7403 0078",
  phoneDisplay: "020 7403 0078",
  email: "hello@honebarbers.co.uk",
  hours: [
    { day: "Monday", hours: "Closed" },
    { day: "Tuesday", hours: "9:00–19:00" },
    { day: "Wednesday", hours: "9:00–19:00" },
    { day: "Thursday", hours: "9:00–19:00" },
    { day: "Friday", hours: "9:00–19:00" },
    { day: "Saturday", hours: "9:00–19:00" },
    { day: "Sunday", hours: "Closed" },
  ],
} as const;

export interface ServiceCopy {
  slug: string;
  name: string;
  price: string;
  duration: string;
  description: string;
  blurb: string; // shorter card text for home page
}

export const SERVICES: ServiceCopy[] = [
  {
    slug: "classic-cut",
    name: "Classic Cut",
    price: "£25",
    duration: "30 min",
    description:
      "Consultation, wash, precision cut, and style. The foundation of everything we do.",
    blurb: "Consultation, wash, precision cut, and style.",
  },
  {
    slug: "skin-fade",
    name: "Skin Fade",
    price: "£30",
    duration: "45 min",
    description:
      "Zero to hero. Blended by hand, tapered to perfection. Includes wash and style.",
    blurb: "Blended by hand, tapered to perfection.",
  },
  {
    slug: "hot-towel-shave",
    name: "Hot Towel Shave",
    price: "£20",
    duration: "30 min",
    description:
      "Traditional straight-razor shave with hot towels, pre-shave oil, and balm finish.",
    blurb: "Straight-razor shave, hot towels, balm finish.",
  },
  {
    slug: "the-full-works",
    name: "The Full Works",
    price: "£45",
    duration: "60 min",
    description:
      "Cut, fade, hot towel shave, and beard shape. The complete HONE experience.",
    blurb: "Cut, fade, shave, and beard shape.",
  },
];
