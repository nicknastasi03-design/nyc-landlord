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

/** "2026-11-20" to "Nov 20, 2026". */
function day(ymd: string) {
  return ymd ? new Date(`${ymd.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
}

const EXAMPLES = ["530 East 169 Street, Bronx", "1055 University Avenue, Bronx"];

/** The city's address in readable capitals. A landlord search shows the name as it was typed. */
function subject(r: LandlordReport) {
  return r.mode === "address" ? niceAddress(r.query) : r.query;
}

/** The true total, or "25+" when the count is missing and the list is full. */
function total(count: number | null | undefined, shown: number, cap: number) {
  return count ?? (shown >= cap ? `${cap}+` : shown);
}

declare global {
  interface Window {
    /** public/share.js, copied from nycnow/shared/share.js. */
    NYCShare?: {
      open(card: {
        tool: string; title: string; big: string; unit: string; notes: string[]; date: string; source: string;
        url: string; short: string; text: string; file: string; pic: string;
      }): void;
    };
  }
}

/** A name search with no match isn't worth a card: anything could have been typed. */
function canShare(r: LandlordReport) {
  return typeof window !== "undefined" && !!window.NYCShare && r.feedsOk?.litigation !== false && (r.mode === "address" || r.litigation.length > 0);
}

function shareReport(r: LandlordReport, cases: number | string, filings: number | string) {
  const name = r.mode === "address" ? subject(r).replace(/,\s*(NY|New York)(,\s*USA)?$/i, "") : `“${r.query}”`;
  const one = String(cases) === "1";
  const unit = r.mode === "address" ? `HPD housing court ${one ? "case" : "cases"} on record` : `HPD housing court ${one ? "case names" : "cases name"} this owner or a similar one`;
  const notes: string[] = [];
  // The open count is only true when every case is in the list.
  const open = r.litigation.filter((l) => !/CLOSED/i.test(l.status)).length;
  if (r.litigation.length > 0 && String(cases) === String(r.litigation.length)) notes.push(open ? `${open} not marked closed.` : "All marked closed.");
  if (r.mode === "address" && r.feedsOk?.bedbugs !== false) notes.push(`${filings} yearly bedbug ${String(filings) === "1" ? "filing" : "filings"}. Owners must file even with no bedbugs.`);
  if (r.mode === "landlord") notes.push("A name can match more than one owner.");
  notes.push(r.litigation.length ? "A case on record isn't proof of wrongdoing. Eviction cases aren't included." : "No case on record doesn't mean there were no problems. Eviction cases aren't included.");
  window.NYCShare?.open({
    tool: "Landlord Lookup",
    title: name,
    big: typeof cases === "number" ? cases.toLocaleString("en-US") : cases,
    unit,
    notes,
    date: `Checked ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" })}`,
    source: "Source: HPD, NYC Open Data",
    short: "nycnow.app/landlord",
    url: `https://nycnow.app/landlord?ref=share&${r.mode}=${encodeURIComponent(r.query)}`,
    text: `${name}: ${cases} ${unit}.`,
    file: `landlord-lookup-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`,
    pic: `${BASE}/caps/landlord-free.webp?v=3`,
  });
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
    const asked = new URLSearchParams(window.location.search);
    const kind = asked.get("address") ? "address" : "landlord";
    const val = asked.get(kind);
    if (!val) return;
    const t = setTimeout(() => {
      setMode(kind);
      runSearch(val, kind);
    }, 0);
    return () => clearTimeout(t);
  }, [runSearch]);

  const litTotal = report ? total(report.litigationTotal, report.litigation.length, LIT_CAP[report.mode]) : 0;
  const bugTotal = report ? total(report.bedbugsTotal, report.bedbugs.length, BUG_CAP) : 0;
  const moreLit = report ? String(litTotal) !== String(report.litigation.length) : false;
  const moreBugs = report ? String(bugTotal) !== String(report.bedbugs.length) : false;

  const asking = mode === "address" ? "Which building?" : "Which landlord?";

  return (
    <div className="min-h-screen">
      <MotionShell />
      <main className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <section className="nn-hero">
          <div>
            <h1>NYC landlord lookup: court cases and bedbugs.</h1>
            <p>
              Search a building address to see its HPD housing court cases and bedbug reports.
              Search a landlord or LLC name to see court cases. Eviction cases are not included.
            </p>
          </div>

          <ToolModel slug="landlord" />
          <div className="nn-deck">
            {loading ? (
              <ToolLcd value="Checking" note="Reading city housing records" busy />
            ) : error ? (
              <ToolLcd value={query.trim() ? "No answer." : asking} note={error} />
            ) : !report ? (
              <ToolLcd value={asking} note="Enter an address or an LLC" />
            ) : report.feedsOk?.litigation === false ? (
              <ToolLcd label={subject(report)} value="Not available" note="City records didn't load. Try again." />
            ) : (
              <ToolLcd label={subject(report)} value={litTotal} note={String(litTotal) === "1" ? "HPD case record found" : "HPD case records found"} />
            )}
            <div className="nn-ctl">
              <div className="nn-keys" role="group" aria-label="Search by">
                {([["address", "Building address"], ["landlord", "Landlord / LLC"]] as const).map(([m, name]) => (
                  <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className="nn-k">
                    {name}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSearch(query, mode);
                }}
                className="nn-field"
              >
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={mode === "address" ? "Your street address" : "Landlord or LLC name"}
                  aria-label={mode === "address" ? "Building address" : "Landlord or LLC name"}
                  autoComplete={mode === "address" ? "street-address" : "off"}
                  enterKeyHint="search"
                />
                <button type="submit" disabled={loading} className="nn-key">
                  Search
                </button>
              </form>
              <p role="alert" className="sr-only">{error}</p>

              <p className="nn-label">Or try one of these</p>
              <div className="nn-keys is-list" role="group" aria-label="Example addresses">
                {EXAMPLES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setMode("address");
                      runSearch(p, "address");
                    }}
                    aria-pressed={mode === "address" && query === p}
                    className="nn-k"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {report && failedFeeds(report).length > 0 && (
          <div
            role="status"
            className="nn-note mb-8 bg-[var(--c-warn-soft)] p-4 text-base text-[var(--c-warn)]"
          >
            Some city data didn&apos;t load ({failedFeeds(report).join(", ")}). Try again in a minute.
          </div>
        )}

        {report && (
          <section aria-live="polite" aria-busy={loading} className="nn-sheet">
            <h2 className="dk-display text-[2rem] break-words">{subject(report)}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-5 lg:max-w-2xl">
              <div className="border-t border-[var(--c-border)] py-3">
                <dt className="text-[0.875rem] text-[var(--c-muted)]">Court cases</dt>
                <dd className="text-[2.5rem] leading-tight font-extrabold tabular-nums [font-stretch:80%]">
                  {report.feedsOk?.litigation === false ? "n/a" : litTotal}
                </dd>
              </div>
              {report.mode === "address" && (
                <div className="border-t border-[var(--c-border)] py-3">
                  <dt className="text-[0.875rem] text-[var(--c-muted)]">Bedbug filings</dt>
                  <dd className="text-[2.5rem] leading-tight font-extrabold tabular-nums [font-stretch:80%]">
                    {report.feedsOk?.bedbugs === false ? "n/a" : bugTotal}
                  </dd>
                </div>
              )}
            </dl>
            {canShare(report) && (
              <button type="button" className="nn-key mt-4 min-h-[52px] w-full rounded-xl px-6 sm:w-auto" onClick={() => shareReport(report, litTotal, bugTotal)}>
                Share this result
              </button>
            )}

            <div className={`mt-6 grid gap-10 ${report.mode === "address" ? "lg:grid-cols-[1fr_1.5fr] lg:gap-12" : ""}`}>
              {report.mode === "address" && (
                <div className="min-w-0">
                  <h3 className="border-b-2 border-[var(--c-ink)] pb-2 text-[1.5rem] leading-tight">Annual bedbug filings</h3>
                  {moreBugs && <p className="pt-2 text-[0.875rem] text-[var(--c-muted)]">Latest {report.bedbugs.length}</p>}
                  {report.feedsOk?.bedbugs === false ? (
                    <p className="py-4 text-base">Bedbug filings unavailable right now.</p>
                  ) : report.bedbugs.length === 0 ? (
                    <p className="py-4 text-base">No bedbug filings found.</p>
                  ) : (
                    <ul className="divide-y divide-[var(--c-border)]">
                      {report.bedbugs.map((b) => (
                        <li key={b.id} className="py-4">
                          <p className="flex items-baseline justify-between gap-3">
                            <span className="text-[1.25rem] leading-snug font-extrabold [font-stretch:82%]">Filed {day(b.filingDate)}</span>
                            <span className="shrink-0 text-[0.9375rem] text-[var(--c-muted)]">{b.totalUnits} units</span>
                          </p>
                          {b.periodStart && b.periodEnd && (
                            <p className="text-[0.875rem] text-[var(--c-muted)]">Covers {month(b.periodStart)} to {month(b.periodEnd)}</p>
                          )}
                          <p className="mt-1.5 flex flex-wrap gap-x-5 text-[0.9375rem] tabular-nums">
                            <span className={b.infestedUnits > 0 ? "font-extrabold text-[var(--c-bad)]" : "font-semibold"}>
                              Infested: {b.infestedUnits}
                            </span>
                            <span>Eradicated: {b.eradicatedUnits}</span>
                            <span>Re-infested: {b.reinfestedUnits}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="min-w-0">
                <h3 className="border-b-2 border-[var(--c-ink)] pb-2 text-[1.5rem] leading-tight">HPD housing court litigation</h3>
                {moreLit && <p className="pt-2 text-[0.875rem] text-[var(--c-muted)]">Latest {report.litigation.length} of {litTotal}</p>}
                {report.feedsOk?.litigation === false ? (
                  <p className="py-4 text-base">Court records unavailable right now.</p>
                ) : report.litigation.length === 0 ? (
                  <p className="py-4 text-base">No HPD court cases found.</p>
                ) : (
                  <ul className="divide-y divide-[var(--c-border)]">
                    {report.litigation.map((l) => (
                      <li key={l.id} className="py-4">
                        <p className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
                          <span className="font-semibold text-[var(--c-muted)] tabular-nums">{day(l.openDate)}</span>
                          <span className={/CLOSED/i.test(l.status) ? "text-[var(--c-muted)]" : "font-extrabold"}>{nice(l.status)}</span>
                        </p>
                        <p className="mt-0.5 text-[1.25rem] leading-snug font-extrabold [font-stretch:82%]">{l.caseType}</p>
                        <p className="mt-1.5 text-[0.9375rem] leading-normal break-words">
                          <span className="text-[var(--c-muted)]">Respondent: </span>
                          <span className="font-semibold">{nice(l.respondent.replace(/,(?=\S)/g, ", "))}</span>
                        </p>
                        <p className="text-[0.875rem] leading-normal text-[var(--c-muted)]">
                          {nice(l.address)} {l.zip}
                          {l.judgement ? <span className="block">Judgement: {nice(l.judgement)}</span> : null}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}

        {report && (
          <p className="mt-8 text-sm leading-relaxed text-[var(--c-muted)]">
            Live here and repairs aren&apos;t getting done?{" "}
            <a
              href={`https://nycnow.app/repairs${report.mode === "address" ? `#at=${encodeURIComponent(subject(report))}` : ""}`}
              className="font-semibold text-[var(--c-ink)] underline underline-offset-4"
            >
              Start a repair file
            </a>{" "}
            with your photos and texts, and get a letter to send.
          </p>
        )}

        <GetHelp {...tenantHelp(report)} />

        {children}


        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-6 text-[0.875rem] text-[var(--c-muted)]">
          <span>Built by Drevic. Need a custom web app or site?</span>
          <a
            href="https://drevic.com?ref=landlordcheck"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-[var(--c-accent)] hover:underline"
          >
            drevic.com
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </footer>
      </main>
    </div>
  );
}
