"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Bug,
  Gavel,
  Loader2,
  MapPin,
  Search,
  TrainFront,
} from "lucide-react";

interface LitigationRow {
  id: string;
  caseType: string;
  status: string;
  openDate: string;
  judgement: string;
  respondent: string;
  address: string;
  zip: string;
}

interface BedbugRow {
  id: string;
  filingDate: string;
  totalUnits: number;
  infestedUnits: number;
  eradicatedUnits: number;
  reinfestedUnits: number;
}

interface LandlordReport {
  mode: "address" | "landlord";
  query: string;
  bin?: string | null;
  litigation: LitigationRow[];
  bedbugs: BedbugRow[];
}

export default function Home() {
  const [mode, setMode] = useState<"address" | "landlord">("address");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LandlordReport | null>(null);

  async function runSearch(val: string, searchMode = mode) {
    const clean = val.trim();
    if (!clean) return;
    setQuery(clean);
    setLoading(true);
    setError(null);
    try {
      const param = searchMode === "address" ? "address" : "landlord";
      const res = await fetch(`/api/landlord?${param}=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lookup failed");
      setReport(json as LandlordReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load records");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-400 text-slate-950">
              <Gavel className="h-4 w-4" />
            </div>
            <div>
              <span className="font-semibold tracking-tight text-white">LandlordCheck</span>
              <span className="ml-1.5 rounded bg-rose-400/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                landlord.checkmyblock.me
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 text-xs">
            <a
              href="https://www.checkmyblock.me"
              className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-slate-600"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">CheckMyBlock</span>
            </a>
            <a
              href="https://rent.checkmyblock.me"
              className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-slate-600"
            >
              RentCheck
            </a>
            <a
              href="https://park.checkmyblock.me"
              className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-slate-600"
            >
              Parking
            </a>
            <a
              href="https://nycsubway.app"
              className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300 hover:border-slate-600"
            >
              <TrainFront className="h-3.5 w-3.5 text-sky-400" />
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-10 space-y-6">
        <section className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Check your <span className="text-rose-400">landlord&apos;s court &amp; bedbug</span> history.
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Search any NYC apartment building or management company LLC across HPD housing-court
            litigation and mandatory annual bedbug filings.
          </p>

          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode("address")}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                mode === "address" ? "bg-slate-800 text-white" : "text-slate-400"
              }`}
            >
              By Building Address
            </button>
            <button
              type="button"
              onClick={() => setMode("landlord")}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                mode === "landlord" ? "bg-slate-800 text-white" : "text-slate-400"
              }`}
            >
              By Landlord / LLC Name
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === "address"
                    ? "Enter NYC address (e.g. 725 Bergen St, Brooklyn)..."
                    : "Enter landlord / management LLC name..."
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-rose-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-rose-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-rose-300 disabled:opacity-60"
            >
              {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : "Search Records"}
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {["725 Bergen St, Brooklyn, NY", "200 Eastern Pkwy, Brooklyn, NY"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setMode("address");
                  runSearch(p, "address");
                }}
                className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300 hover:border-rose-400/50"
              >
                {p.replace(", Brooklyn, NY", " · BK")}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {report && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
              <div className="text-xs text-slate-400">Results for</div>
              <h2 className="text-xl font-bold text-white">{report.query}</h2>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-200">
                  Housing Court Cases: <strong>{report.litigation.length}</strong>
                </span>
                {report.mode === "address" && (
                  <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-200">
                    Bedbug Filings: <strong>{report.bedbugs.length}</strong>
                  </span>
                )}
              </div>
            </div>

            {report.mode === "address" && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Bug className="h-4 w-4 text-rose-400" /> Annual Bedbug Filings
                </h3>
                {report.bedbugs.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
                    No bedbug filings returned for this building.
                  </div>
                ) : (
                  report.bedbugs.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">Filed {b.filingDate}</span>
                        <span className="ml-2 text-slate-400">({b.totalUnits} units)</span>
                      </div>
                      <div className="flex gap-3">
                        <span className={b.infestedUnits > 0 ? "text-rose-400 font-semibold" : "text-emerald-400"}>
                          Infested: {b.infestedUnits}
                        </span>
                        <span className="text-slate-300">Eradicated: {b.eradicatedUnits}</span>
                        <span className="text-slate-400">Re-infested: {b.reinfestedUnits}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Gavel className="h-4 w-4 text-amber-400" /> HPD Housing Court Litigation
              </h3>
              {report.litigation.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
                  No HPD housing-court litigation records returned.
                </div>
              ) : (
                report.litigation.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {l.caseType} • {l.status}
                      </span>
                      <span className="text-slate-500">{l.openDate}</span>
                    </div>
                    <div className="text-slate-300">
                      Respondent: <span className="font-medium text-white">{l.respondent}</span>
                    </div>
                    <div className="text-slate-400">
                      {l.address} {l.zip} {l.judgement ? `• Judgement: ${l.judgement}` : ""}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
