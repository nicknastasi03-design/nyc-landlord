import { NextRequest, NextResponse } from "next/server";
import { pickAddress, NO_ADDRESS } from "@/lib/address";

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

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const address = sp.get("address")?.trim();
  const landlord = sp.get("landlord")?.trim();

  if (!address && !landlord) {
    return NextResponse.json({ error: "Provide an address or landlord name." }, { status: 400 });
  }

  try {
    if (landlord) {
      const safe = landlord.replace(/'/g, "''").toUpperCase();
      const litUrl = `${HPD_LIT_URL}?$where=${encodeURIComponent(
        `upper(respondent) like '%${safe}%'`
      )}&$order=${encodeURIComponent("caseopendate DESC")}&$limit=35`;
      const rows = await fetchJson<Array<Record<string, string>>>(litUrl);
      return NextResponse.json({
        mode: "landlord",
        query: landlord,
        litigation: rows.map((r, i) => ({
          id: r.litigationid || `lit-${i}`,
          caseType: r.casetype || "Housing Case",
          status: r.casestatus || "Unknown",
          openDate: (r.caseopendate || "").slice(0, 10),
          judgement: r.casejudgement || "",
          respondent: r.respondent || landlord,
          address: [r.housenumber, r.streetname].filter(Boolean).join(" "),
          zip: r.zip || "",
        })),
        bedbugs: [],
        feedsOk: { litigation: true, bedbugs: true },
      });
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

    const litWhere = bin ? `bin='${bin}'` : `zip='${feat.properties.postalcode || ""}'`;
    const bugWhere = bbl
      ? `bbl='${bbl}'`
      : `postcode='${feat.properties.postalcode || ""}'`;

    const [litRes, bugRes] = await Promise.allSettled([
      fetchJson<Array<Record<string, string>>>(
        `${HPD_LIT_URL}?$where=${encodeURIComponent(litWhere)}&$order=${encodeURIComponent(
          "caseopendate DESC"
        )}&$limit=25`
      ),
      fetchJson<Array<Record<string, string>>>(
        `${BEDBUG_URL}?$where=${encodeURIComponent(bugWhere)}&$order=${encodeURIComponent(
          "filing_date DESC"
        )}&$limit=10`
      ),
    ]);

    const litigation =
      litRes.status === "fulfilled"
        ? litRes.value.map((r, i) => ({
            id: r.litigationid || `lit-${i}`,
            caseType: r.casetype || "Housing Case",
            status: r.casestatus || "Unknown",
            openDate: (r.caseopendate || "").slice(0, 10),
            judgement: r.casejudgement || "",
            respondent: r.respondent || "Owner / Management",
            address: [r.housenumber, r.streetname].filter(Boolean).join(" "),
            zip: r.zip || "",
          }))
        : [];

    const bedbugs =
      bugRes.status === "fulfilled"
        ? bugRes.value.map((b, i) => ({
            id: `${b.building_id || i}-${b.filing_date}`,
            filingDate: (b.filing_date || "").slice(0, 10),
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
    const allOk = feedsOk.litigation && feedsOk.bedbugs;

    return NextResponse.json(
      {
        mode: "address",
        query: feat.properties.label,
        bin: bin || null,
        litigation,
        bedbugs,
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
