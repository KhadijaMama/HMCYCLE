/**
 * Every storefront image in one place. Each Unsplash photo here was
 * checked to load and to actually show a bicycle or rider (2026-12-17).
 * Kids bikes and accessories use the local illustrations in
 * /public/products, which always load.
 */

const u = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

export const PHOTOS = {
  // Bicycles (product-style shots)
  redMtbHill: "1575585269294-7d28dd912db8",
  mtbDesert: "1534150034764-046bf225d3fa",
  mtbGraffiti: "1529422643029-d4585747aaf2",
  mtbRedBlack: "1618762044398-ec1e7e048bbd",
  mtbTyre: "1572111504021-40abd3479ddb",
  roadBlackStudio: "1532298229144-0ec0c57515c7",
  roadBlackWhiteWall: "1593764592116-bfb2a97c642a",
  fixieOrangeWheels: "1507035895480-2b3156c31fc8",
  fixieYellowWheels: "1571333250630-f0230c320b6d",
  cityWhiteBlueWall: "1505705694340-019e1e335916",
  cityVintageGrey: "1559348349-86f1f65817fe",
  whiteBikeStudio: "1571068316344-75bc76f77890",
  hybridRoad: "1583467875263-d50dec37a88c",
  touringSunset: "1511994298241-608e28f14fde",
  eBikeRiding: "1620802051782-725fa33db067",
  // Riders and lifestyle
  roadLandscape: "1471506480208-91b3a4cc78be",
  mtbSplash: "1544191696-102dbdaeeaa0",
  riderYellowBike: "1528629297340-d1d466945dc5",
  twoCyclists: "1541625602330-2277a4c46182",
  peloton: "1517649763962-0c623066013b",
  ridersRoad: "1576858574144-9ae1ebcf5ae5",
  riderSky: "1571188654248-7a89213915f7",
  riderSilhouette: "1519583272095-6433daf26b6e",
  cityRider: "1501147830916-ce44a6359892",
  handlebarSunset: "1475666675596-cca2035b3d79",
  handlebarDark: "1496147539180-13929f8aa03a",
  indoorCyclist: "1605235186583-a8272b61f9fe",
  tools: "1567361808960-dec9cb578182",
} as const;

export type PhotoKey = keyof typeof PHOTOS;

export function photo(key: PhotoKey, width = 1200) {
  return u(PHOTOS[key], width);
}

export const ILLUSTRATIONS = {
  kidsBikeRed: "/products/kids-bike-16-red.svg",
  kidsBikeBlue: "/products/kids-bike-12-blue.svg",
  balanceBike: "/products/balance-bike.svg",
  tricycle: "/products/tricycle.svg",
  helmet: "/products/helmet.svg",
  uLock: "/products/u-lock.svg",
  lightSet: "/products/light-set.svg",
} as const;

/** Images for the sample products, by product id. First image is the main one. */
export const PRODUCT_IMAGES: Record<string, string[]> = {
  "prod-1": [photo("redMtbHill"), photo("mtbTyre"), photo("mtbDesert")],
  "prod-2": [photo("roadBlackStudio"), photo("twoCyclists"), photo("roadBlackWhiteWall")],
  "prod-3": [ILLUSTRATIONS.kidsBikeRed],
  "prod-4": [photo("eBikeRiding"), photo("whiteBikeStudio")],
  "prod-5": [photo("mtbDesert"), photo("mtbSplash"), photo("mtbTyre")],
  "prod-6": [photo("cityVintageGrey"), photo("cityRider")],
  "prod-7": [ILLUSTRATIONS.balanceBike],
  "prod-8": [ILLUSTRATIONS.helmet],
  "prod-9": [photo("touringSunset"), photo("eBikeRiding")],
  "prod-10": [photo("hybridRoad"), photo("ridersRoad")],
  "prod-11": [ILLUSTRATIONS.tricycle],
  "prod-12": [photo("mtbRedBlack"), photo("mtbGraffiti")],
  "prod-13": [photo("fixieOrangeWheels"), photo("riderYellowBike")],
  "prod-14": [photo("cityWhiteBlueWall"), photo("cityRider")],
  "prod-15": [photo("whiteBikeStudio"), photo("eBikeRiding")],
  "prod-16": [ILLUSTRATIONS.kidsBikeBlue],
  "prod-17": [photo("mtbGraffiti"), photo("mtbRedBlack")],
  "prod-18": [ILLUSTRATIONS.uLock],
  "prod-19": [ILLUSTRATIONS.lightSet],
};

/** Category tile images, by category slug. */
export const CATEGORY_IMAGES: Record<string, string> = {
  "mountain-bikes": photo("redMtbHill", 900),
  "road-bikes": photo("roadBlackStudio", 900),
  "kids-bikes": ILLUSTRATIONS.kidsBikeRed,
  "electric-bikes": photo("eBikeRiding", 900),
  accessories: ILLUSTRATIONS.helmet,
  "hybrid-bikes": photo("hybridRoad", 900),
  helmets: ILLUSTRATIONS.helmet,
  "locks-lights": ILLUSTRATIONS.lightSet,
};

/** Banner images for brand pages, by brand slug. */
export const BRAND_IMAGES: Record<string, string> = {
  hero: photo("redMtbHill"),
  avon: photo("cityWhiteBlueWall"),
  hercules: photo("hybridRoad"),
  firefox: photo("mtbRedBlack"),
  trek: photo("mtbDesert"),
  giant: photo("roadBlackStudio"),
  "hero-lectro": photo("eBikeRiding"),
  "ninety-one": photo("fixieYellowWheels"),
};

const BRAND_FALLBACKS: PhotoKey[] = ["roadLandscape", "twoCyclists", "riderSky", "ridersRoad"];

export function brandImage(slug: string) {
  if (BRAND_IMAGES[slug]) return BRAND_IMAGES[slug];
  const i = [...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0) % BRAND_FALLBACKS.length;
  return photo(BRAND_FALLBACKS[i]);
}

/** Shown when a product has no image or its image fails to load. */
export const PRODUCT_PLACEHOLDER = "/products/placeholder.svg";
