import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "../../../lib/supabase";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const subject = String(body.subject ?? "").trim();
  const concept = String(body.concept ?? "").trim();
  const masteryLevel = String(body.masteryLevel ?? "").trim();
  const overviewGist = String(body.overviewGist ?? "").trim();
  const deepDiveGist = Array.isArray(body.deepDiveGist) ? body.deepDiveGist.map(String) : [];
  const strongAreas = Array.isArray(body.strongAreas) ? body.strongAreas.map(String) : [];
  const weakAreas = Array.isArray(body.weakAreas) ? body.weakAreas.map(String) : [];
  const nextSteps = Array.isArray(body.nextSteps) ? body.nextSteps.map(String) : [];
  const notes = String(body.notes ?? "").trim();

  if (!subject || !concept) {
    return NextResponse.json(
      { error: "subject and concept are required" },
      { status: 400 }
    );
  }

  let supabase;

  try {
    supabase = createServerClient();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: `Supabase service client failed: ${message}` }, { status: 500 });
  }

  const now = new Date().toISOString();
  const payload = {
    subject,
    concept,
    mastery_level: masteryLevel,
    overview_gist: overviewGist,
    deep_dive_gist: deepDiveGist,
    strong_areas: strongAreas,
    weak_areas: weakAreas,
    next_steps: nextSteps,
    notes,
    last_updated: now,
  };

  try {
    const { error } = await supabase
      .from("concepts")
      .upsert(payload, { onConflict: "subject,concept" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: `Save failed: ${message}` }, { status: 500 });
  }
}
