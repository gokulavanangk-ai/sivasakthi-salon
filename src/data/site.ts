export type NavItem = { label: string; href: string };

export type HoursEntry = {
  day: string;
  hours: string;
  closed?: boolean;
};

export type ServiceCategory = {
  id: string;
  number: string;
  title: string;
  description: string;
  price: string;
  image: string;
  alt: string;
  visible: boolean;
  items: string[];
};

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  visible: boolean;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export const ADMIN_EMAIL = "sivasakthisalon@gmail.com";

export const siteConfig = {
  brand: "Sivasakthi Hair and Beauty Salon",
  shortBrand: "SIVASAKTHI",
  city: "Pandian Nagar",
  taglineTamil: "ஒவ்வொரு வெட்டிலும் ஒரு கதை.",
  categoryLine: "Men’s Grooming Salon · Pandian Nagar",
  servicesLine: "Haircuts · Beard Styling · Grooming",
  description:
    "Men’s grooming salon in Pandian Nagar, Rosalpatti offering haircuts, beard grooming, hair care, and style consultations.",
  email: "sivasakthisalon@gmail.com",
  phoneDisplay: "+91 97904 46470",
  phoneHref: "tel:+919790446470",
  whatsappHref: "https://wa.me/919790446470",
  mapsHref: "https://maps.app.goo.gl/Kfm6XqkM4qtFKMae9",
  address: "1/70/3, KKSSN Nagar, Pandian Nagar, Rosalpatti, Tamil Nadu 626001",
  hoursSummary: "Mon–Thu, Sat–Sun: 7:00 AM–8:00 PM · Friday: Closed",
  hours: [
    { day: "Monday", hours: "7:00 AM–8:00 PM" },
    { day: "Tuesday", hours: "7:00 AM–8:00 PM" },
    { day: "Wednesday", hours: "7:00 AM–8:00 PM" },
    { day: "Thursday", hours: "7:00 AM–8:00 PM" },
    { day: "Friday", hours: "Closed", closed: true },
    { day: "Saturday", hours: "7:00 AM–8:00 PM" },
    { day: "Sunday", hours: "7:00 AM–8:00 PM" },
  ] satisfies HoursEntry[],
} as const;

export const navItems: NavItem[] = [
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Gallery", href: "#gallery" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

export const mediaAssets = {
  logo: {
    src: "/images/sivasakthi-logo.png",
    alt: "Sivasakthi men’s grooming salon logo in yellow Tamil lettering",
  },
  storefront: {
    src: "/images/sivasakthi-storefront.jpg",
    alt: "Exterior entrance of Sivasakthi Hair and Beauty Salon in Rosalpatti with illuminated glass doors, barber chairs, and mirrors visible inside",
  },
} as const;

export const heroContent = {
  eyebrow: siteConfig.categoryLine,
  taglineTamil: siteConfig.taglineTamil,
  subline:
    "With 22 years of experience in the grooming industry, our Pandian Nagar men’s salon helps you achieve a look that feels confident, comfortable, and personal.",
  primaryCtaLabel: "Call to Book",
  secondaryCtaLabel: "WhatsApp",
  backgroundImage: mediaAssets.storefront,
} as const;

export const tickerItems: string[] = [
  "Haircut & Styling",
  "Beard & Shaving",
  "Hair Colour & Care",
  "Grooming Packages",
  "Hot Towel Shave",
  "Style Consultation",
  "Head Massage",
];

export const aboutContent = {
  label: "About",
  headingLines: ["22 Years Of", "Dedicated Craft."],
  copy:
    "With 22 years of experience in the grooming industry, we have built the trust of our clients through dedicated service and attention to detail. Located in Pandian Nagar, our men’s salon helps every client achieve a look that feels confident, comfortable, and personal. Our experienced stylists listen to your preferences and create styles that bring out your best look.",
  statValue: 22,
  statSuffix: "",
  statLabel: "Years of experience in men’s grooming",
  image: mediaAssets.storefront,
} as const;

export const defaultServices: ServiceCategory[] = [
  {
    id: "haircut-styling",
    number: "01",
    title: "Haircut & Styling",
    description:
      "Tailored men’s haircuts, scissor work, fades, and clean finishing built around your personal style.",
    price: "",
    image: mediaAssets.storefront.src,
    alt: "Sivasakthi Hair and Beauty Salon storefront and barber chairs",
    visible: true,
    items: [
      "Haircut",
      "Custom Haircut",
      "Scissor Cut",
      "Buzz Cut",
      "Military Haircut",
      "Children’s Haircut",
      "Curly Hair Haircut",
      "Hair Wash",
      "Hair Styling / Setting",
      "Head Shave",
    ],
  },
  {
    id: "beard-shaving",
    number: "02",
    title: "Beard & Shaving",
    description:
      "Detailed beard trimming, shaping, moustache care, and traditional hot towel shaving services.",
    price: "",
    image: mediaAssets.storefront.src,
    alt: mediaAssets.storefront.alt,
    visible: true,
    items: [
      "Beard Trim",
      "Beard Shaping / Beard Design",
      "Moustache Trim",
      "Shave",
      "Hot Towel Shave",
      "Eyebrow Trimming",
      "Ear & Nose Hair Trimming",
    ],
  },
  {
    id: "hair-colour-care",
    number: "03",
    title: "Hair Colour & Care",
    description:
      "Hair and beard colouring paired with conditioning washes and relaxing head massage care.",
    price: "",
    image: mediaAssets.storefront.src,
    alt: mediaAssets.storefront.alt,
    visible: true,
    items: [
      "Hair Colouring",
      "Beard Colouring",
      "Hair Wash + Conditioning",
      "Head Massage",
    ],
  },
  {
    id: "grooming-packages",
    number: "04",
    title: "Grooming Packages",
    description:
      "Combined haircut, beard, massage, and face cleanup packages for complete men’s grooming.",
    price: "",
    image: mediaAssets.storefront.src,
    alt: "Entrance to Sivasakthi Hair and Beauty Salon in Pandian Nagar",
    visible: true,
    items: [
      "Haircut + Beard Trim",
      "Haircut + Shave",
      "Haircut + Beard Trim + Face Cleanup",
      "Groom Package: Haircut + Beard Shaping + Head Massage + Face Cleanup",
      "Kids Grooming Package",
    ],
  },
];

export const defaultGallery: GalleryPhoto[] = [
  {
    id: "salon-exterior",
    src: "/images/sivasakthi-storefront.jpg",
    alt: "Exterior entrance of Sivasakthi Hair and Beauty Salon showing the illuminated signage, glass doors, reception counter, and styling chairs inside",
    caption: "Storefront & Interior — KKSSN Nagar, Pandian Nagar",
    visible: true,
  },
  {
    id: "salon-brand-mark",
    src: "/images/sivasakthi-logo.png",
    alt: "Sivasakthi men’s grooming salon Tamil wordmark logo with razor emblem",
    caption: "Official Sivasakthi Brand Emblem",
    visible: true,
  },
];

export const defaultFaqs: FaqItem[] = [
  {
    id: "location",
    question: "Where is Sivasakthi Hair and Beauty Salon located?",
    answer:
      "We are located at 1/70/3, KKSSN Nagar, Pandian Nagar, Rosalpatti, Tamil Nadu 626001. You can use the Directions link in our Contact section to open the exact location on Google Maps.",
  },
  {
    id: "hours",
    question: "What are your opening hours?",
    answer:
      "We are open Monday to Thursday, Saturday, and Sunday from 7:00 AM to 8:00 PM. We are closed on Friday.",
  },
  {
    id: "contact",
    question: "How can I contact the salon?",
    answer:
      "You can call or message us on WhatsApp at +91 97904 46470, or email us at sivasakthisalon@gmail.com.",
  },
  {
    id: "services",
    question: "Do you offer haircut and beard grooming services?",
    answer:
      "Yes. We are a men’s grooming salon offering Haircut & Styling, Beard & Shaving, Hair Colour & Care, Grooming Packages, and style consultations.",
  },
];

export const bigCtaContent = {
  eyebrow: siteConfig.categoryLine,
  headlineLines: ["Visit The", "Salon."],
  subline: `${siteConfig.servicesLine}. Call or message us directly to plan your visit.`,
} as const;
