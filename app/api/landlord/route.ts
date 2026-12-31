import { NextRequest, NextResponse } from "next/server";
import { pickAddress, outsideNyc, NO_ADDRESS, OUTSIDE_NYC } from "@/lib/address";

export const maxDuration = 30;

const HPD_LIT_URL = "https://data.cityofnewyork.us/resource/59kj-x8nc.json";
const BEDBUG_URL = "https://data.cityofnewyork.us/resource/wz6d-d3jb.json";

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "NYCLandlordCheck/1.0" },
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** The city's records hold a few impossible future dates. Show those as unknown. */
function pastDay(d?: string): string {
  const day = (d || "").slice(0, 10);
  return day > new Date().toISOString().slice(0, 10) ? "" : day;
}

/** How many rows match in total. The lists below only hold the latest few. */
async function countRows(url: string, where: string): Promise<number | null> {
  try {
    const rows = await fetchJson<Array<{ count?: string }>>(
      `${url}?$select=${encodeURIComponent("count(*)")}&$where=${encodeURIComponent(where)}`
    );
    return rows[0]?.count === undefined ? null : Number(rows[0].count);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const address = sp.get("address")?.trim();
  const landlord = sp.get("landlord")?.trim();

  if (!address && !landlord) {
    return NextResponse.json({ error: "Provide an address or landlord name." }, { status: 400 });
  }

  try {
    if (landlord) {
      const name = landlord.replace(/[%_]/g, " ").replace(/\s+/g, " ").trim(); // % and _ match anything in the city's search
      if (name.replace(/[^\p{L}\p{N}]/gu, "").length < 3) {
        return NextResponse.json({ error: "Enter at least three letters of the landlord or company name." }, { status: 400 });
      }
      const safe = name.replace(/'/g, "''").toUpperCase();
      const where = `upper(respondent) like '%${safe}%'`;
      const litUrl = `${HPD_LIT_URL}?$where=${encodeURIComponent(where)}&$order=${encodeURIComponent("caseopendate DESC NULL LAST")}&$limit=35`;
      const [rows, litigationTotal] = await Promise.all([
        fetchJson<Array<Record<string, string>>>(litUrl),
        countRows(HPD_LIT_URL, where),
      ]);
      return NextResponse.json({
        mode: "landlord",
        query: landlord,
        litigation: rows.map((r, i) => ({
          id: r.litigationid || `lit-${i}`,
          caseType: r.casetype || "Housing case",
          status: r.casestatus || "Unknown",
          openDate: pastDay(r.caseopendate),
          judgement: r.casejudgement || "",
          respondent: r.respondent || landlord,
          address: [r.housenumber, r.streetname].filter(Boolean).join(" "),
          zip: r.zip || "",
        })).sort((a, b) => b.openDate.localeCompare(a.openDate)),
        litigationTotal,
        bedbugs: [],
        bedbugsTotal: null,
        feedsOk: { litigation: true, bedbugs: true },
      });
    }

    if (outsideNyc(address!)) {
      return NextResponse.json({ error: OUTSIDE_NYC }, { status: 404 });
    }

    const geo = await fetchJson<{
      features?: Array<{
        properties?: {
          label?: string;
          housenumber?: string;
          street?: string;
          postalcode?: string;
          addendum?: { pad?: { bbl?: string; bin?: string } };
        };
      }>;
    }>(`https://geosearch.planninglabs.nyc/v2/search?text=${encodeURIComponent(address!)}&size=10`);

    const feat = pickAddress(address!, geo.features);
    if (!feat?.properties?.label) {
      return NextResponse.json({ error: NO_ADDRESS }, { status: 404 });
    }

    const bin = feat.properties.addendum?.pad?.bin;
    const bbl = feat.properties.addendum?.pad?.bbl;

    // Without a real building number (or with a placeholder like 2000000) we would show other buildings' records as this one's.
    if (!bin || !bbl || /^[1-5]0{6}$/.test(bin)) {
      return NextResponse.json({ error: NO_ADDRESS }, { status: 404 });
    }
    const litWhere = `bin='${bin}'`;
    const bugWhere = `bbl='${bbl}'`;

    const [litRes, bugRes, litCount, bugCount] = await Promise.allSettled([
      fetchJson<Array<Record<string, string>>>(
        `${HPD_LIT_URL}?$where=${encodeURIComponent(litWhere)}&$order=${encodeURIComponent(
          "caseopendate DESC NULL LAST"
        )}&$limit=25`
      ),
      fetchJson<Array<Record<string, string>>>(
        `${BEDBUG_URL}?$where=${encodeURIComponent(bugWhere)}&$order=${encodeURIComponent(
          "filing_date DESC"
        )}&$limit=10`
      ),
      countRows(HPD_LIT_URL, litWhere),
      countRows(BEDBUG_URL, bugWhere),
    ]);
    const litigationTotal = litCount.status === "fulfilled" ? litCount.value : null;
    const bedbugsTotal = bugCount.status === "fulfilled" ? bugCount.value : null;

    const litigation =
      litRes.status === "fulfilled"
        ? litRes.value.map((r, i) => ({
            id: r.litigationid || `lit-${i}`,
            caseType: r.casetype || "Housing case",
            status: r.casestatus || "Unknown",
            openDate: pastDay(r.caseopendate),
            judgement: r.casejudgement || "",
            respondent: r.respondent || "Owner / management",
            address: [r.housenumber, r.streetname].filter(Boolean).join(" "),
            zip: r.zip || "",
          }))
        : [];

    const bedbugs =
      bugRes.status === "fulfilled"
        ? bugRes.value.map((b, i) => ({
            id: `${b.building_id || i}-${b.filing_date}`,
            filingDate: (b.filing_date || "").slice(0, 10),
            periodStart: (b.filing_period_start_date || "").slice(0, 7),
            periodEnd: (b.filling_period_end_date || "").slice(0, 7), // the city spells it "filling"
            totalUnits: Number(b.of_dwelling_units || 0),
            infestedUnits: Number(b.infested_dwelling_unit_count || 0),
            eradicatedUnits: Number(b.eradicated_unit_count || 0),
            reinfestedUnits: Number(b.re_infested_dwelling_unit || 0),
          }))
        : [];

    const feedsOk = {
      litigation: litRes.status === "fulfilled",
      bedbugs: bugRes.status === "fulfilled",
    };
    // Never let the CDN cache a response where a feed failed.
    const allOk = feedsOk.litigation && feedsOk.bedbugs && litigationTotal !== null && bedbugsTotal !== null;

    return NextResponse.json(
      {
        mode: "address",
        query: feat.properties.label,
        bin,
        litigation,
        litigationTotal,
        bedbugs,
        bedbugsTotal,
        feedsOk,
      },
      {
        headers: {
          "Cache-Control": allOk
            ? "public, s-maxage=3600, stale-while-revalidate=7200"
            : "no-store",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}
