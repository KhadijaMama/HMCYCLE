import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(process.env.DATABASE_URL!),
});

const categories = [
  {
    name: "Mountain Bikes",
    slug: "mountain-bikes",
    description: "Explore rugged trails with premium MTB collection",
    image: "https://images.unsplash.com/photo-1576435728670-0b188b4d4b0a?w=800&q=80",
  },
  {
    name: "Road Bikes",
    slug: "road-bikes",
    description: "Speed and performance for city and highway rides",
    image: "https://images.unsplash.com/photo-1485965120188-e220f721d03e?w=800&q=80",
  },
  {
    name: "Kids Bikes",
    slug: "kids-bikes",
    description: "Safe and fun cycles for every age group from 0 to 17",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  },
  {
    name: "Electric Bikes",
    slug: "electric-bikes",
    description: "Eco-friendly e-bikes with long battery life",
    image: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80",
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Helmets, locks, lights and cycling gear",
    image: "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800&q=80",
  },
];

const products = [
  {
    name: 'HM Thunder MTB 27.5" Dual Disc Brake',
    slug: "hm-thunder-mtb-27-5-dual-disc",
    description:
      "Premium mountain bike with 21-speed Shimano gears, dual disc brakes, and lightweight alloy frame.",
    price: 18999,
    comparePrice: 22999,
    stock: 12,
    ageMin: 18,
    ageMax: 55,
    isNew: true,
    isTopRated: true,
    categorySlug: "mountain-bikes",
    image: "https://images.unsplash.com/photo-1576435728670-0b188b4d4b0a?w=800&q=80",
  },
  {
    name: "HM Velocity Road Bike Pro Series",
    slug: "hm-velocity-road-bike-pro",
    description:
      "Aerodynamic road bike built for speed with carbon fork and 18-speed drivetrain.",
    price: 24999,
    comparePrice: 28999,
    stock: 8,
    ageMin: 18,
    ageMax: 45,
    isNew: true,
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1485965120188-e220f721d03e?w=800&q=80",
  },
  {
    name: 'HM Junior 16" Kids Bicycle with Training Wheels',
    slug: "hm-junior-16-kids-bicycle",
    description:
      "Colorful and safe kids bike with training wheels and adjustable seat.",
    price: 6499,
    comparePrice: 7499,
    stock: 20,
    ageMin: 4,
    ageMax: 7,
    isNew: true,
    isTopRated: true,
    isBudget: true,
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  },
  {
    name: "HM E-Ride 250W Electric Bicycle",
    slug: "hm-e-ride-250w-electric-bicycle",
    description:
      "Powerful 250W motor with 40km range per charge and LCD display.",
    price: 32999,
    comparePrice: 38999,
    stock: 6,
    ageMin: 18,
    ageMax: 65,
    isNew: true,
    isTopRated: true,
    categorySlug: "electric-bikes",
    image: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80",
  },
  {
    name: 'HM City Cruiser 26" Single Speed',
    slug: "hm-city-cruiser-26-single-speed",
    description:
      "Comfortable city cruiser with wide seat and upright handlebars.",
    price: 8999,
    comparePrice: 10999,
    stock: 15,
    ageMin: 16,
    ageMax: 75,
    isBudget: true,
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1571333250630-f0230c320b6d?w=800&q=80",
  },
  {
    name: "HM Pro Cycling Helmet with LED Light",
    slug: "hm-pro-cycling-helmet-led",
    description:
      "CE certified safety helmet with adjustable fit and built-in LED rear light.",
    price: 1499,
    comparePrice: 1999,
    stock: 50,
    ageMin: 3,
    ageMax: 75,
    isNew: true,
    isBudget: true,
    categorySlug: "accessories",
    image: "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800&q=80",
  },
  {
    name: "HM Tiny Tot 10\" Tricycle with Parent Handle",
    slug: "hm-tiny-tot-tricycle",
    description:
      "Stable three-wheeler for toddlers aged 1–3 with parent push handle and safety belt.",
    price: 3499,
    comparePrice: 4299,
    stock: 18,
    ageMin: 1,
    ageMax: 3,
    isNew: true,
    isTopRated: true,
    isBudget: true,
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1596464716127-492ee383a066?w=800&q=80",
  },
  {
    name: 'HM Zoom 12" Kids Bike with Training Wheels',
    slug: "hm-zoom-12-kids-bike",
    description:
      "Perfect first pedal bike for ages 3–5 with chain guard and removable training wheels.",
    price: 4999,
    comparePrice: 5999,
    stock: 22,
    ageMin: 3,
    ageMax: 5,
    isNew: true,
    isTopRated: true,
    isBudget: true,
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  },
  {
    name: 'HM Ranger 24" Kids Adventure Bike',
    slug: "hm-ranger-24-kids-adventure",
    description:
      "Durable kids bike for ages 6–9 with front suspension and hand brakes.",
    price: 7999,
    comparePrice: 9499,
    stock: 16,
    ageMin: 6,
    ageMax: 9,
    isTopRated: true,
    isBudget: true,
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1517649763962-0c62306601b7?w=800&q=80",
  },
  {
    name: 'HM Explorer 20" Youth Mountain Bike',
    slug: "hm-explorer-20-youth-mtb",
    description:
      "Rugged youth MTB with front suspension and 18-speed gears for ages 10–14.",
    price: 11999,
    comparePrice: 13999,
    stock: 14,
    ageMin: 10,
    ageMax: 14,
    isNew: true,
    isTopRated: true,
    categorySlug: "mountain-bikes",
    image: "https://images.unsplash.com/photo-1576435728670-0b188b4d4b0a?w=800&q=80",
  },
  {
    name: 'HM Pulse 24" Teen Hybrid Bike',
    slug: "hm-pulse-24-teen-hybrid",
    description:
      "Stylish hybrid bike for teens 15–17 with lightweight frame and 21 speeds.",
    price: 13999,
    comparePrice: 15999,
    stock: 11,
    ageMin: 15,
    ageMax: 17,
    isNew: true,
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1485965120188-e220f721d03e?w=800&q=80",
  },
  {
    name: "HM Comfort Step-Through 26\" for Seniors",
    slug: "hm-comfort-step-through-senior",
    description:
      "Low step-through frame with soft saddle — ideal for relaxed rides age 56 to 75.",
    price: 10999,
    comparePrice: 12999,
    stock: 9,
    ageMin: 56,
    ageMax: 75,
    isTopRated: true,
    categorySlug: "road-bikes",
    image: "https://images.unsplash.com/photo-1571333250630-f0230c320b6d?w=800&q=80",
  },
  {
    name: "HM Golden Years 250W Low-Step E-Bike",
    slug: "hm-golden-years-e-bike",
    description:
      "Gentle pedal assist e-bike with low step frame for riders aged 56–75.",
    price: 28999,
    comparePrice: 33999,
    stock: 7,
    ageMin: 56,
    ageMax: 75,
    isNew: true,
    isTopRated: true,
    categorySlug: "electric-bikes",
    image: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80",
  },
  {
    name: 'HM Mini 14" Balance Bike for Toddlers',
    slug: "hm-mini-14-balance-bike",
    description:
      "Lightweight balance bike to help toddlers aged 2–5 learn coordination.",
    price: 3999,
    comparePrice: 4999,
    stock: 25,
    ageMin: 2,
    ageMax: 5,
    isTopRated: true,
    isBudget: true,
    categorySlug: "kids-bikes",
    image: "https://images.unsplash.com/photo-1517649763962-0c62306601b7?w=800&q=80",
  },
];

const blogPosts = [
  {
    title: "Best Mountain Bikes in India 2026 — Complete Buying Guide",
    slug: "best-mountain-bikes-india-2026",
    excerpt:
      "Discover the top mountain bikes for Indian terrain. From budget MTBs to premium full-suspension models.",
    content:
      "<p>Choosing the right mountain bike depends on your terrain, budget, and riding style. HM Cycle offers a wide range of MTBs suitable for Indian trails.</p>",
    image: "https://images.unsplash.com/photo-1576435728670-0b188b4d4b0a?w=800&q=80",
  },
  {
    title: "How to Choose the Right Bike for Your Child's Age",
    slug: "choose-bike-by-child-age",
    excerpt:
      "A simple guide to picking the perfect cycle for toddlers, kids, and teens from age 0 to 17.",
    content:
      "<p>Every child develops at their own pace. Use our age-based guide to find the right wheel size, training wheels, and safety features.</p>",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
  },
  {
    title: "Electric Bikes vs Regular Cycles — Which Should You Buy?",
    slug: "electric-bikes-vs-regular-cycles",
    excerpt:
      "Compare e-bikes and traditional bicycles for Indian commuters.",
    content:
      "<p>Electric bikes are gaining popularity in Indian cities. Learn the pros and cons before making your purchase.</p>",
    image: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80",
  },
];

async function main() {
  console.log("Seeding HM Cycle database...");

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@hmcycle.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: hashedPassword,
      role: "ADMIN",
      name: "Store Admin",
    },
    create: {
      email: adminEmail,
      password: hashedPassword,
      name: "Store Admin",
      role: "ADMIN",
    },
  });

  console.log(`Admin user ready: ${adminEmail}`);

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  for (const prod of products) {
    const category = await prisma.category.findUnique({
      where: { slug: prod.categorySlug },
    });
    if (!category) continue;

    const { categorySlug, image, ...productData } = prod;
    void categorySlug;

    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        ...productData,
        categoryId: category.id,
      },
      create: {
        ...productData,
        brand: productData.brand ?? "HM Cycle",
        categoryId: category.id,
        images: {
          create: [{ url: image, alt: prod.name, sortOrder: 0 }],
        },
      },
    });
  }

  const thunder = await prisma.product.findUnique({
    where: { slug: "hm-thunder-mtb-27-5-dual-disc" },
  });

  if (thunder) {
    await prisma.review.createMany({
      data: [
        {
          rating: 5,
          title: "Excellent quality!",
          content:
            "Build quality is premium, delivery was on time. Highly recommended!",
          author: "Rahul Sharma",
          productId: thunder.id,
        },
        {
          rating: 5,
          title: "Great MTB",
          content: "Perfect for weekend trail rides. Smooth gears and brakes.",
          author: "Amit Patel",
          productId: thunder.id,
        },
      ],
      skipDuplicates: true,
    });
  }

  for (const post of blogPosts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: post,
      create: post,
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
