"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  goalOptions,
  normalizeIngredient,
  presetFormula,
  sanitizeIngredients,
  type AnalysisRequestBody,
  type AnalysisResponse,
  type FormulaComparisonMetrics,
  type Goal,
  type IngredientAnalysis,
  type Substitute,
} from "@/lib/analysis/shared";

function getRiskColor(score: number) {
  if (score >= 80) return "bg-red-500";
  if (score >= 60) return "bg-orange-500";
  if (score >= 40) return "bg-yellow-500";
  return "bg-green-500";
}

function getBadgeStyle(level: string) {
  switch (level) {
    case "Critical":
      return "bg-red-100 text-red-700 border-red-200";
    case "High":
      return "bg-orange-100 text-orange-700 border-orange-200";
    case "Moderate":
      return "bg-yellow-100 text-yellow-700 border-yellow-200";
    default:
      return "bg-green-100 text-green-700 border-green-200";
  }
}

function MetricCard({
  label,
  original,
  reformulated,
  betterDirection,
}: {
  label: string;
  original: number;
  reformulated: number;
  betterDirection: "lower" | "higher";
}) {
  const delta = reformulated - original;
  const improved = betterDirection === "lower" ? delta < 0 : delta > 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <div className="font-medium">{label}</div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            improved
              ? "bg-emerald-100 text-emerald-700"
              : "bg-orange-100 text-orange-700"
          }`}
        >
          {delta > 0 ? `+${delta}` : delta}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
        <div>
          <div className="text-slate-400">Original</div>
          <div className="mt-1 text-lg font-semibold">{original}</div>
        </div>
        <div className="text-slate-400">→</div>
        <div className="text-right">
          <div className="text-slate-400">Reformulated</div>
          <div className="mt-1 text-lg font-semibold">{reformulated}</div>
        </div>
      </div>
    </div>
  );
}

function MiniBarChart({
  original,
  reformulated,
}: {
  original: FormulaComparisonMetrics;
  reformulated: FormulaComparisonMetrics;
}) {
  const items = [
    {
      label: "Cost",
      original: original.estimatedCostIndex,
      reformulated: reformulated.estimatedCostIndex,
    },
    {
      label: "Nutrition",
      original: original.nutritionScore,
      reformulated: reformulated.nutritionScore,
    },
    {
      label: "Sustainability",
      original: original.sustainabilityScore,
      reformulated: reformulated.sustainabilityScore,
    },
    {
      label: "Risk",
      original: original.overallRisk,
      reformulated: reformulated.overallRisk,
    },
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">{item.label}</span>
            <span className="text-slate-500">
              {item.original} → {item.reformulated}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 text-xs text-slate-400">Original</div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-500"
                  style={{ width: `${item.original}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-400">Reformulated</div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${item.reformulated}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  const [demoMode, setDemoMode] = useState(false);
  const [productName, setProductName] = useState<string>(presetFormula.productName);
  const [ingredientText, setIngredientText] = useState<string>(
    presetFormula.ingredients.join(", ")
  );
  const [goal, setGoal] = useState<Goal>("lowest_risk");
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [selectedIngredientName, setSelectedIngredientName] = useState("");
  const [selectedSwapName, setSelectedSwapName] = useState("");
  const [demoStep, setDemoStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const parsedIngredients = useMemo(
    () => normalizeIngredient(ingredientText),
    [ingredientText]
  );

  const selectedIngredient = useMemo(() => {
    if (!analysis?.ingredients.length) return null;

    return (
      analysis.ingredients.find(
        (ingredient) => ingredient.name === selectedIngredientName
      ) ||
      analysis.selectedIngredient ||
      analysis.ingredients[0]
    );
  }, [analysis, selectedIngredientName]);

  const selectedSwap = useMemo(() => {
    if (!selectedIngredient?.substitutes.length) return null;

    return (
      selectedIngredient.substitutes.find(
        (swap) => swap.name === selectedSwapName
      ) ||
      analysis?.selectedSwap ||
      selectedIngredient.substitutes[0]
    );
  }, [analysis?.selectedSwap, selectedIngredient, selectedSwapName]);

  const pitchPoints = [
    "Problem: small food brands react too late when ingredients become expensive, unavailable, or risky.",
    "Insight: one fragile ingredient can distort margin, nutrition targets, and sustainability claims.",
    "Solution: ShelfShock AI identifies the weak link, suggests substitutes, and compares tradeoffs instantly.",
    "Value: teams can reformulate early instead of waiting for disruption to become a crisis.",
  ];

  const demoSteps = [
    "1. Load the sample protein bar formula.",
    "2. Highlight the highest-risk ingredient.",
    "3. Explore swap options for that ingredient.",
    "4. Show the before-and-after impact and final recommendation.",
  ];

  useEffect(() => {
    if (!demoMode) return;

    const id = setInterval(() => {
      setDemoStep((prev) => (prev + 1) % 4);
    }, 2500);

    return () => clearInterval(id);
  }, [demoMode]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const requestAnalysis = async (
    overrides: Partial<AnalysisRequestBody> = {}
  ) => {
    const ingredients = sanitizeIngredients(overrides.ingredients ?? parsedIngredients);

    if (!ingredients.length) {
      abortControllerRef.current?.abort();
      requestIdRef.current += 1;
      setLoading(false);
      setErrorMessage("Add at least one ingredient before analyzing.");
      setAnalysis(null);
      setSelectedIngredientName("");
      setSelectedSwapName("");
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setErrorMessage("");

    const payload: AnalysisRequestBody = {
      productName: overrides.productName ?? productName,
      goal: overrides.goal ?? goal,
      ingredients,
      selectedIngredientName: overrides.selectedIngredientName,
      selectedSwapName: overrides.selectedSwapName,
    };

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          productName: payload.productName || "Untitled Formula",
        }),
        signal: controller.signal,
      });

      const data = (await res.json()) as AnalysisResponse | { error?: string };

      if (requestId !== requestIdRef.current) return;

      if (!res.ok) {
        const message =
          typeof data === "object" &&
          data &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : `Request failed with status ${res.status}`;

        throw new Error(message);
      }

      const analysisResult = data as AnalysisResponse;
      setAnalysis(analysisResult);
      setSelectedIngredientName(analysisResult.selectedIngredient?.name || "");
      setSelectedSwapName(analysisResult.selectedSwap?.name || "");
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestIdRef.current) {
        return;
      }

      setErrorMessage(
        error instanceof Error ? error.message : "Analysis failed."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const updateGoal = (nextGoal: Goal) => {
    setGoal(nextGoal);
    setSelectedSwapName("");

    if (!analysis) return;

    void requestAnalysis({
      goal: nextGoal,
      selectedIngredientName:
        selectedIngredientName || analysis.selectedIngredient?.name || undefined,
      selectedSwapName: undefined,
    });
  };

  const updateSelectedIngredient = (ingredient: IngredientAnalysis) => {
    setSelectedIngredientName(ingredient.name);
    setSelectedSwapName("");

    if (!analysis) return;

    void requestAnalysis({
      selectedIngredientName: ingredient.name,
      selectedSwapName: undefined,
    });
  };

  const updateSelectedSwap = (swap: Substitute) => {
    setSelectedSwapName(swap.name);

    if (!analysis || !selectedIngredient) return;

    void requestAnalysis({
      selectedIngredientName: selectedIngredient.name,
      selectedSwapName: swap.name,
    });
  };

  const runAnalysis = async () => {
    await requestAnalysis({
      selectedIngredientName: undefined,
      selectedSwapName: undefined,
    });
  };

  const loadDemo = async () => {
    setProductName(presetFormula.productName);
    setIngredientText(presetFormula.ingredients.join(", "));
    setGoal("lowest_risk");
    setSelectedIngredientName("");
    setSelectedSwapName("");
    setErrorMessage("");

    await requestAnalysis({
      productName: presetFormula.productName,
      ingredients: presetFormula.ingredients,
      goal: "lowest_risk",
      selectedIngredientName: undefined,
      selectedSwapName: undefined,
    });
  };

  const resetForm = () => {
    abortControllerRef.current?.abort();
    requestIdRef.current += 1;
    setLoading(false);
    setProductName("");
    setIngredientText("");
    setGoal("lowest_risk");
    setAnalysis(null);
    setSelectedIngredientName("");
    setSelectedSwapName("");
    setDemoStep(0);
    setErrorMessage("");
  };

  const metrics = analysis
    ? [
        {
          label: "Cost",
          original: analysis.comparison.original.estimatedCostIndex,
          reformulated: analysis.comparison.reformulated.estimatedCostIndex,
          betterDirection: "lower" as const,
        },
        {
          label: "Nutrition",
          original: analysis.comparison.original.nutritionScore,
          reformulated: analysis.comparison.reformulated.nutritionScore,
          betterDirection: "higher" as const,
        },
        {
          label: "Sustainability",
          original: analysis.comparison.original.sustainabilityScore,
          reformulated: analysis.comparison.reformulated.sustainabilityScore,
          betterDirection: "higher" as const,
        },
        {
          label: "Overall Risk",
          original: analysis.comparison.original.overallRisk,
          reformulated: analysis.comparison.reformulated.overallRisk,
          betterDirection: "lower" as const,
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-8">
          <div>
            <div className="text-xl font-bold tracking-tight">ShelfShock AI</div>
            <div className="text-xs text-slate-500">
              Reformulate before disruption hits.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-pressed={demoMode}
              onClick={() => {
                setDemoMode((prev) => !prev);
                setDemoStep(0);
              }}
              className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                demoMode
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {demoMode ? "Exit Demo Mode" : "Judge Demo Mode"}
            </button>

            <button
              type="button"
              onClick={loadDemo}
              disabled={loading}
              className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Load Demo
            </button>

            <button
              type="button"
              onClick={runAnalysis}
              disabled={loading}
              className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Analyzing..." : "Analyze Formula"}
            </button>
          </div>
        </div>
      </header>

      <main
        className="mx-auto max-w-7xl px-6 py-10 lg:px-8"
        aria-busy={loading}
      >
        <section className="grid gap-8 xl:grid-cols-[0.75fr_1.25fr]">
          <div className="space-y-6">
            {demoMode && (
              <div className="rounded-[28px] border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-emerald-700">
                      Judge demo mode
                    </div>
                    <div className="mt-1 text-xl font-semibold text-slate-950">
                      Live pitch assistant
                    </div>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-sm font-medium text-emerald-700">
                    Step {demoStep + 1}/4
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-white p-4 text-slate-700">
                  {demoSteps[demoStep]}
                </div>

                <div className="mt-4 space-y-3">
                  {pitchPoints.map((point, index) => (
                    <div
                      key={point}
                      className={`rounded-2xl px-4 py-3 text-sm ${
                        index === demoStep
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      {point}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-sm font-medium text-slate-500">
                Interactive demo
              </div>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-950">
                Build smarter formulas. Fix risky ones faster.
              </h1>
              <p className="mt-4 text-slate-600">
                Enter a product formula, choose a priority, and generate a
                reformulation plan across cost, nutrition, and sustainability.
              </p>

              {errorMessage && (
                <div
                  className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                  role="alert"
                >
                  {errorMessage}
                </div>
              )}

              <div className="mt-8 space-y-5">
                <div>
                  <label
                    htmlFor="product-name"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Product name
                  </label>
                  <input
                    id="product-name"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Protein Snack Bar"
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ingredients"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Ingredients
                  </label>
                  <textarea
                    id="ingredients"
                    value={ingredientText}
                    onChange={(e) => setIngredientText(e.target.value)}
                    placeholder="Cocoa Powder, Almond Protein, Sunflower Lecithin"
                    rows={5}
                    className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-slate-900"
                  />
                  <div className="mt-2 text-xs text-slate-500">
                    Separate ingredients with commas.
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Optimization goal
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {goalOptions.map((option) => (
                      <button
                        type="button"
                        key={option.value}
                        aria-pressed={goal === option.value}
                        disabled={loading}
                        onClick={() => updateGoal(option.value)}
                        className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                          goal === option.value
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {!!parsedIngredients.length && (
                  <div>
                    <div className="mb-2 text-sm font-medium text-slate-700">
                      Parsed ingredients
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {parsedIngredients.map((ingredient) => (
                        <span
                          key={ingredient}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700"
                        >
                          {ingredient}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={runAnalysis}
                    disabled={loading}
                    className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Analyzing..." : "Analyze Formula"}
                  </button>

                  <button
                    type="button"
                    onClick={loadDemo}
                    disabled={loading}
                    className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Run Sample Analysis
                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-sm font-medium text-slate-500">What you get</div>
              <div className="mt-4 space-y-4">
                {[
                  "Ingredient-by-ingredient risk view",
                  "Top substitute options",
                  "Before-and-after comparison",
                  "Best overall recommendation",
                  "Clear explanation for the decision",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3"
                  >
                    <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <div className="text-slate-700">{item}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {demoMode && (
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  [
                    "Problem",
                    "Ingredient disruption hurts cost, sourcing, and product stability.",
                  ],
                  [
                    "Why now",
                    "Small brands need faster reformulation decisions without a full R&D team.",
                  ],
                  [
                    "Outcome",
                    "ShelfShock AI turns disruption into a clear action plan.",
                  ],
                ].map(([title, body]) => (
                  <div
                    key={title}
                    className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="text-sm font-medium text-slate-500">{title}</div>
                    <div className="mt-2 text-sm leading-6 text-slate-700">{body}</div>
                  </div>
                ))}
              </div>
            )}

            {!analysis ? (
              <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
                <div className="text-xl font-semibold">No formula yet</div>
                <div className="mt-2 text-slate-500">
                  Add a product name and ingredient list to begin analysis.
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="text-sm font-medium text-slate-500">
                        Analysis result
                      </div>
                      <div className="mt-1 text-2xl font-semibold">
                        {analysis.productName}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        Goal:{" "}
                        {goalOptions.find((option) => option.value === goal)?.label}
                      </div>
                    </div>

                    {selectedIngredient && (
                      <div className="rounded-2xl bg-red-50 px-4 py-3 text-right">
                        <div className="text-xs font-medium text-red-600">
                          Selected Ingredient
                        </div>
                        <div className="text-lg font-semibold text-red-700">
                          {selectedIngredient.name}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6">
                    <div className="mb-3 flex items-center justify-between text-sm font-medium text-slate-700">
                      <span>Click an ingredient to explore swaps</span>
                      {demoMode && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                          Recommended path highlighted live
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {analysis.ingredients.map((ingredient) => (
                        <button
                          type="button"
                          key={ingredient.name}
                          disabled={loading}
                          onClick={() => updateSelectedIngredient(ingredient)}
                          className={`rounded-full border px-3 py-2 text-sm font-medium transition ${
                            selectedIngredientName === ingredient.name
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          {ingredient.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    {analysis.ingredients.map((ingredient) => (
                      <div
                        key={ingredient.name}
                        className={`rounded-2xl border p-4 transition ${
                          selectedIngredientName === ingredient.name
                            ? "border-slate-900 bg-slate-50"
                            : "border-slate-200"
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="font-semibold">{ingredient.name}</div>
                            <div className="mt-1 text-sm text-slate-500">
                              {ingredient.reason}
                            </div>
                          </div>
                          <div
                            className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-semibold ${getBadgeStyle(
                              ingredient.level
                            )}`}
                          >
                            {ingredient.level}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${getRiskColor(
                                ingredient.riskScore
                              )}`}
                              style={{ width: `${ingredient.riskScore}%` }}
                            />
                          </div>
                          <div className="w-10 text-right text-sm font-semibold">
                            {ingredient.riskScore}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
                  {demoMode && (
                    <div className="absolute inset-x-0 top-0 h-1 bg-emerald-400" />
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="text-sm font-medium text-slate-400">
                        Substitute engine
                      </div>
                      <div className="mt-1 text-2xl font-semibold">
                        {selectedIngredient?.name || "No ingredient selected"}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      {analysis.recommendedSwap && (
                        <div className="rounded-2xl bg-white/10 px-3 py-2 text-sm text-slate-100">
                          Recommended: {analysis.recommendedSwap.name}
                        </div>
                      )}
                      {selectedSwap && (
                        <div className="rounded-2xl bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300">
                          Active swap: {selectedSwap.name}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    {selectedIngredient?.substitutes.map((item, idx) => {
                      const active = selectedSwapName === item.name;
                      return (
                        <button
                          type="button"
                          key={item.name}
                          disabled={loading}
                          onClick={() => updateSelectedSwap(item)}
                          className={`block w-full rounded-2xl border p-5 text-left transition ${
                            active
                              ? "border-emerald-400/40 bg-emerald-400/10"
                              : "border-white/10 bg-black/10 hover:bg-white/5"
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
                                  {idx + 1}
                                </div>
                                <div className="text-lg font-semibold">{item.name}</div>
                              </div>
                              <div className="mt-3 text-sm text-slate-300">
                                {item.summary}
                              </div>
                            </div>
                            <div className="rounded-2xl bg-white/10 px-3 py-2 text-sm font-medium text-slate-100">
                              Match {item.matchScore}
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 md:grid-cols-4">
                            <div className="rounded-2xl bg-white/5 p-3">
                              <div className="text-xs text-slate-400">Cost</div>
                              <div className="mt-1 font-semibold">
                                {item.costChange}%
                              </div>
                            </div>
                            <div className="rounded-2xl bg-white/5 p-3">
                              <div className="text-xs text-slate-400">Nutrition</div>
                              <div className="mt-1 text-sm font-semibold">
                                {item.nutrition}
                              </div>
                            </div>
                            <div className="rounded-2xl bg-white/5 p-3">
                              <div className="text-xs text-slate-400">
                                Sustainability
                              </div>
                              <div className="mt-1 font-semibold">
                                {item.sustainability}
                              </div>
                            </div>
                            <div className="rounded-2xl bg-white/5 p-3">
                              <div className="text-xs text-slate-400">
                                Risk Change
                              </div>
                              <div className="mt-1 font-semibold">
                                {item.riskChange}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                  <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="text-xl font-semibold">Before vs after</h3>
                    <p className="mt-2 text-slate-600">
                      {selectedSwap && selectedIngredient
                        ? `Recommended action: Replace ${selectedIngredient.name} with ${selectedSwap.name}.`
                        : "No recommendation yet."}
                    </p>

                    <div className="mt-6 grid gap-4 lg:grid-cols-2">
                      {metrics.map((metric) => (
                        <MetricCard
                          key={metric.label}
                          label={metric.label}
                          original={metric.original}
                          reformulated={metric.reformulated}
                          betterDirection={metric.betterDirection}
                        />
                      ))}
                    </div>

                    {selectedSwap && (
                      <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
                        {selectedSwap.summary} This recommendation reflects your
                        selected ingredient and current optimization goal.
                      </div>
                    )}
                  </div>

                  <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="text-sm font-medium text-slate-500">
                      Comparison chart
                    </div>
                    <h3 className="mt-1 text-xl font-semibold">
                      Reformulation impact
                    </h3>
                    <p className="mt-2 text-slate-600">
                      A quick visual readout of how the selected swap changes the
                      formula.
                    </p>
                    <div className="mt-6">
                      <MiniBarChart
                        original={analysis.comparison.original}
                        reformulated={analysis.comparison.reformulated}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
