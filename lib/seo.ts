// Search and social metadata, and the questions shown at the bottom of the page.
export const SITE = {
  slug: "landlord",
  name: "LandlordCheck NYC",
  url: "https://nycnow.app/landlord",
  title: "NYC Landlord Lookup: Court Cases & Bedbugs | NYC Now",
  description: "Look up an NYC landlord, LLC or building address. See HPD housing court cases and the bedbug reports filed for the building. Free, no sign-up.",
  tagline: "Looks up housing court cases and bedbug filings for a New York City landlord or building.",
};

export const FAQ: Array<{ q: string; a: string }> = [
  {
    "q": "How do I look up a landlord in NYC?",
    "a": "Search by building address to see the housing court cases and bedbug reports tied to it, or by the owner or LLC name to see court cases across buildings. The name of the LLC is usually on your lease."
  },
  {
    "q": "What housing court cases does it show?",
    "a": "Cases that involve HPD, the city's housing agency, such as heat and hot water, harassment and tenant actions for repairs. You see the case type, status, date opened, any judgment and who was named. Eviction cases a landlord files against a tenant are not in this data."
  },
  {
    "q": "How can I check a building for bedbugs before I rent?",
    "a": "Search the address here to see its annual bedbug reports. NYC owners of buildings with three or more apartments must file one with HPD every December. Landlords also have to tell new tenants about bedbugs in the apartment and building during the past year."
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
  }
];
