export const CHALLENGE_LENGTH = 30;

export interface Rule {
  title: string;
  detail: string;
  icon: string;
}

/** The core "no" list for the 30 days. */
export const AVOID_RULES: Rule[] = [
  {
    icon: "🚫",
    title: "No added sugar",
    detail: "Real or artificial. No honey, maple syrup, agave, coconut sugar, stevia, etc.",
  },
  {
    icon: "🍷",
    title: "No alcohol",
    detail: "Not even for cooking.",
  },
  {
    icon: "🌾",
    title: "No grains",
    detail: "Wheat, rice, oats, corn, quinoa, and anything made from them.",
  },
  {
    icon: "🫘",
    title: "No legumes",
    detail: "Beans, lentils, peanuts, soy. (Green beans & most peas are OK.)",
  },
  {
    icon: "🧀",
    title: "No dairy",
    detail: "Milk, cheese, yogurt, butter. (Ghee is allowed.)",
  },
  {
    icon: "🧪",
    title: "No junk additives",
    detail: "No carrageenan, MSG, or added sulfites.",
  },
  {
    icon: "🧁",
    title: "No baked goods or treats",
    detail: "Don't recreate junk food with compliant ingredients (pancakes, chips, desserts).",
  },
  {
    icon: "⚖️",
    title: "No stepping on the scale",
    detail: "No weighing or measuring your body for the 30 days.",
  },
];

/** The "yes" list — what to enjoy. */
export const ENJOY_RULES: Rule[] = [
  { icon: "🥩", title: "Meat, seafood & eggs", detail: "Quality proteins at every meal." },
  { icon: "🥦", title: "Vegetables", detail: "Loads of them, all colors." },
  { icon: "🍓", title: "Fruit", detail: "In moderation." },
  { icon: "🥑", title: "Natural fats", detail: "Avocado, olive oil, coconut, nuts & seeds." },
  { icon: "🌿", title: "Herbs, spices & seasonings", detail: "Flavor without the junk." },
];

export const SLIP_NOTE =
  "Officially, a single slip means restarting at Day 1 — but this tracker just marks the day so you can decide as a group how strict to be. Aim for 30 compliant days in a row.";
