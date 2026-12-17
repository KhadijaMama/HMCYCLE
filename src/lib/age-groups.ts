export type AgeGroup = {
  id: string;
  label: string;
  shortLabel: string;
  minAge: number;
  maxAge: number;
  description: string;
  emoji: string;
};

export const AGE_GROUPS: AgeGroup[] = [
  {
    id: "0-2",
    label: "0–2 Years",
    shortLabel: "Toddler",
    minAge: 0,
    maxAge: 2,
    description: "Balance bikes & tricycles for first rides",
    emoji: "👶",
  },
  {
    id: "3-5",
    label: "3–5 Years",
    shortLabel: "Preschool",
    minAge: 3,
    maxAge: 5,
    description: "Small wheels with training support",
    emoji: "🧒",
  },
  {
    id: "6-9",
    label: "6–9 Years",
    shortLabel: "Kids",
    minAge: 6,
    maxAge: 9,
    description: "Fun, safe cycles for growing riders",
    emoji: "🚲",
  },
  {
    id: "10-14",
    label: "10–14 Years",
    shortLabel: "Youth",
    minAge: 10,
    maxAge: 14,
    description: "Lightweight bikes for teens & tweens",
    emoji: "🎯",
  },
  {
    id: "15-17",
    label: "15–17 Years",
    shortLabel: "Teen",
    minAge: 15,
    maxAge: 17,
    description: "Sporty rides for young adults",
    emoji: "⚡",
  },
  {
    id: "18-35",
    label: "18–35 Years",
    shortLabel: "Adult",
    minAge: 18,
    maxAge: 35,
    description: "MTB, road & hybrid performance bikes",
    emoji: "🏔️",
  },
  {
    id: "36-55",
    label: "36–55 Years",
    shortLabel: "Mature",
    minAge: 36,
    maxAge: 55,
    description: "Comfort cruisers & daily commuters",
    emoji: "🌿",
  },
  {
    id: "56-75",
    label: "56–75 Years",
    shortLabel: "Senior",
    minAge: 56,
    maxAge: 75,
    description: "Easy-step frames & gentle e-assist",
    emoji: "🌅",
  },
];

export function getAgeGroupById(id: string): AgeGroup | undefined {
  return AGE_GROUPS.find((g) => g.id === id);
}

export function formatAgeRange(minAge: number | null, maxAge: number | null): string {
  if (minAge == null && maxAge == null) return "All ages";
  if (minAge != null && maxAge != null) return `Ages ${minAge}–${maxAge}`;
  if (minAge != null) return `Ages ${minAge}+`;
  return `Up to age ${maxAge}`;
}

export function productMatchesAge(
  product: { ageMin: number | null; ageMax: number | null },
  riderAge: number,
): boolean {
  const min = product.ageMin ?? 0;
  const max = product.ageMax ?? 75;
  return riderAge >= min && riderAge <= max;
}

export function productMatchesAgeGroup(
  product: { ageMin: number | null; ageMax: number | null },
  group: AgeGroup,
): boolean {
  const min = product.ageMin ?? 0;
  const max = product.ageMax ?? 75;
  return min <= group.maxAge && max >= group.minAge;
}
