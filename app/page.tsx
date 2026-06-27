'use client';

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type ChatRole = "user" | "assistant";

type SaveFields = {
  masteryLevel: string;
  overviewGist: string;
  deepDiveGist: string[];
  strongAreas: string[];
  weakAreas: string[];
  nextSteps: string[];
  notes: string;
};

type Message = {
  id: string;
  role: ChatRole;
  text: string;
  subject?: string;
  concept?: string;
  sourceText?: string;
  canSave?: boolean;
  saveStatus?: "idle" | "saving" | "saved" | "error";
};

function extractSection(text: string, label: string) {
  const pattern = new RegExp(`${label}\\s*:\\s*([\\s\\S]*?)(?=\\n[A-Z][A-Za-z ]+\\s*:\\s*|$)`, "i");
  const match = pattern.exec(text);
  return match?.[1]?.trim() ?? "";
}

function parseArraySection(text: string, label: string) {
  const section = extractSection(text, label);
  if (!section) return [];
  const lines = section
    .split(/(?:\r?\n|\n)/)
    .map((line) => line.replace(/^[-*+]\s*/, "").trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return section
      .split(/[,;]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return lines;
}

function parseSaveFields(text: string): SaveFields {
  return {
    masteryLevel:
      extractSection(text, "Mastery Level") || extractSection(text, "Mastery level") || "",
    overviewGist: extractSection(text, "Overview Gist") || "",
    deepDiveGist: parseArraySection(text, "Deep Dive Gist"),
    strongAreas: parseArraySection(text, "Strong Areas"),
    weakAreas: parseArraySection(text, "Weak Areas"),
    nextSteps: parseArraySection(text, "Next Steps"),
    notes: text.trim(),
  };
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const canSend = draft.trim().length > 0 && !isSending;

  const latestAssistantMessage = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((message) => message.role === "assistant"),
    [messages]
  );

  const latestSaveableMessage = useMemo(
    () =>
      [...messages]
        .reverse()
        .find(
          (message) =>
            message.role === "assistant" &&
            message.text.trim().length > 0
        ),
    [messages]
  );

  const latestSaveStatus = latestSaveableMessage?.saveStatus ?? "idle";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const messageText = draft.trim();
    if (!messageText) return;

    setDraft("");
    setIsSending(true);

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      text: messageText,
    };

    setMessages((prev) => [...prev, userMessage]);

    let detectedSubject = "";
    let detectedConcept = "";

    try {
      const detectRes = await fetch("/api/detect-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: messageText }),
      });

      const detectJson = await detectRes.json();
      detectedSubject = String(detectJson.subject ?? "").trim();
      detectedConcept = String(detectJson.concept ?? "").trim();
    } catch (error) {
      console.error("Detect concept failed", error);
    }

    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      text: "",
      subject: detectedSubject || undefined,
      concept: detectedConcept || undefined,
      sourceText: messageText,
      canSave: false,
      saveStatus: "idle",
    };

    setMessages((prev) => [...prev, assistantMessage]);

    try {
      const chatRes = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: messageText,
          subject: detectedSubject,
          concept: detectedConcept,
        }),
      });

      if (!chatRes.body) {
        throw new Error("No response body");
      }

      const reader = chatRes.body.getReader();
      const decoder = new TextDecoder();
      let completedText = "";
      let done = false;

      while (!done) {
        const { value, done: streamDone } = await reader.read();
        done = streamDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          completedText += chunk;
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, text: completedText }
                : message
            )
          );
        }
      }

      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                text: completedText,
                canSave: completedText.trim().length > 0,
              }
            : message
        )
      );
    } catch (error) {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantMessage.id
            ? {
                ...message,
                text: "Sorry, an error occurred while generating the response.",
              }
            : message
        )
      );
      console.error("Chat failed", error);
    } finally {
      setIsSending(false);
    }
  };

  const handleSave = async (messageId: string) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === messageId ? { ...message, saveStatus: "saving" } : message
      )
    );

    const message = messages.find((message) => message.id === messageId);
    if (!message) {
      return;
    }

    const subject = message.subject?.trim() || "General";
    const concept =
      message.concept?.trim() ||
      message.sourceText?.trim().slice(0, 80) ||
      "Study note";

    const saveData = parseSaveFields(message.text);
    const payload = {
      subject,
      concept,
      masteryLevel: saveData.masteryLevel,
      overviewGist: saveData.overviewGist,
      deepDiveGist: saveData.deepDiveGist,
      strongAreas: saveData.strongAreas,
      weakAreas: saveData.weakAreas,
      nextSteps: saveData.nextSteps,
      notes: saveData.notes,
    };

    try {
      const saveRes = await fetch("/api/save-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const bodyText = await saveRes.text();
      let saveJson: unknown = null;
      try {
        saveJson = JSON.parse(bodyText);
      } catch {
        saveJson = null;
      }

      if (!saveRes.ok) {
        const message =
          typeof saveJson === "object" && saveJson !== null && "error" in saveJson
            ? String((saveJson as any).error)
            : bodyText || `Save failed (${saveRes.status})`;
        throw new Error(message);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, saveStatus: "saved" } : m
        )
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error("Save failed", detail);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, saveStatus: "error" } : m
        )
      );
      setToast(`Save failed: ${detail}`);
      window.setTimeout(() => setToast(null), 4000);
    }
  };

  const renderedMessages = useMemo(
    () =>
      messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`max-w-[85%] rounded-3xl border p-4 shadow-sm ${
              message.role === "user"
                ? "bg-sky-900 text-sky-100 border-sky-800"
                : "bg-zinc-950 text-zinc-100 border-zinc-800"
            }`}
          >
            <div className="text-sm leading-7 whitespace-pre-wrap break-words">
              {message.text || (message.role === "assistant" ? "Thinking..." : "")}
            </div>
            {message.role === "assistant" && message.canSave ? (
              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-400">
                <button
                  type="button"
                  className="rounded-full border border-slate-700 bg-white/5 px-3 py-1 transition hover:border-slate-500 hover:bg-slate-800"
                  onClick={() => handleSave(message.id)}
                >
                  {message.saveStatus === "saving"
                    ? "Saving..."
                    : message.saveStatus === "saved"
                    ? "Saved"
                    : message.saveStatus === "error"
                    ? "Retry save"
                    : "Save progress"}
                </button>
                <span>
                  {message.saveStatus === "saved"
                    ? "Progress saved"
                    : message.saveStatus === "error"
                    ? "Save failed"
                    : ""}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      )),
    [messages]
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 shadow-xl shadow-black/20 backdrop-blur sm:px-6 sm:py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-white">Study Agent dashboard</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Link href="/" className="rounded-full px-4 py-2 transition hover:bg-zinc-800/80">
                Chat
              </Link>
              <Link href="/dashboard" className="rounded-full px-4 py-2 text-sky-100 transition hover:bg-zinc-800/80">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
        <div className="mb-6 rounded-3xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-xl shadow-black/20 backdrop-blur">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-sky-300/70">Study Agent</p>
              <h1 className="text-3xl font-semibold text-white">AI Study Companion</h1>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <p className="max-w-xl text-sm text-zinc-400">
                Chat, detect concepts, and save study progress in a simple dark workspace.
              </p>
              <button
                type="button"
                disabled={!latestSaveableMessage || latestSaveStatus === "saving"}
                onClick={() => latestSaveableMessage && handleSave(latestSaveableMessage.id)}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 px-5 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {latestSaveStatus === "saving"
                  ? "Saving..."
                  : latestSaveStatus === "saved"
                  ? "Saved"
                  : latestSaveStatus === "error"
                  ? "Retry save"
                  : "Save progress"}
              </button>
              {!latestAssistantMessage ? (
                <p className="text-xs text-zinc-500">
                  Save becomes available after the assistant responds.
                </p>
              ) : !latestSaveableMessage ? (
                <p className="text-xs text-zinc-500">
                  Waiting for assistant text before save is enabled.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950/95 shadow-[0_0_60px_rgba(15,23,42,0.35)]">
          <div className="flex h-[calc(100vh-280px)] flex-col gap-4 overflow-y-auto px-6 py-6 scrollbar-thin scrollbar-track-zinc-950 scrollbar-thumb-zinc-800">
            {toast ? (
              <div className="sticky top-0 z-10 rounded-3xl border border-slate-700 bg-slate-950/95 px-4 py-3 text-sm text-slate-100 shadow-xl shadow-black/30">
                {toast}
              </div>
            ) : null}
            {renderedMessages.length ? renderedMessages : <p className="text-zinc-500">Start by asking a study question above.</p>}
            <div ref={endRef} />
          </div>
          <div className="border-t border-zinc-800 bg-zinc-950/90 px-6 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={2}
                placeholder="Type your question or concept here..."
                className="min-h-[72px] flex-1 resize-none rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
              <button
                type="button"
                disabled={!canSend}
                onClick={handleSend}
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-2xl bg-sky-500 px-6 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? "Sending..." : "Send"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
