import assert from "node:assert/strict";
import test from "node:test";

import {
  AnalysisInputError,
  analyzeFormula,
  chooseBestSubstitute,
  demoDataset,
} from "./engine.js";

test("lowest cost goal chooses the cheapest substitute", () => {
  const result = chooseBestSubstitute(
    "lowest_cost",
    demoDataset["Cocoa Powder"].substitutes
  );

  assert.equal(result?.name, "Roasted Chicory Blend");
});

test("analysis respects selected ingredient and selected swap", () => {
  const result = analyzeFormula({
    productName: "Protein Snack Bar",
    ingredients: ["Cocoa Powder", "Almond Protein"],
    goal: "lowest_risk",
    selectedIngredientName: "Almond Protein",
    selectedSwapName: "Rice Protein",
  });

  assert.equal(result.selectedIngredient?.name, "Almond Protein");
  assert.equal(result.recommendedSwap?.name, "Pea Protein");
  assert.equal(result.selectedSwap?.name, "Rice Protein");
  assert.equal(result.comparison.reformulated.overallRisk, 61);
});

test("analysis rejects empty ingredient lists", () => {
  assert.throws(
    () =>
      analyzeFormula({
        productName: "Empty Formula",
        ingredients: [],
      }),
    (error: unknown) =>
      error instanceof AnalysisInputError &&
      error.message === "At least one ingredient is required."
  );
});
