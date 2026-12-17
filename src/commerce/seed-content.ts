/**
 * Default website content: the home page layout, popup, announcement bar
 * and SEO. Pages (legal, about, FAQ) and blog posts come from seed-pages.ts.
 * Everything here can be changed by the super admin in the Website menu.
 */
import { photo } from "@/lib/images";
import { blankBanner, blankItem, blankSection, blankSlide, emptySeo } from "./content";
import { createSeedBlogPosts, createSeedPages } from "./seed-pages";
import type { SiteContent } from "./types";

type At = (daysAgo: number, hour?: number, minute?: number) => string;

export function createSeedContent(at: At): SiteContent {
  const homeSections = [
    blankSection("hero", {
      id: "sec-hero",
      title: "Hero slider",
      autoplaySeconds: 6,
      slides: [
        blankSlide({
          id: "slide-1",
          image: photo("roadLandscape", 1920),
          eyebrow: "Surat's cycle store since 2009",
          title: "Find the bike that fits your ride",
          text: "Mountain, road, hybrid, kids and electric bikes from the brands you trust. Free delivery across Surat.",
          primaryLabel: "Shop bikes",
          primaryHref: "/products",
          secondaryLabel: "Find your ride",
          secondaryHref: "/find-your-ride",
        }),
        blankSlide({
          id: "slide-2",
          image: photo("eBikeRiding", 1920),
          eyebrow: "Electric bikes",
          title: "Beat Surat traffic on an e-bike",
          text: "Up to 60 km on one charge. Test ride at our Adajan or Vesu store.",
          primaryLabel: "Shop e-bikes",
          primaryHref: "/categories/electric-bikes",
          secondaryLabel: "Book a test ride",
          secondaryHref: "/test-ride",
        }),
        blankSlide({
          id: "slide-3",
          image: photo("twoCyclists", 1920),
          eyebrow: "Kids & teens",
          title: "Their first ride starts here",
          text: "Balance bikes, training wheels and teen bikes, sized by age with free fitting in store.",
          primaryLabel: "Shop kids bikes",
          primaryHref: "/categories/kids-bikes",
          secondaryLabel: "Shop by age",
          secondaryHref: "/shop-by-age",
        }),
      ],
    }),
    blankSection("trust", {
      id: "sec-trust",
      title: "Trust bar",
      items: [
        blankItem({ id: "t1", icon: "Truck", title: "Free delivery in Surat", text: "Same or next day in the city" }),
        blankItem({ id: "t2", icon: "Banknote", title: "Cash on delivery", text: "Pay when it arrives" }),
        blankItem({ id: "t3", icon: "CreditCard", title: "Easy EMI", text: "UPI, cards and no-cost EMI" }),
        blankItem({ id: "t4", icon: "Wrench", title: "Free first service", text: "At our Surat workshop" }),
      ],
    }),
    blankSection("categories", {
      id: "sec-categories",
      eyebrow: "Browse",
      title: "Shop by category",
    }),
    blankSection("products", {
      id: "sec-new",
      eyebrow: "Just landed",
      title: "New arrivals",
      subtitle: "The latest bikes and accessories, newest first.",
      source: "newest",
      limit: 8,
      layout: "grid",
    }),
    blankSection("offers", {
      id: "sec-offers",
      eyebrow: "Offers for you",
      title: "Use these codes at checkout",
    }),
    blankSection("promo", {
      id: "sec-promo",
      title: "",
      banners: [
        blankBanner({
          id: "b1",
          image: photo("eBikeRiding", 1200),
          eyebrow: "Electric bikes",
          title: "Ride further, sweat less",
          text: "Pedal-assist e-bikes with up to 60 km range.",
          buttonLabel: "Shop e-bikes",
          href: "/categories/electric-bikes",
        }),
        blankBanner({
          id: "b2",
          image: "/products/kids-bike-16-red.svg",
          eyebrow: "Kids & toddlers",
          title: "Safe, fun first bikes",
          text: "Sized by age, with training wheels and helmets.",
          buttonLabel: "Shop kids bikes",
          href: "/categories/kids-bikes",
        }),
      ],
    }),
    blankSection("products", {
      id: "sec-best",
      eyebrow: "Riders' favourites",
      title: "Best sellers",
      source: "bestsellers",
      limit: 8,
      layout: "rail",
    }),
    blankSection("brands", {
      id: "sec-brands",
      eyebrow: "Multi-brand store",
      title: "Shop by brand",
    }),
    blankSection("stats", {
      id: "sec-stats",
      title: "HM Cycle in numbers",
      background: "surface",
      items: [
        blankItem({ id: "s1", icon: "Users", value: "25,000+", title: "Happy riders", text: "Across Surat and South Gujarat" }),
        blankItem({ id: "s2", icon: "Calendar", value: "15+", title: "Years in Surat", text: "Serving families since 2009" }),
        blankItem({ id: "s3", icon: "Store", value: "2", title: "Showrooms", text: "Adajan and Vesu" }),
        blankItem({ id: "s4", icon: "Wrench", value: "8,000+", title: "Bikes serviced a year", text: "At our in-house workshop" }),
      ],
    }),
    blankSection("products", {
      id: "sec-featured",
      eyebrow: "Hand-picked",
      title: "Featured bikes",
      source: "featured",
      limit: 8,
      layout: "rail",
    }),
    blankSection("age", {
      id: "sec-age",
      eyebrow: "Right size, right fit",
      title: "Shop by age",
      subtitle: "Pick the rider's age and we'll show bikes that fit.",
    }),
    blankSection("products", {
      id: "sec-budget",
      eyebrow: "Great value",
      title: "Budget picks under ₹10,000",
      source: "budget",
      limit: 8,
      layout: "rail",
    }),
    blankSection("why", {
      id: "sec-why",
      eyebrow: "Why HM Cycle",
      title: "More than a cycle shop",
      items: [
        blankItem({ id: "w1", icon: "BadgeCheck", title: "Genuine brands", text: "Hero, Hercules, Firefox, Trek and more with full brand warranty." }),
        blankItem({ id: "w2", icon: "Ruler", title: "Free size fitting", text: "We set saddle and handlebar height for the rider before delivery." }),
        blankItem({ id: "w3", icon: "Wrench", title: "Expert workshop", text: "Free first service and affordable repairs at our Surat workshop." }),
        blankItem({ id: "w4", icon: "Truck", title: "Delivered ready to ride", text: "Fully assembled and checked, free across Surat city." }),
        blankItem({ id: "w5", icon: "RotateCcw", title: "Easy 7-day returns", text: "Not the right fit? Return unused products within 7 days." }),
        blankItem({ id: "w6", icon: "MessageCircle", title: "WhatsApp support", text: "Ask about sizes, stock and orders on WhatsApp." }),
      ],
    }),
    blankSection("reviews", {
      id: "sec-reviews",
      eyebrow: "Customer stories",
      title: "Loved by riders in Surat",
      items: [
        blankItem({ id: "r1", icon: "", value: "5", title: "Rahul Sharma, Adajan", text: "Bought the HM Thunder MTB for my son. Build quality is premium, delivery was on time and the bike came fully set up." }),
        blankItem({ id: "r2", icon: "", value: "5", title: "Sneha Patel, Vesu", text: "The staff helped my daughter pick the right size. Free first service is a big plus." }),
        blankItem({ id: "r3", icon: "", value: "4", title: "Vikram Desai, Piplod", text: "My e-bike makes the daily ride to Ring Road easy. Good range and quick delivery." }),
        blankItem({ id: "r4", icon: "", value: "5", title: "Fatima Shaikh, Athwa", text: "Ordered on the website, paid by UPI and got it the next day. Very smooth." }),
      ],
    }),
    blankSection("stores", {
      id: "sec-stores",
      eyebrow: "Visit us",
      title: "Our stores in Surat",
      subtitle: "Test ride any bike, get it fitted and pick it up the same day.",
    }),
    blankSection("blog", {
      id: "sec-blog",
      eyebrow: "Journal",
      title: "Tips, guides and reviews",
      limit: 3,
    }),
    blankSection("video", {
      id: "sec-video",
      enabled: false,
      eyebrow: "Watch",
      title: "Inside our Adajan showroom",
      subtitle: "Add a YouTube link in the Home Page Builder to show your video here.",
      videoUrl: "",
    }),
    blankSection("newsletter", {
      id: "sec-newsletter",
      eyebrow: "Stay in the loop",
      title: "Get offers on WhatsApp",
      subtitle: "New arrivals, festive sales and service reminders. No spam.",
      buttonLabel: "Subscribe",
      background: "surface",
    }),
    blankSection("cta", {
      id: "sec-cta",
      eyebrow: "Not sure which bike?",
      title: "Book a free test ride in Surat",
      body: "Try any bike at our Adajan or Vesu store. Our team will help you pick the right size.",
      buttonLabel: "Book a test ride",
      buttonHref: "/test-ride",
      background: "accent",
    }),
  ];

  const route = (title: string, description: string, keywords: string, faqs: { q: string; a: string }[] = []) =>
    emptySeo({ title, description, keywords, faqs });

  return {
    announcement: {
      enabled: true,
      text: "Free delivery across Surat · Cash on delivery · Free first service",
      link: "/products",
    },
    homeSections,
    popup: {
      enabled: true,
      image: photo("riderYellowBike", 900),
      eyebrow: "Welcome offer",
      title: "Get 10% off your first ride",
      text: "Use this code at checkout on orders above ₹3,000. Valid on bicycles, e-bikes and accessories.",
      couponCode: "WELCOME10",
      buttonLabel: "Shop now",
      buttonHref: "/products",
      delaySeconds: 4,
      frequency: "session",
      showOn: "home",
    },
    pages: createSeedPages(at),
    blogPosts: createSeedBlogPosts(at),
    seo: {
      siteName: "HM Cycle",
      titleTemplate: "%s | HM Cycle Surat",
      defaultTitle: "HM Cycle Surat | Bicycles, E-Bikes & Kids Cycles in Surat",
      defaultDescription:
        "Buy bicycles, electric bikes, kids cycles and accessories online or at our Adajan and Vesu stores in Surat. Free delivery in Surat, cash on delivery and easy EMI.",
      defaultKeywords:
        "cycle shop in Surat, bicycle store Surat, buy cycle online Surat, electric bike Surat, kids cycle Surat, gear cycle Surat, Hero cycle Surat, Adajan cycle shop, Vesu cycle shop",
      ogImage: photo("roadLandscape", 1200),
      siteUrl: "https://hmcycle.vercel.app",
      googleVerification: "",
      routes: {
        "/": route(
          "HM Cycle Surat | Bicycles, E-Bikes & Kids Cycles in Surat",
          "Surat's cycle store for mountain, road, hybrid, kids and electric bikes. Shop online with free delivery in Surat or visit us in Adajan and Vesu.",
          "cycle shop Surat, bicycle store near me, electric cycle Surat, kids cycle Surat",
          [
            { q: "Where is the best cycle shop in Surat?", a: "HM Cycle has showrooms in Adajan and Vesu, Surat, with bicycles, e-bikes and kids cycles from Hero, Hercules, Firefox, Trek and more. You can also buy online with free delivery across Surat." },
            { q: "Do you deliver cycles in Surat?", a: "Yes. Delivery is free across Surat city, usually the same or next day, and the bike comes fully assembled and checked." },
            { q: "Can I pay cash on delivery?", a: "Yes. Cash on delivery is available on orders up to ₹50,000. You can also pay by UPI, cards, netbanking or EMI." },
          ],
        ),
        "/products": route("All Bicycles & Accessories", "Browse every bicycle, e-bike and accessory at HM Cycle Surat. Filter by brand, price, age and category.", "buy cycle online, bicycles Surat, cycle price"),
        "/brands": route("Cycle Brands", "Hero, Hercules, Firefox, Avon, Trek and more cycle brands at HM Cycle Surat, with full brand warranty.", "Hero cycle Surat, Firefox cycle Surat, Hercules cycle"),
        "/accessories": route("Cycle Accessories", "Helmets, locks, lights and more cycle accessories at HM Cycle Surat.", "cycle helmet Surat, cycle lock, cycle light"),
        "/shop-by-age": route("Cycles by Age", "Find the right cycle size for every age, from toddlers to adults.", "cycle size by age, kids cycle size chart"),
        "/blog": route("Cycling Blog", "Buying guides, cycle size charts, maintenance tips and riding routes around Surat.", "cycle buying guide, cycling Surat"),
        "/contact": route("Contact Us", "Call, WhatsApp or visit HM Cycle in Adajan and Vesu, Surat.", "HM Cycle contact, cycle shop Adajan, cycle shop Vesu"),
        "/test-ride": route("Book a Test Ride", "Book a free test ride at HM Cycle Adajan or Vesu, Surat.", "cycle test ride Surat"),
        "/service": route("Cycle Service & Repair", "Cycle servicing and repair at HM Cycle workshop, Surat. Free first service on every bike.", "cycle repair Surat, cycle service Surat"),
        "/track-order": route("Track Your Order", "Track your HM Cycle order with your order number and phone number.", "track order"),
      },
    },
    social: {
      instagram: "https://instagram.com/",
      facebook: "https://facebook.com/",
      youtube: "https://youtube.com/",
      whatsapp: "919876500000",
    },
  };
}
