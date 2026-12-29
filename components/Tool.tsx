"use client";

import { BASE } from "@/lib/base";
import { steadyFetch } from "@/lib/load";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import GetHelp from "@/components/GetHelp";
import MotionShell from "@/components/MotionShell";
import ToolModel, { ToolLcd } from "@/components/ToolModel";
import {
  ArrowUpRight,
  Bug,
  Gavel,
  Loader2,
  Search,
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

/** Open city cases on this building hint at what a tenant there may need. */
function tenantHelp(r: LandlordReport | null): { situation?: string; why?: string } {
  const open = (r?.litigation ?? []).filter((l) => !/CLOSED/i.test(l.status));
  if (open.some((l) => /HARR?ASS?MENT/i.test(l.caseType)))
    return { situation: "harassment", why: "There's an open tenant harassment case here. If it's happening to you, start with these." };
  if (open.some((l) => /HEAT/i.test(l.caseType)))
    return { situation: "repairs", why: "There's an open heat and hot water case here. If you're without either, start with these." };
  return { situation: "repairs" };
}

function failedFeeds(r: LandlordReport) {
  const out: string[] = [];
  if (r.feedsOk && !r.feedsOk.litigation) out.push("HPD court cases");
  if (r.feedsOk && !r.feedsOk.bedbugs) out.push("bedbug filings");
  return out;
}

export default function Tool({ children }: { children?: ReactNode }) {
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
      const res = await steadyFetch(`${BASE}/api/landlord?${param}=${encodeURIComponent(clean)}`, {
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
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        <section className="nn-hero">
          <div className="space-y-3">
            <div className="text-[0.8125rem] font-semibold text-[var(--c-accent)]">
              NYC HPD Court &amp; Pest Dossier
            </div>
            <h1 data-reveal-text className="dk-display text-4xl font-semibold text-[var(--c-ink)] sm:text-5xl">
              <span className="line-mask">
                <span className="reveal-item">Check your landlord&apos;s</span>
              </span>{" "}
              <span className="line-mask">
                <span className="reveal-item">court &amp; bedbug history.</span>
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[var(--c-muted)]">
              Search any NYC apartment building or management LLC across HPD housing-court
              litigation and mandatory annual bedbug filings.
            </p>
          </div>

          <ToolModel slug="landlord" />
          <div className="nn-deck">
            <ToolLcd label={report?.query} value={report && report.feedsOk?.litigation !== false ? report.litigation.length : undefined} note={report && report.feedsOk?.litigation !== false ? "housing court cases found" : loading ? "Reading HPD records" : "Enter an address or an LLC"} busy={loading} />
            <div className="nn-ctl">
            <div className="nn-keys justify-self-start">
              <button
                type="button"
                onClick={() => setMode("address")}
                className={`nn-k ${
                  mode === "address" ? "is-on" : ""
                }`}
              >
                Building Address
              </button>
              <button
                type="button"
                onClick={() => setMode("landlord")}
                className={`nn-k ${
                  mode === "landlord" ? "is-on" : ""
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
              className="nn-field"
            >
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-[var(--c-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === "address"
                    ? "Enter NYC address (e.g. 725 Bergen St, Brooklyn)..."
                    : "Enter landlord / LLC name..."
                }
                className="w-full bg-transparent py-2 text-sm text-[var(--c-ink)] placeholder-[var(--c-subtle)] outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                data-magnetic="0.28"
                className="shrink-0 rounded-lg nn-key px-4 py-2 text-[0.8125rem] font-semibold text-[var(--c-surface)] hover:opacity-90 disabled:opacity-60"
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
                  className="nn-k"
                >
                  {p.replace(", Brooklyn, NY", " · BK")}
                </button>
              ))}
            </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="nn-note mt-6 bg-[var(--c-bad-soft)] p-4 text-sm text-[var(--c-bad)]">
            {error}
          </div>
        )}

        {report && failedFeeds(report).length > 0 && (
          <div
            role="status"
            className="nn-note mt-6 bg-[var(--c-warn-soft)] p-4 text-sm text-[var(--c-warn)]"
          >
            Some city data didn&apos;t load ({failedFeeds(report).join(", ")}). Try again in a minute.
          </div>
        )}

        {report && (
          <section aria-live="polite" aria-busy={loading} className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <div className="space-y-4">
              <div className="nn-sheet">
                <div className="text-[0.8125rem] text-[var(--c-muted)]">
                  Subject
                </div>
                <h2 className="dk-display mt-1 text-2xl font-semibold text-[var(--c-ink)]">
                  {report.query}
                </h2>
                <div className="mt-4 grid grid-cols-2 divide-x divide-[var(--c-border)] border-t border-[var(--c-border)] pt-3">
                  <div className="pr-3">
                    <div className="text-[0.8125rem] text-[var(--c-muted)]">Court Cases</div>
                    <div className="text-xl font-bold tabular-nums">{report.feedsOk?.litigation === false ? "n/a" : report.litigation.length}
                    </div>
                  </div>
                  {report.mode === "address" && (
                    <div className="pl-3">
                      <div className="text-[0.8125rem] text-[var(--c-muted)]">Bedbug Filings</div>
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
                    <div className="mt-4 border-t border-[var(--c-border)] pt-3 space-y-1.5">
                      <div className="flex justify-between text-[0.8125rem]">
                        <span className="text-[var(--c-muted)]">Landlord score</span>
                        <span className="font-bold text-[var(--c-ink)]">{score.toFixed(1)} / 10</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--c-surface-2)]">
                        <div
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            background: score >= 7.5 ? "var(--c-mint)" : score >= 5 ? "#c98a1b" : "var(--c-bad)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {report.mode === "address" && (
                <div className="nn-sheet divide-y divide-[var(--c-border)]">
                  <div className="flex items-center gap-2 bg-[var(--c-surface-2)]/60 px-4 py-2.5 text-[0.8125rem] font-semibold text-[var(--c-ink)]">
                    <Bug className="h-3.5 w-3.5 text-[var(--c-accent)]" /> Annual Bedbug Filings
                  </div>
                  {report.feedsOk?.bedbugs === false ? (
                    <div className="p-4 text-xs text-[var(--c-muted)]">Bedbug filings unavailable right now.</div>
                  ) : report.bedbugs.length === 0 ? (
                    <div className="p-4 text-xs text-[var(--c-muted)]">No bedbug filings returned.</div>
                  ) : (
                    report.bedbugs.map((b) => (
                      <div key={b.id} className="p-4 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>Filed {b.filingDate}</span>
                          <span className="text-[var(--c-muted)]">{b.totalUnits} units</span>
                        </div>
                        <div className="flex gap-3 text-[0.8125rem]">
                          <span className={b.infestedUnits > 0 ? "text-[var(--c-bad)] font-bold" : "text-[var(--c-ok)]"}>
                            Infested: {b.infestedUnits}
                          </span>
                          <span className="text-[var(--c-muted)]">Eradicated: {b.eradicatedUnits}</span>
                          <span className="text-[var(--c-muted)]">Re-infested: {b.reinfestedUnits}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="nn-sheet divide-y divide-[var(--c-border)] self-start">
              <div className="flex items-center gap-2 bg-[var(--c-surface-2)]/60 px-4 py-2.5 text-[0.8125rem] font-semibold text-[var(--c-ink)]">
                <Gavel className="h-3.5 w-3.5 text-[var(--c-accent)]" /> HPD Housing Court Litigation
              </div>
              {report.feedsOk?.litigation === false ? (
                <div className="p-6 text-center text-sm text-[var(--c-muted)]">
                  Court records unavailable right now.
                </div>
              ) : report.litigation.length === 0 ? (
                <div className="p-6 text-center text-sm text-[var(--c-muted)]">
                  No HPD housing-court litigation records returned.
                </div>
              ) : (
                report.litigation.map((l) => (
                  <div key={l.id} className="p-4 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--c-ink)]">
                        {l.caseType} · {l.status}
                      </span>
                      <span className="text-[0.8125rem] text-[var(--c-muted)]">{l.openDate}</span>
                    </div>
                    <div className="text-[var(--c-muted)]">
                      Respondent: <span className="font-semibold text-[var(--c-ink)]">{l.respondent}</span>
                    </div>
                    <div className="text-[0.8125rem] text-[var(--c-subtle)]">
                      {l.address} {l.zip} {l.judgement ? `· Judgement: ${l.judgement}` : ""}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        <GetHelp {...tenantHelp(report)} />

        {children}


        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-6 text-xs text-[var(--c-muted)]">
          <span>Built by Drevic. Need a custom web app or site?</span>
          <a
            href="https://drevic.com?ref=landlordcheck"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[var(--c-accent)] hover:underline"
          >
            drevic.com
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </footer>
      </main>
    </div>
  );
}
