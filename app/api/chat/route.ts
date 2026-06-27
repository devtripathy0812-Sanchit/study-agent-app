import { NextRequest, NextResponse } from "next/server";
import { streamText, toTextStream } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createClient as createSupabaseClient } from "../../../lib/supabase";

const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function buildSystemPrompt(row: {
  subject: string;
  concept: string;
  mastery_level: string;
  weak_areas: string | null;
  strong_areas: string | null;
} | null) {
  const weakAreas = row?.weak_areas ? `Weak areas: ${row.weak_areas}.` : "";
  const strongAreas = row?.strong_areas ? `Strong areas: ${row.strong_areas}.` : "";

  if (!row) {
    return `You are an expert tutor. Provide a beginner-friendly explanation with an analogy first, define all terms clearly, and include context about the student's current understanding.\n${weakAreas}\n${strongAreas}`;
  }

  if (row.mastery_level === "Introduced" || row.mastery_level === "Developing") {
    return `You are an expert tutor. Reference prior knowledge when explaining ${row.concept} in ${row.subject}. Mention weak areas and suggest improvements while maintaining a moderate pace.\n${weakAreas}\n${strongAreas}`;
  }

  return `You are an expert tutor. Provide a highly technical explanation of ${row.concept} in ${row.subject} without covering basic definitions. Focus on nuance, advanced details, and sophisticated reasoning.\n${weakAreas}\n${strongAreas}`;
}

async function fetchConcept(subject: string, concept: string) {
  const supabase = createSupabaseClient();

  const { data, error } = await supabase
    .from("concepts")
    .select("subject, concept, mastery_level, weak_areas, strong_areas")
    .eq("subject", subject)
    .eq("concept", concept)
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data as {
    subject: string;
    concept: string;
    mastery_level: string;
    weak_areas: string | null;
    strong_areas: string | null;
  } | null;
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const userMessage = String(body.userMessage ?? "").trim();
  const subject = String(body.subject ?? "").trim();
  const concept = String(body.concept ?? "").trim();

  if (!userMessage) {
    return NextResponse.json({ error: "userMessage is required" }, { status: 400 });
  }

  let row = null;
  if (subject && concept) {
    row = await fetchConcept(subject, concept);
  }

  const systemPrompt = buildSystemPrompt(row);

  const result = streamText({
    model: anthropic.chat("claude-sonnet-4-5"),
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const textStream = toTextStream({ stream: result.stream });
  return new NextResponse(textStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
