import type { ReactNode } from "react";
import { FAQ, RELATED, SITE } from "@/lib/seo";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${SITE.url}#app`,
      name: SITE.name,
      url: SITE.url,
      description: SITE.tagline,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@type": "WebSite", name: "NYC Now", url: "https://nycnow.app/" },
      publisher: { "@type": "Organization", name: "Drevic", url: "https://drevic.com" },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}#faq`,
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

// Counted from NYC Open Data 59kj-x8nc (updated Dec 1, 2026), all years. Supplemental and lead cases are grouped.
const CASE_TYPES: Array<[string, string, string]> = [
  ["Tenant Action", "A tenant took the owner to Housing Court, usually over repairs.", "112,397"],
  ["Heat and hot water", "HPD asks the court to fix heat or hot water violations.", "61,333"],
  ["Access warrant", "HPD asks to get in and fix a dangerous condition after being refused. Includes lead.", "23,724"],
  ["Tenant Action, harassment", "A tenant's case saying the owner harassed them.", "23,438"],
  ["Comprehensive", "HPD seeks repair of all violations in a building with many hazardous ones.", "10,241"],
  ["False certification", "HPD seeks penalties for saying a violation was fixed when it was not. Includes lead.", "8,401"],
  ["CONH", "Not a lawsuit. An owner's application for a Certification of No Harassment, which some buildings need before a permit to demolish or change the use.", "2,763"],
  ["7A", "Asks the court to put an administrator in charge of a badly neglected building.", "394"],
  ["Failure to register only", "The building was not properly registered with HPD.", "277"],
  ["Other", "Other Housing Litigation Division cases.", "13"],
];

const link = "font-semibold text-[var(--c-accent)] hover:underline";

/** Server-rendered questions, related tools and structured data, shown above the footer. */
export default function Faq(): ReactNode {
  return (
    <>
      <section aria-labelledby="cases-heading" className="mt-14">
        <h2 id="cases-heading" className="dk-display text-2xl font-semibold sm:text-3xl">
          What is in HPD court case records
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--c-muted)]">
          242,981 records across all years, open and closed. Most are court cases. A record is not by itself a ruling against anyone.
        </p>
        <div className="nn-sheet mt-4">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--c-border)]">
                <th scope="col" className="py-2 pr-3 font-semibold">Case type</th>
                <th scope="col" className="py-2 text-right font-semibold">Records</th>
              </tr>
            </thead>
            <tbody>
              {CASE_TYPES.map(([name, what, count]) => (
                <tr key={name} className="border-b border-[var(--c-border)] align-top">
                  <th scope="row" className="py-2 pr-3 font-semibold">
                    {name}
                    <span className="block font-normal text-[var(--c-muted)]">{what}</span>
                  </th>
                  <td className="py-2 text-right tabular-nums">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--c-muted)]">
          <strong>Not here: eviction cases</strong> that landlords file against tenants. Source:{" "}
          <a href="https://data.cityofnewyork.us/d/59kj-x8nc" className={link}>NYC Open Data, Housing Litigations</a>, updated
          December 1, 2026, and{" "}
          <a href="https://www.nyc.gov/site/hpd/services-and-information/housing-litigation.page" className={link}>HPD on housing litigation</a>.
        </p>
      </section>
      <section aria-labelledby="bedbug-heading" className="mt-10">
        <h2 id="bedbug-heading" className="dk-display text-2xl font-semibold sm:text-3xl">
          How to read a bedbug filing
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--c-muted)]">
          <li>Owners file each December for the year from November 1 through October 31. Some file late, so check the period covered.</li>
          <li>Infested is apartments that had bedbugs. Eradicated is apartments treated to get rid of them. Re-infested is apartments that had them again after treatment.</li>
          <li>For November 2024 to October 2025, 111,627 buildings filed. 2,981 of them reported at least one infested apartment.</li>
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-[var(--c-muted)]">
          The numbers are reported by owners. Source:{" "}
          <a href="https://data.cityofnewyork.us/d/wz6d-d3jb" className={link}>NYC Open Data, Bedbug Reporting</a>, data updated
          December 15, 2026. No heat right now? See the <a href="https://nycnow.app/heat" className={link}>heat and hot water rules</a>.
          Landlord won&apos;t fix something? <a href="https://nycnow.app/repairs" className={link}>Build a repair file and letter</a>.
          Signing a lease? Check <a href="https://nycnow.app/rent" className={link}>whether the building is likely rent-stabilized</a>.
          NYC Now is not the city.
        </p>
      </section>
      <section aria-labelledby="faq-heading" className="mt-14">
        <h2 id="faq-heading" className="dk-display text-2xl font-semibold sm:text-3xl">
          Questions
        </h2>
        <div className="nn-sheet mt-4 divide-y divide-[var(--c-border)]">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-4 py-3 sm:px-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                <h3 className="text-base">{f.q}</h3>
                <span aria-hidden="true" className="text-[var(--c-muted)] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--c-muted)]">{f.a}</p>
              {f.links && (
                <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
                  {f.links.map((l) => (
                    <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="py-1 font-semibold text-[var(--c-accent)] hover:underline">
                      {l.label}
                    </a>
                  ))}
                </p>
              )}
            </details>
          ))}
        </div>
      </section>
      <section aria-labelledby="related-heading" className="mt-10">
        <h2 id="related-heading" className="dk-display text-2xl font-semibold sm:text-3xl">
          Related tools
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-[var(--c-muted)]">
          {RELATED.map((r) => (
            <li key={r.slug}>
              <a href={`https://nycnow.app/${r.slug}`} className="inline-block py-1 font-semibold text-[var(--c-accent)] hover:underline">
                {r.name}
              </a>
              : {r.what}
            </li>
          ))}
        </ul>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
