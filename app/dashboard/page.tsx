import Link from "next/link";
import { createClient } from "../../lib/supabase";
import ConceptCard from "./ConceptCard";

const masteryRank: Record<string, number> = {
  Strong: 4,
  Proficient: 3,
  Developing: 2,
  Introduced: 1,
  "In Progress": 0,
};

function formatPercentage(value: number) {
  return `${Math.round(value)}%`;
}

export default async function DashboardPage() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("concepts")
    .select(
      "subject, concept, mastery_level, weak_areas, strong_areas, next_steps, last_updated"
    )
    .order("last_updated", { ascending: false });

  const concepts = Array.isArray(data) ? data : [];

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-3xl border border-red-700 bg-zinc-900/95 p-8 text-red-200 shadow-xl shadow-black/20">
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-4">Unable to load concepts: {error.message}</p>
        </div>
      </div>
    );
  }

  const totalConcepts = concepts.length;
  const uniqueSubjects = new Set(concepts.map((item) => String(item.subject ?? "").trim())).size;
  const averageScore =
    totalConcepts > 0
      ?
          concepts.reduce((sum, item) => {
            const score = masteryRank[String(item.mastery_level ?? "")] ?? 0;
            return sum + score;
          }, 0) / totalConcepts
      : 0;
  const averagePercentage = (averageScore / 4) * 100;

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/95 p-5 shadow-xl shadow-black/20 sm:px-6 sm:py-5">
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
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/95 p-6 shadow-xl shadow-black/20">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-sky-300/70">Dashboard</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">Concept progress</h1>
            </div>
            <div className="flex flex-col gap-3 rounded-3xl bg-zinc-950/80 px-4 py-3 text-sm text-zinc-300 sm:flex-row sm:items-center sm:justify-between">
              <span>Updated live from Supabase</span>
              <Link
                href="/"
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
              >
                Go to chat to save progress
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/80 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-zinc-400">Total concepts</p>
              <p className="mt-3 text-3xl font-semibold text-white">{totalConcepts}</p>
            </div>
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/80 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-zinc-400">Unique subjects</p>
              <p className="mt-3 text-3xl font-semibold text-white">{uniqueSubjects}</p>
            </div>
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/80 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-zinc-400">Average mastery</p>
              <p className="mt-3 text-3xl font-semibold text-white">{formatPercentage(averagePercentage)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-5">
          {concepts.map((concept) => (
            <ConceptCard key={`${concept.subject}-${concept.concept}`} concept={concept} />
          ))}
        </div>
      </div>
    </div>
  );
}
