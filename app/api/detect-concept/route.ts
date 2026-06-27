import { NextRequest, NextResponse } from "next/server";
import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";

const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request: NextRequest) {
  const body = await request.json();
  const userMessage = String(body.userMessage ?? "").trim();

  if (!userMessage) {
    return NextResponse.json({ subject: "", concept: "" }, { status: 400 });
  }

  const prompt = `Extract the subject and concept from the following message. If the message is not about studying a concept, return only a JSON object with subject and concept set to empty strings.\n\nMessage: "${userMessage.replace(/"/g, '\\"')}"\n\nOnly return valid JSON with these fields: subject (string), concept (string).`;

  const result = await generateText({
    model: anthropic.chat("claude-sonnet-4-5"),
    prompt,
  });

  const text = String(result.output ?? "").trim();
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);

    return NextResponse.json({
      subject: String(parsed.subject ?? "").trim(),
      concept: String(parsed.concept ?? "").trim(),
    });
  } catch (error) {
    return NextResponse.json({ subject: "", concept: "" }, { status: 200 });
  }
}
