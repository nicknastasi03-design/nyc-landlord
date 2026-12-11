"use client";

import { BASE } from "@/lib/base";
import { useCallback, useEffect, useRef, useState } from "react";
import MotionShell from "@/components/MotionShell";
import {
  ArrowUpRight,
  Bug,
  Gavel,
  Loader2,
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
  feedsOk?: { litigation: boolean; bedbugs: boolean };
}

function failedFeeds(r: LandlordReport) {
  const out: string[] = [];
  if (r.feedsOk && !r.feedsOk.litigation) out.push("HPD court cases");
  if (r.feedsOk && !r.feedsOk.bedbugs) out.push("bedbug filings");
  return out;
}

export default function Home() {
  const [mode, setMode] = useState<"address" | "landlord">("address");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LandlordReport | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (val: string, searchMode: "address" | "landlord" = "address") => {
    const clean = val.trim();
    if (!clean) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setQuery(clean);
    setLoading(true);
    setError(null);
    try {
      const param = searchMode === "address" ? "address" : "landlord";
      const res = await fetch(`${BASE}/api/landlord?${param}=${encodeURIComponent(clean)}`, {
        signal: controller.signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lookup failed");
      setReport(json as LandlordReport);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Failed to load records");
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const addr = new URLSearchParams(window.location.search).get("address");
    if (!addr) return;
    const t = setTimeout(() => {
      setMode("address");
      runSearch(addr, "address");
    }, 0);
    return () => clearTimeout(t);
  }, [runSearch]);

  return (
    <div className="min-h-screen overflow-x-hidden">
      <MotionShell />
      <header className="sticky top-0 z-30 border-b border-[#dfd3c6] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="dk-display text-lg sm:text-xl font-bold text-[#231a16] whitespace-nowrap">LandlordCheck</span>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-widest text-[#b91c1c]">
              landlord.checkmyblock.me
            </span>
          </div>

          <nav className="flex shrink-0 items-center gap-2.5 sm:gap-3 text-xs font-medium text-[#665850]">
            <a href="https://www.checkmyblock.me" className="hover:underline">
              CheckMyBlock
            </a>
            <a href="https://rent.checkmyblock.me" className="hidden sm:inline hover:underline">
              RentCheck
            </a>
            <a href="https://park.checkmyblock.me" className="hidden sm:inline hover:underline">
              Parking
            </a>
            <a
              href="https://nycsubway.app"
              className="inline-flex items-center gap-1 font-semibold text-[#231a16] hover:underline"
            >
              <TrainFront className="h-3.5 w-3.5 text-[#b91c1c]" />
              Subway
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        <section className="grid gap-8 border-b border-[#dfd3c6] pb-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div className="space-y-3">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b91c1c]">
              NYC HPD Court &amp; Pest Dossier
            </div>
            <h1 data-reveal-text className="dk-display text-4xl font-semibold text-[#231a16] sm:text-5xl">
              <span className="line-mask">
                <span className="reveal-item">Check your landlord&apos;s</span>
              </span>
              <span className="line-mask">
                <span className="reveal-item">court &amp; bedbug history.</span>
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#665850]">
              Search any NYC apartment building or management LLC across HPD housing-court
              litigation and mandatory annual bedbug filings.
            </p>
          </div>

          <div className="space-y-3">
            <div className="inline-flex rounded-lg border border-[#dfd3c6] bg-white p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode("address")}
                className={`rounded-md px-3 py-1 font-semibold ${
                  mode === "address" ? "bg-[#231a16] text-white" : "text-[#665850]"
                }`}
              >
                Building Address
              </button>
              <button
                type="button"
                onClick={() => setMode("landlord")}
                className={`rounded-md px-3 py-1 font-semibold ${
                  mode === "landlord" ? "bg-[#231a16] text-white" : "text-[#665850]"
                }`}
              >
                Landlord / LLC
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(query, mode);
              }}
              className="flex items-center gap-2 rounded-xl border border-[#dfd3c6] bg-white p-1.5 shadow-sm"
            >
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#665850]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === "address"
                    ? "Enter NYC address (e.g. 725 Bergen St, Brooklyn)..."
                    : "Enter landlord / LLC name..."
                }
                className="w-full bg-transparent py-2 text-sm text-[#231a16] placeholder-[#8c7b71] outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                data-magnetic="0.28"
                className="shrink-0 rounded-lg bg-[#b91c1c] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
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
                  className="rounded-lg border border-[#dfd3c6] bg-white px-2.5 py-1 text-xs font-medium text-[#665850] hover:bg-[#efe6dc]"
                >
                  {p.replace(", Brooklyn, NY", " · BK")}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {report && failedFeeds(report).length > 0 && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
          >
            Some city data didn&apos;t load ({failedFeeds(report).join(", ")}). Try again in a minute.
          </div>
        )}

        {report && (
          <section aria-live="polite" aria-busy={loading} className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <div className="space-y-4">
              <div className="rounded-xl border border-[#dfd3c6] bg-white p-5">
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#665850]">
                  Subject
                </div>
                <h2 className="dk-display mt-1 text-2xl font-semibold text-[#231a16]">
                  {report.query}
                </h2>
                <div className="mt-4 grid grid-cols-2 divide-x divide-[#dfd3c6] border-t border-[#dfd3c6] pt-3">
                  <div className="pr-3">
                    <div className="font-mono text-[10px] uppercase text-[#665850]">Court Cases</div>
                    <div className="text-xl font-bold tabular-nums">{report.feedsOk?.litigation === false ? "n/a" : report.litigation.length}
                    </div>
                  </div>
                  {report.mode === "address" && (
                    <div className="pl-3">
                      <div className="font-mono text-[10px] uppercase text-[#665850]">Bedbug Filings</div>
                      <div className="text-xl font-bold tabular-nums">{report.feedsOk?.bedbugs === false ? "n/a" : report.bedbugs.length}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tenant-Friendliness Meter */}
                {report.feedsOk?.litigation !== false && report.feedsOk?.bedbugs !== false && (() => {
                  const infested = report.bedbugs.reduce((s, b) => s + b.infestedUnits, 0);
                  const score = Math.max(
                    1,
                    Math.min(10, 9.5 - report.litigation.length * 0.45 - infested * 0.8)
                  );
                  const pct = Math.round(score * 10);
                  return (
                    <div className="mt-4 border-t border-[#dfd3c6] pt-3 space-y-1.5">
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="text-[#665850]">LANDLORD SCORE</span>
                        <span className="font-bold text-[#231a16]">{score.toFixed(1)} / 10</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#efe6dc]">
                        <div
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            background: score >= 7.5 ? "#087f5b" : score >= 5 ? "#d97706" : "#b91c1c",
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {report.mode === "address" && (
                <div className="rounded-xl border border-[#dfd3c6] bg-white divide-y divide-[#dfd3c6] overflow-hidden">
                  <div className="flex items-center gap-2 bg-[#efe6dc]/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#231a16]">
                    <Bug className="h-3.5 w-3.5 text-[#b91c1c]" /> Annual Bedbug Filings
                  </div>
                  {report.feedsOk?.bedbugs === false ? (
                    <div className="p-4 text-xs text-[#665850]">Bedbug filings unavailable right now.</div>
                  ) : report.bedbugs.length === 0 ? (
                    <div className="p-4 text-xs text-[#665850]">No bedbug filings returned.</div>
                  ) : (
                    report.bedbugs.map((b) => (
                      <div key={b.id} className="p-4 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>Filed {b.filingDate}</span>
                          <span className="text-[#665850]">{b.totalUnits} units</span>
                        </div>
                        <div className="flex gap-3 font-mono text-[11px]">
                          <span className={b.infestedUnits > 0 ? "text-[#b91c1c] font-bold" : "text-emerald-700"}>
                            Infested: {b.infestedUnits}
                          </span>
                          <span className="text-[#665850]">Eradicated: {b.eradicatedUnits}</span>
                          <span className="text-[#665850]">Re-infested: {b.reinfestedUnits}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#dfd3c6] bg-white divide-y divide-[#dfd3c6] overflow-hidden self-start">
              <div className="flex items-center gap-2 bg-[#efe6dc]/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#231a16]">
                <Gavel className="h-3.5 w-3.5 text-[#b91c1c]" /> HPD Housing Court Litigation
              </div>
              {report.feedsOk?.litigation === false ? (
                <div className="p-6 text-center text-sm text-[#665850]">
                  Court records unavailable right now.
                </div>
              ) : report.litigation.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#665850]">
                  No HPD housing-court litigation records returned.
                </div>
              ) : (
                report.litigation.map((l) => (
                  <div key={l.id} className="p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#231a16]">
                        {l.caseType} · {l.status}
                      </span>
                      <span className="font-mono text-[11px] text-[#665850]">{l.openDate}</span>
                    </div>
                    <div className="text-[#665850]">
                      Respondent: <span className="font-semibold text-[#231a16]">{l.respondent}</span>
                    </div>
                    <div className="font-mono text-[11px] text-[#8c7b71]">
                      {l.address} {l.zip} {l.judgement ? `· Judgement: ${l.judgement}` : ""}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-[#dfd3c6] pt-6 text-xs text-[#665850]">
          <span>Built by Drevic — Need a custom web app or site?</span>
          <a
            href="https://drevic.com?ref=landlordcheck"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#b91c1c] hover:underline"
          >
            drevic.com
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </footer>
      </main>
    </div>
  );
}
