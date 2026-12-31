"use client";

import { BASE } from "@/lib/base";
import { steadyFetch } from "@/lib/load";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import GetHelp from "@/components/GetHelp";
import MotionShell from "@/components/MotionShell";
import ToolModel, { ToolLcd } from "@/components/ToolModel";
import { nice, niceAddress } from "@/lib/names";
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
  periodStart: string;
  periodEnd: string;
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
  /** All matching records. null if the count did not load. */
  litigationTotal?: number | null;
  bedbugsTotal?: number | null;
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

// The API returns at most this many rows of each kind.
const LIT_CAP = { address: 25, landlord: 35 };
const BUG_CAP = 10;

/** "2024-11" to "Nov 2024". */
function month(ym: string) {
  return new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

/** The city's address in readable capitals. A landlord search shows the name as it was typed. */
function subject(r: LandlordReport) {
  return r.mode === "address" ? niceAddress(r.query) : r.query;
}

/** The true total, or "25+" when the count is missing and the list is full. */
function total(count: number | null | undefined, shown: number, cap: number) {
  return count ?? (shown >= cap ? `${cap}+` : shown);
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
    abortRef.current?.abort();
    if (!clean) {
      setReport(null);
      setLoading(false);
      setError(searchMode === "address" ? "Type a building number and street, like 530 East 169 Street, Bronx." : "Type a landlord or LLC name.");
      return;
    }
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
      setReport(null); // never leave the last address's results under an error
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

  const litTotal = report ? total(report.litigationTotal, report.litigation.length, LIT_CAP[report.mode]) : 0;
  const bugTotal = report ? total(report.bedbugsTotal, report.bedbugs.length, BUG_CAP) : 0;
  const moreLit = report ? String(litTotal) !== String(report.litigation.length) : false;
  const moreBugs = report ? String(bugTotal) !== String(report.bedbugs.length) : false;

  return (
    <div className="min-h-screen overflow-x-hidden">
      <MotionShell />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        <section className="nn-hero">
          <div className="space-y-3">
            <div className="text-[0.8125rem] font-semibold text-[var(--c-accent)]">
              From city housing records (HPD)
            </div>
            <h1 data-reveal-text className="dk-display text-4xl font-semibold text-[var(--c-ink)] sm:text-5xl">
              <span className="line-mask">
                <span className="reveal-item">NYC landlord lookup:</span>
              </span>{" "}
              <span className="line-mask">
                <span className="reveal-item">court cases and bedbugs.</span>
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[var(--c-muted)]">
              Search a building address to see its HPD housing court cases and bedbug reports.
              Search a landlord or LLC name to see court cases. Eviction cases are not included.
            </p>
          </div>

          <ToolModel slug="landlord" />
          <div className="nn-deck">
            {loading ? (
              <ToolLcd value="Checking" note="Enter an address or an LLC" busy />
            ) : !report ? (
              <ToolLcd value="Which building?" note="Enter an address or an LLC" />
            ) : report.feedsOk?.litigation === false ? (
              <ToolLcd label={subject(report)} value="Not available" note="City records didn't load. Try again." />
            ) : (
              <ToolLcd label={subject(report)} value={litTotal} note="HPD case records found" />
            )}
            <div className="nn-ctl">
            <div className="nn-keys justify-self-start">
              <button
                type="button"
                onClick={() => setMode("address")}
                className={`nn-k ${
                  mode === "address" ? "is-on" : ""
                }`}
              >
                Building address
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
                    ? "e.g. 530 East 169 Street, Bronx"
                    : "Landlord or LLC name"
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
              {["530 East 169 Street, Bronx, NY", "1055 University Avenue, Bronx, NY"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setMode("address");
                    runSearch(p, "address");
                  }}
                  className="nn-k"
                >
                  {p.replace(", Bronx, NY", " · BX")}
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
                  {subject(report)}
                </h2>
                <div className="mt-4 grid grid-cols-2 divide-x divide-[var(--c-border)] border-t border-[var(--c-border)] pt-3">
                  <div className="pr-3">
                    <div className="text-[0.8125rem] text-[var(--c-muted)]">Court cases</div>
                    <div className="text-xl font-bold tabular-nums">{report.feedsOk?.litigation === false ? "n/a" : litTotal}
                    </div>
                  </div>
                  {report.mode === "address" && (
                    <div className="pl-3">
                      <div className="text-[0.8125rem] text-[var(--c-muted)]">Bedbug filings</div>
                      <div className="text-xl font-bold tabular-nums">{report.feedsOk?.bedbugs === false ? "n/a" : bugTotal}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {report.mode === "address" && (
                <div className="nn-sheet divide-y divide-[var(--c-border)]">
                  <div className="flex items-center gap-2 bg-[var(--c-surface-2)]/60 px-4 py-2.5 text-[0.8125rem] font-semibold text-[var(--c-ink)]">
                    <Bug className="h-3.5 w-3.5 text-[var(--c-accent)]" /> Annual bedbug filings{moreBugs ? ` (latest ${report.bedbugs.length})` : ""}
                  </div>
                  {report.feedsOk?.bedbugs === false ? (
                    <div className="p-4 text-xs text-[var(--c-muted)]">Bedbug filings unavailable right now.</div>
                  ) : report.bedbugs.length === 0 ? (
                    <div className="p-4 text-xs text-[var(--c-muted)]">No bedbug filings found.</div>
                  ) : (
                    report.bedbugs.map((b) => (
                      <div key={b.id} className="p-4 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>Filed {b.filingDate}</span>
                          <span className="text-[var(--c-muted)]">{b.totalUnits} units</span>
                        </div>
                        {b.periodStart && b.periodEnd && (
                          <div className="text-[var(--c-muted)]">Covers {month(b.periodStart)} to {month(b.periodEnd)}</div>
                        )}
                        <div className="flex flex-wrap gap-x-3 text-[0.8125rem]">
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
                <Gavel className="h-3.5 w-3.5 text-[var(--c-accent)]" /> HPD housing court litigation{moreLit ? ` (latest ${report.litigation.length} of ${litTotal})` : ""}
              </div>
              {report.feedsOk?.litigation === false ? (
                <div className="p-4 text-xs text-[var(--c-muted)]">
                  Court records unavailable right now.
                </div>
              ) : report.litigation.length === 0 ? (
                <div className="p-4 text-xs text-[var(--c-muted)]">
                  No HPD court cases found.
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
                      Respondent: <span className="font-semibold text-[var(--c-ink)]">{nice(l.respondent)}</span>
                    </div>
                    <div className="text-[0.8125rem] text-[var(--c-subtle)]">
                      {nice(l.address)} {l.zip} {l.judgement ? `· Judgement: ${l.judgement}` : ""}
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
