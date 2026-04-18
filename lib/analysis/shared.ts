export type Goal =
  | "lowest_risk"
  | "lowest_cost"
  | "better_nutrition"
  | "better_sustainability";

export type Substitute = {
  name: string;
  matchScore: number;
  costChange: number;
  nutrition: string;
  sustainability: string;
  sustainabilityDelta: number;
  nutritionDelta: number;
  riskChange: number;
  summary: string;
};

export type IngredientProfile = {
  riskScore: number;
  reason: string;
  level: string;
  substitutes: Substitute[];
};

export type IngredientAnalysis = IngredientProfile & {
  name: string;
};

export type FormulaComparisonMetrics = {
  estimatedCostIndex: number;
  nutritionScore: number;
  sustainabilityScore: number;
  overallRisk: number;
};

export type FormulaComparison = {
  original: FormulaComparisonMetrics;
  reformulated: FormulaComparisonMetrics;
};

export type AnalysisResponse = {
  productName: string;
  goal: Goal;
  ingredients: IngredientAnalysis[];
  selectedIngredient: IngredientAnalysis | null;
  recommendedSwap: Substitute | null;
  selectedSwap: Substitute | null;
  comparison: FormulaComparison;
};

export type AnalysisRequestBody = {
  productName?: string;
  goal?: string;
  ingredients?: readonly string[] | string;
  selectedIngredientName?: string;
  selectedSwapName?: string;
};

export const defaultGoal: Goal = "lowest_risk";

export const presetFormula = {
  productName: "Protein Snack Bar",
  ingredients: [
    "Cocoa Powder",
    "Almond Protein",
    "Sunflower Lecithin",
    "Oats",
    "Date Syrup",
  ],
} as const;

export const goalOptions: { value: Goal; label: string }[] = [
  { value: "lowest_risk", label: "Lowest Risk" },
  { value: "lowest_cost", label: "Lowest Cost" },
  { value: "better_nutrition", label: "Better Nutrition" },
  { value: "better_sustainability", label: "Better Sustainability" },
];

export function normalizeIngredient(text: string) {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function sanitizeIngredients(
  ingredients: readonly string[] | string | undefined
) {
  if (Array.isArray(ingredients)) {
    return ingredients
      .filter((ingredient): ingredient is string => typeof ingredient === "string")
      .map((ingredient) => ingredient.trim())
      .filter(Boolean);
  }

  if (typeof ingredients === "string") {
    return normalizeIngredient(ingredients);
  }

  return [];
}

export function isGoal(value: string | undefined): value is Goal {
  return (
    value === "lowest_risk" ||
    value === "lowest_cost" ||
    value === "better_nutrition" ||
    value === "better_sustainability"
  );
}
