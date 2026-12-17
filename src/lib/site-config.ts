export type NavLink = {
  label: string;
  href: string;
  description?: string;
};

export type Brand = {
  name: string;
  slug: string;
  description: string;
  logo?: string;
  /** Accent used only for brand-world atmosphere, not logo recoloring */
  atmosphere?: string;
  image?: string;
};

export type Collection = {
  slug: string;
  title: string;
  description?: string;
  image?: string;
  categorySlug?: string;
  categorySlugs?: string[];
  excludeAccessories?: boolean;
  accessoriesOnly?: boolean;
};

export const SERVICE_BENEFITS = [
  "Ready to Ride Out of the Box",
  "Safe and Secure Payments",
  "Easy EMI Payment Options",
  "Guaranteed Offers",
  "23 Point Quality Check",
  "Bicycle Service at Home",
  "After Sales Support",
  "Chat with Our Expert",
];

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "best-selling", label: "Best selling" },
  { value: "name-asc", label: "Alphabetically, A-Z" },
  { value: "name-desc", label: "Alphabetically, Z-A" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "newest", label: "Date, new to old" },
  { value: "oldest", label: "Date, old to new" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export const CATEGORY_NAV: NavLink[] = [
  { label: "All Bicycles", href: "/collections/all-bicycles" },
  { label: "MTB", href: "/collections/mtb", description: "Geared mountain bikes" },
  {
    label: "MTB - Non Geared",
    href: "/collections/mtb-non-geared",
    description: "Single speed mountain bikes",
  },
  { label: "Road", href: "/collections/road", description: "Speed & performance" },
  {
    label: "Hybrid",
    href: "/collections/hybrid",
    description: "Geared hybrid bicycles",
  },
  {
    label: "Hybrid - Non Geared",
    href: "/collections/hybrid-non-geared",
    description: "Comfort city hybrids",
  },
  { label: "Teens", href: "/collections/teens", description: "Youth & teen cycles" },
  {
    label: "Speciality",
    href: "/collections/speciality",
    description: "Folding, BMX & unique rides",
  },
  { label: "E-Bikes", href: "/collections/e-bikes", description: "Electric bicycles" },
  {
    label: "All Accessories",
    href: "/collections/all-accessories",
    description: "Helmets, locks & gear",
  },
];

export const BRANDS: Brand[] = [
  {
    name: "Hero",
    slug: "hero",
    description: "India's trusted cycling brand for everyday and adventure rides.",
    atmosphere: "#e11d48",
    image:
      "https://images.unsplash.com/photo-1575585269294-7d28dd912db8?w=1200&q=80",
  },
  {
    name: "Avon",
    slug: "avon",
    description: "Reliable city and kids bicycles for every Indian family.",
    atmosphere: "#2563eb",
    image:
      "https://images.unsplash.com/photo-1528629297340-d1d466945dc5?w=1200&q=80",
  },
  {
    name: "Hercules",
    slug: "hercules",
    description: "Performance-focused bikes for fitness and road riding.",
    atmosphere: "#f59e0b",
    image:
      "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1200&q=80",
  },
  {
    name: "Firefox",
    slug: "firefox",
    description: "Premium MTB, hybrid and road bikes for Indian terrain.",
    atmosphere: "#ef4444",
    image:
      "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1200&q=80",
  },
  {
    name: "Trek",
    slug: "trek",
    description: "Global performance cycling for road, trail and beyond.",
    atmosphere: "#000000",
    image:
      "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=1200&q=80",
  },
  {
    name: "Giant",
    slug: "giant",
    description: "World-leading bicycle engineering and innovation.",
    atmosphere: "#0ea5e9",
    image:
      "https://images.unsplash.com/photo-1571333250630-f0230c320b6d?w=1200&q=80",
  },
  {
    name: "Hero Lectro",
    slug: "hero-lectro",
    description: "Electric bicycles for effortless city commuting.",
    atmosphere: "#22c55e",
    image:
      "https://images.unsplash.com/photo-1620802051782-725fa33db067?w=1200&q=80",
  },
  {
    name: "Ninety One",
    slug: "ninety-one",
    description: "Modern Indian brand for stylish MTB and hybrid rides.",
    atmosphere: "#a855f7",
    image:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1200&q=80",
  },
];

export const SITE_TAGLINE = "YOUR RIDE. YOUR CHOICE.";
export const SITE_SUPPORT =
  "Discover bicycles from the brands you trust, all in one place.";

export const COLLECTIONS: Record<string, Collection> = {
  "all-bicycles": {
    slug: "all-bicycles",
    title: "All Bicycles",
    description: "Browse our complete range of bicycles for every rider.",
    categorySlugs: ["mountain-bikes", "road-bikes", "kids-bikes", "electric-bikes"],
    excludeAccessories: true,
    image: "https://images.unsplash.com/photo-1575585269294-7d28dd912db8?w=1200&q=80",
  },
  all: {
    slug: "all",
    title: "All Products",
    description: "Cycles, e-bikes and accessories in one place.",
    image: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1200&q=80",
  },
  mtb: {
    slug: "mtb",
    title: "MTB",
    description: "Geared mountain bikes for trails and off-road riding.",
    categorySlug: "mountain-bikes",
    image: "https://images.unsplash.com/photo-1575585269294-7d28dd912db8?w=1200&q=80",
  },
  "mtb-non-geared": {
    slug: "mtb-non-geared",
    title: "MTB - Non Geared",
    description: "Simple single-speed mountain bikes.",
    categorySlug: "mountain-bikes",
    image: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1200&q=80",
  },
  road: {
    slug: "road",
    title: "Road",
    description: "Road bikes built for speed on paved surfaces.",
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=1200&q=80",
  },
  hybrid: {
    slug: "hybrid",
    title: "Hybrid",
    description: "Versatile geared hybrids for city and fitness rides.",
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1571333250630-f0230c320b6d?w=1200&q=80",
  },
  "hybrid-non-geared": {
    slug: "hybrid-non-geared",
    title: "Hybrid - Non Geared",
    description: "Comfortable single-speed city cruisers.",
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1571333250630-f0230c320b6d?w=1200&q=80",
  },
  teens: {
    slug: "teens",
    title: "Teens",
    description: "Stylish cycles for teenagers and youth riders.",
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1528629297340-d1d466945dc5?w=1200&q=80",
  },
  speciality: {
    slug: "speciality",
    title: "Speciality",
    description: "Folding bikes, BMX and unique riding styles.",
    categorySlugs: ["mountain-bikes", "electric-bikes"],
    image: "https://images.unsplash.com/photo-1620802051782-725fa33db067?w=1200&q=80",
  },
  "e-bikes": {
    slug: "e-bikes",
    title: "E-Bikes",
    description: "Electric bicycles with pedal assist and throttle.",
    categorySlug: "electric-bikes",
    image: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=1200&q=80",
  },
  "all-accessories": {
    slug: "all-accessories",
    title: "All Accessories",
    description: "Helmets, locks, lights and cycling essentials.",
    categorySlug: "accessories",
    accessoriesOnly: true,
    image: "https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=1200&q=80",
  },
};

export const HOMEPAGE_CATEGORIES = [
  COLLECTIONS.mtb,
  COLLECTIONS.hybrid,
  COLLECTIONS.road,
  COLLECTIONS["e-bikes"],
  COLLECTIONS.teens,
  COLLECTIONS.speciality,
];

export const ACCESSORY_GROUPS = [
  {
    title: "Accessories For The Bicycle",
    items: [
      { label: "Helmets & Safety", href: "/collections/all-accessories" },
      { label: "Bicycle Lock", href: "/collections/all-accessories" },
      { label: "Bells and Horns", href: "/collections/all-accessories" },
      { label: "Bottles and Bottle Cages", href: "/collections/all-accessories" },
      { label: "Tires And Tubes", href: "/collections/all-accessories" },
      { label: "All Accessories", href: "/collections/all-accessories" },
    ],
  },
  {
    title: "Accessories For The Rider",
    items: [
      { label: "Bicycle Helmet", href: "/collections/all-accessories" },
      { label: "Cycling Gloves", href: "/collections/all-accessories" },
      { label: "Eyewears", href: "/collections/all-accessories" },
      { label: "T-shirts", href: "/collections/all-accessories" },
      { label: "Face Mask", href: "/collections/all-accessories" },
    ],
  },
];

export const FOOTER_LINKS = {
  shop: [
    { label: "All Bicycles", href: "/collections/all-bicycles" },
    { label: "MTB", href: "/collections/mtb" },
    { label: "Hybrid", href: "/collections/hybrid" },
    { label: "Road", href: "/collections/road" },
    { label: "E-Bikes", href: "/collections/e-bikes" },
    { label: "Accessories", href: "/accessories" },
  ],
  brands: BRANDS.slice(0, 5).map((b) => ({
    label: b.name,
    href: `/brands/${b.slug}`,
  })),
  support: [
    { label: "Find Your Ride", href: "/find-your-ride" },
    { label: "Test Ride", href: "/test-ride" },
    { label: "Contact Us", href: "/contact" },
    { label: "Shop by Age", href: "/shop-by-age" },
    { label: "Track Your Order", href: "/track-order" },
    { label: "My Account", href: "/account" },
  ],
};

export function getCollection(slug: string): Collection | undefined {
  return COLLECTIONS[slug];
}

export function getBrand(slug: string): Brand | undefined {
  return BRANDS.find((b) => b.slug === slug);
}
