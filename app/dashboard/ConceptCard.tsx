'use client';

import { useState } from "react";

type ConceptRow = {
  subject: string;
  concept: string;
  mastery_level: string;
  strong_areas: string[] | null;
  weak_areas: string[] | null;
  next_steps: string[] | null;
  last_updated: string | null;
};

const subjectClasses: Record<string, string> = {
  Physics: "bg-blue-500/10 text-blue-200 border-blue-600/40",
  Biology: "bg-emerald-500/10 text-emerald-200 border-emerald-600/40",
  Mathematics: "bg-violet-500/10 text-violet-200 border-violet-600/40",
  "Computer Science": "bg-orange-500/10 text-orange-200 border-orange-600/40",
  Chemistry: "bg-red-500/10 text-red-200 border-red-600/40",
};

const masteryClasses: Record<string, string> = {
  Strong: "bg-emerald-600/15 text-emerald-200",
  Proficient: "bg-sky-600/15 text-sky-200",
  Developing: "bg-amber-600/15 text-amber-200",
  Introduced: "bg-violet-600/15 text-violet-200",
  "In Progress": "bg-zinc-600/15 text-zinc-200",
};

const masteryScores: Record<string, number> = {
  Strong: 4,
  Proficient: 3,
  Developing: 2,
  Introduced: 1,
  "In Progress": 0,
};

export default function ConceptCard({
  concept,
}: {
  concept: ConceptRow;
}) {
  const [expanded, setExpanded] = useState(false);
  const score = masteryScores[concept.mastery_level] ?? 0;
  const progress = Math.round((score / 4) * 100);
  const subjectStyle = subjectClasses[concept.subject] ?? "bg-zinc-800/70 text-zinc-100 border-zinc-700/60";
  const masteryStyle = masteryClasses[concept.mastery_level] ?? "bg-zinc-600/15 text-zinc-200";
  const lastUpdated = concept.last_updated
    ? new Date(concept.last_updated).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Unknown";

  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/95 shadow-sm shadow-black/20">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-5 text-left"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${subjectStyle}`}>
                {concept.subject}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${masteryStyle}`}>
                {concept.mastery_level}
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white">{concept.concept}</h2>
          </div>
          <div className="flex min-w-[160px] flex-col gap-2 text-sm text-zinc-400">
            <span>Last updated {lastUpdated}</span>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-sky-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span>{progress}% progress</span>
          </div>
        </div>
      </button>
      {expanded ? (
        <div className="border-t border-zinc-800 bg-zinc-950/90 px-5 py-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="mb-2 text-xs uppercase tracking-[0.25em] text-zinc-500">
                Strong Areas
              </div>
              <div className="flex flex-wrap gap-2">
                {(concept.strong_areas ?? []).length > 0 ? (
                  (concept.strong_areas ?? []).map((item, index) => (
                    <span
                      key={`strong-${index}`}
                      className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-zinc-500">None</span>
                )}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs uppercase tracking-[0.25em] text-zinc-500">
                Weak Areas
              </div>
              <div className="flex flex-wrap gap-2">
                {(concept.weak_areas ?? []).length > 0 ? (
                  (concept.weak_areas ?? []).map((item, index) => (
                    <span
                      key={`weak-${index}`}
                      className="rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-200"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-zinc-500">None</span>
                )}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs uppercase tracking-[0.25em] text-zinc-500">
                Next Steps
              </div>
              <div className="flex flex-wrap gap-2">
                {(concept.next_steps ?? []).length > 0 ? (
                  (concept.next_steps ?? []).map((item, index) => (
                    <span
                      key={`next-${index}`}
                      className="rounded-full bg-sky-500/10 px-3 py-1 text-xs text-sky-200"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-zinc-500">None</span>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
