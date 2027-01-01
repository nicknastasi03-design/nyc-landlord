// Search and social metadata, and the questions shown at the bottom of the page.
export const SITE = {
  slug: "landlord",
  name: "LandlordCheck NYC",
  url: "https://nycnow.app/landlord",
  title: "NYC Landlord Lookup: Court Cases & Bedbugs | NYC Now",
  description: "Search an NYC address for HPD housing court cases and bedbug reports, or a landlord or LLC name for cases. Not eviction cases. Free, no sign-up.",
  tagline: "Looks up housing court cases and bedbug filings for a New York City landlord or building.",
};

export const FAQ: Array<{ q: string; a: string; links?: Array<{ href: string; label: string }> }> = [
  {
    "q": "How do I look up a landlord in NYC?",
    "a": "Search by building address to see the HPD housing court cases and bedbug reports tied to it. Or search by owner or LLC name to see court cases that name them, across buildings."
  },
  {
    "q": "Can I look up landlord-tenant or eviction court cases here?",
    "a": "Only cases that involve HPD, the city's housing agency, such as tenant actions for repairs or harassment. Eviction cases a landlord files against a tenant are not in this data."
  },
  {
    "q": "Is there a bed bug registry for NYC apartments?",
    "a": "The city publishes the bedbug reports that building owners file with HPD each year. Search an address here to see them. Owners report the numbers themselves, so a zero does not prove a building has no bedbugs."
  },
  {
    "q": "What must a landlord tell me about bedbugs?",
    "a": "New York State law requires owners to tell new tenants the bedbug history for the past year on a disclosure form. In NYC, owners must also give tenants the receipt for the yearly bedbug report with a new or renewed lease, or post it in the building.",
    "links": [{ "href": "https://www.nyc.gov/site/hpd/services-and-information/bedbugs.page", "label": "HPD bedbug rules" }]
  },
  {
    "q": "Who owns my building in NYC?",
    "a": "This lookup does not show owners. Try Who Owns What by JustFix, or look up the building's registration on HPD Online. Buildings with three or more apartments must register with HPD every year.",
    "links": [
      { "href": "https://whoownswhat.justfix.org/en/", "label": "Who Owns What" },
      { "href": "https://hpdonline.nyc.gov/hpdonline/", "label": "HPD Online" }
    ]
  },
  {
    "q": "What does it mean if nothing comes up?",
    "a": "Only that no matching record was found. An LLC can own one building and have no history under that name, so search the address as well as the owner."
  },
  {
    "q": "Is LandlordCheck NYC free, and who makes it?",
    "a": "Yes, it is free with no sign-up. LandlordCheck NYC is part of NYC Now and is made by Drevic, a web studio in Brooklyn. It is not affiliated with the City of New York or the MTA."
  }
];

export const RELATED: Array<{ slug: string; name: string; what: string }> = [
  {
    "slug": "blockwatch",
    "name": "Check My Block",
    "what": "permits, 311 complaints and violations nearby"
  },
  {
    "slug": "rent",
    "name": "RentCheck",
    "what": "is the building likely rent-stabilized"
  },
  {
    "slug": "farecheck",
    "name": "FareCheck",
    "what": "find out if a rental fee is legal"
  },
  {
    "slug": "heat-complaints",
    "name": "Heat complaints",
    "what": "the areas and buildings with the most this season"
  }
];
