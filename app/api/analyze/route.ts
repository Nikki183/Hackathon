import { NextResponse } from "next/server";

import { AnalysisInputError, analyzeFormula } from "@/lib/analysis/engine";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    return NextResponse.json(analyzeFormula(body));
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    if (error instanceof AnalysisInputError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("API analyze error:", error);

    return NextResponse.json(
      { error: "Failed to analyze formula." },
      { status: 500 }
    );
  }
}
