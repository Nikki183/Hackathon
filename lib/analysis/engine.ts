import {
  defaultGoal,
  isGoal,
  sanitizeIngredients,
  type AnalysisRequestBody,
  type AnalysisResponse,
  type FormulaComparison,
  type FormulaComparisonMetrics,
  type Goal,
  type IngredientAnalysis,
  type IngredientProfile,
  type Substitute,
} from "./shared";

export class AnalysisInputError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AnalysisInputError";
    this.status = status;
  }
}

export const demoDataset: Record<string, IngredientProfile> = {
  "Cocoa Powder": {
    riskScore: 84,
    reason: "High sourcing and cost volatility.",
    level: "Critical",
    substitutes: [
      {
        name: "Carob Powder",
        matchScore: 91,
        costChange: -12,
        nutrition: "Slightly lower fat, similar flavor role",
        sustainability: "Improved",
        sustainabilityDelta: 13,
        nutritionDelta: -2,
        riskChange: -24,
        summary: "Best overall lower-risk alternative with cost savings.",
      },
      {
        name: "Roasted Chicory Blend",
        matchScore: 79,
        costChange: -18,
        nutrition: "Minor profile shift",
        sustainability: "Improved",
        sustainabilityDelta: 10,
        nutritionDelta: -5,
        riskChange: -19,
        summary: "Cheaper option with acceptable flavor tradeoff.",
      },
      {
        name: "Reduced Cocoa + Natural Flavor Blend",
        matchScore: 87,
        costChange: -8,
        nutrition: "Minimal change",
        sustainability: "Slightly improved",
        sustainabilityDelta: 5,
        nutritionDelta: -1,
        riskChange: -12,
        summary: "Keeps flavor closer to original while lowering exposure.",
      },
    ],
  },
  "Almond Protein": {
    riskScore: 78,
    reason: "High sustainability concern and important nutrition role.",
    level: "High",
    substitutes: [
      {
        name: "Pea Protein",
        matchScore: 90,
        costChange: -10,
        nutrition: "Comparable protein functionality",
        sustainability: "Improved",
        sustainabilityDelta: 11,
        nutritionDelta: 0,
        riskChange: -20,
        summary: "Balanced substitute with lower sustainability exposure.",
      },
      {
        name: "Pumpkin Seed Protein",
        matchScore: 80,
        costChange: -4,
        nutrition: "Good protein quality with flavor shift",
        sustainability: "Improved",
        sustainabilityDelta: 8,
        nutritionDelta: -1,
        riskChange: -14,
        summary: "Good alternative for cleaner-label positioning.",
      },
      {
        name: "Rice Protein",
        matchScore: 76,
        costChange: -6,
        nutrition: "Acceptable protein support",
        sustainability: "Neutral",
        sustainabilityDelta: 2,
        nutritionDelta: -2,
        riskChange: -10,
        summary: "Simple fallback option when protein continuity matters.",
      },
    ],
  },
  "Sunflower Lecithin": {
    riskScore: 72,
    reason: "Moderate sourcing volatility.",
    level: "High",
    substitutes: [
      {
        name: "Soy Lecithin",
        matchScore: 88,
        costChange: -9,
        nutrition: "Minimal functional change",
        sustainability: "Neutral",
        sustainabilityDelta: 0,
        nutritionDelta: 0,
        riskChange: -16,
        summary: "Most functional swap with lower cost exposure.",
      },
      {
        name: "Acacia Gum",
        matchScore: 73,
        costChange: -3,
        nutrition: "Texture changes possible",
        sustainability: "Improved",
        sustainabilityDelta: 4,
        nutritionDelta: 0,
        riskChange: -11,
        summary:
          "Interesting stabilizer alternative for reformulation experiments.",
      },
      {
        name: "Mono- and Diglycerides",
        matchScore: 70,
        costChange: -6,
        nutrition: "Different label perception",
        sustainability: "Neutral",
        sustainabilityDelta: 1,
        nutritionDelta: 0,
        riskChange: -8,
        summary:
          "Useful when cost and process stability matter more than label simplicity.",
      },
    ],
  },
  Oats: {
    riskScore: 28,
    reason: "Stable core ingredient.",
    level: "Low",
    substitutes: [
      {
        name: "Rolled Rye",
        matchScore: 61,
        costChange: -2,
        nutrition: "Minor fiber shift",
        sustainability: "Neutral",
        sustainabilityDelta: 0,
        nutritionDelta: -1,
        riskChange: -4,
        summary: "Not necessary now, but viable if availability changes.",
      },
    ],
  },
  "Date Syrup": {
    riskScore: 44,
    reason: "Moderate cost exposure.",
    level: "Moderate",
    substitutes: [
      {
        name: "Brown Rice Syrup",
        matchScore: 84,
        costChange: -7,
        nutrition: "Similar sweetening role",
        sustainability: "Neutral",
        sustainabilityDelta: 1,
        nutritionDelta: 0,
        riskChange: -8,
        summary: "Solid sweetener swap when cost pressure rises.",
      },
      {
        name: "Tapioca Syrup",
        matchScore: 79,
        costChange: -5,
        nutrition: "Comparable binding performance",
        sustainability: "Neutral",
        sustainabilityDelta: 0,
        nutritionDelta: 0,
        riskChange: -6,
        summary: "Maintains texture with slightly lower cost exposure.",
      },
    ],
  },
};

export const baseComparison: FormulaComparisonMetrics = {
  estimatedCostIndex: 100,
  nutritionScore: 82,
  sustainabilityScore: 61,
  overallRisk: 71,
};

function createFallbackIngredient(ingredient: string): IngredientAnalysis {
  return {
    name: ingredient,
    riskScore: 50,
    reason: "No direct demo profile found. Using fallback estimate.",
    level: "Moderate",
    substitutes: [
      {
        name: `${ingredient} Alternative`,
        matchScore: 72,
        costChange: -4,
        nutrition: "Comparable role",
        sustainability: "Neutral",
        sustainabilityDelta: 1,
        nutritionDelta: 0,
        riskChange: -8,
        summary: "Fallback recommendation.",
      },
    ],
  };
}

function normalizeName(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function chooseBestSubstitute(goal: Goal, substitutes: Substitute[]) {
  if (!substitutes.length) return null;

  const ranked = [...substitutes].sort((a, b) => {
    if (goal === "lowest_cost") return a.costChange - b.costChange;
    if (goal === "better_nutrition") return b.nutritionDelta - a.nutritionDelta;
    if (goal === "better_sustainability") {
      return b.sustainabilityDelta - a.sustainabilityDelta;
    }
    return a.riskChange - b.riskChange;
  });

  return ranked[0];
}

export function buildFormulaComparison(
  selectedSwap: Substitute | null
): FormulaComparison {
  if (!selectedSwap) {
    return {
      original: baseComparison,
      reformulated: baseComparison,
    };
  }

  return {
    original: baseComparison,
    reformulated: {
      estimatedCostIndex: Math.max(
        70,
        baseComparison.estimatedCostIndex + selectedSwap.costChange
      ),
      nutritionScore: Math.max(
        60,
        Math.min(100, baseComparison.nutritionScore + selectedSwap.nutritionDelta)
      ),
      sustainabilityScore: Math.max(
        40,
        Math.min(
          100,
          baseComparison.sustainabilityScore + selectedSwap.sustainabilityDelta
        )
      ),
      overallRisk: Math.max(
        20,
        baseComparison.overallRisk + selectedSwap.riskChange
      ),
    },
  };
}

export function analyzeFormula(body: AnalysisRequestBody): AnalysisResponse {
  const productName = normalizeName(body.productName) || "Untitled Formula";
  const goal = isGoal(body.goal) ? body.goal : defaultGoal;
  const ingredients = sanitizeIngredients(body.ingredients);

  if (!ingredients.length) {
    throw new AnalysisInputError("At least one ingredient is required.");
  }

  const analyzedIngredients = ingredients.map((ingredient) => {
    const found = demoDataset[ingredient];

    if (found) {
      return {
        name: ingredient,
        ...found,
      };
    }

    return createFallbackIngredient(ingredient);
  });

  const selectedIngredientName = normalizeName(body.selectedIngredientName);
  const selectedSwapName = normalizeName(body.selectedSwapName);

  const selectedIngredient =
    analyzedIngredients.find(
      (ingredient) => ingredient.name === selectedIngredientName
    ) ??
    [...analyzedIngredients].sort((a, b) => b.riskScore - a.riskScore)[0] ??
    null;

  const recommendedSwap = chooseBestSubstitute(
    goal,
    selectedIngredient?.substitutes || []
  );

  const selectedSwap =
    selectedIngredient?.substitutes.find((swap) => swap.name === selectedSwapName) ??
    recommendedSwap ??
    selectedIngredient?.substitutes[0] ??
    null;

  return {
    productName,
    goal,
    ingredients: analyzedIngredients,
    selectedIngredient,
    recommendedSwap,
    selectedSwap,
    comparison: buildFormulaComparison(selectedSwap),
  };
}
