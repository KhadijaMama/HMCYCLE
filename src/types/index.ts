export type ProductWithDetails = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  ageMin: number | null;
  ageMax: number | null;
  brand: string | null;
  isFeatured: boolean;
  isNew: boolean;
  isTopRated: boolean;
  isBudget: boolean;
  soldOut: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  images: { id: string; url: string; alt: string | null }[];
  reviews?: {
    id: string;
    rating: number;
    content: string;
    author: string;
    createdAt: Date;
  }[];
  _count?: { reviews: number };
};

export type CategoryWithCount = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  _count: { products: number };
};

export type BlogPostSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  image: string | null;
  createdAt: Date;
};

export type ReviewSummary = {
  id: string;
  rating: number;
  title: string | null;
  content: string;
  author: string;
  createdAt: Date;
  product: {
    name: string;
    slug: string;
  };
};

export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  price: number;
  comparePrice: number | null;
  image: string;
  quantity: number;
};
