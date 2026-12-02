/**
 * Dryer vent cleaning: pricing, published market figures and apartment details.
 * Used by the service page, the route registry (prerendered text), llms.txt and the home page.
 *
 * Pure data, no React, so it runs in Node at build time.
 */
import { REFERRAL } from './growth';
import type { SourceId } from './sources';

export const DRYER_VENT_ID = 'dryer-vent-cleaning';

export type DryerVentPricing = {
  /** Vent that exits a wall (basement, first or second floor). Dollars. */
  wallVent: number | null;
  /** Vent that exits through the roof. Dollars. */
  roofVent: number | null;
  /** Apartment and condo volume tiers, e.g. { minUnits: 5, perUnit: 89 }. */
  multiUnit: { minUnits: number; perUnit: number }[];
};

/**
 * FIRST CHIMNEY'S OWN PRICES.
 * TODO(Dan + Andrew): fill these in once agreed. While they are empty, the page shows published
 * market figures only and says every vent is priced before work starts.
 */
export const OUR_PRICING: DryerVentPricing = {
  wallVent: null,
  roofVent: null,
  multiUnit: [],
};

export function ourPriceLines(p: DryerVentPricing = OUR_PRICING): { label: string; price: string }[] {
  const lines: { label: string; price: string }[] = [];
  if (p.wallVent) lines.push({ label: 'Wall vent', price: `$${p.wallVent}` });
  if (p.roofVent) lines.push({ label: 'Roof vent', price: `$${p.roofVent}` });
  for (const t of [...p.multiUnit].sort((a, b) => a.minUnits - b.minUnits)) lines.push({ label: `${t.minUnits} or more units at one property`, price: `$${t.perUnit} per unit` });
  return lines;
}

/** Third-party figures, quoted as published. These are NOT First Chimney's prices. */
export const MARKET_PRICES: { checked: string; rows: { label: string; value: string; note?: string; source: SourceId }[] } = {
  checked: 'December 2026',
  rows: [
    { label: 'U.S. average', value: '$145', note: 'Most homeowners pay $104 to $188', source: 'angiDryer' },
    { label: 'Basement or first-floor vent (U.S.)', value: '$80 to $150', source: 'angiDryer' },
    { label: 'Second-floor vent (U.S.)', value: '$110 to $185', source: 'angiDryer' },
    { label: 'Roof vent (U.S.)', value: '$150 to $250', source: 'angiDryer' },
    { label: 'Virginia Beach, VA average', value: 'About $140', source: 'angiVaBeach' },
    { label: 'Boston, MA average', value: '$183', note: 'Most projects run $126 to $257', source: 'angiBoston' },
  ],
};

export const PRICE_FACTORS = ['Where the vent exits: wall or roof', 'How long the run is and how many turns it has', 'How packed it is, including bird nests', 'Crushed, torn or foil duct that needs replacing'];

export const FIRE_FACT = {
  stat: '31%',
  text: 'Failure to clean was the leading factor in the ignition of home clothes dryer fires from 2018 to 2020.',
  source: 'usfaAppliance' as SourceId,
};

export const VENT_RUN: { title: string; body: string }[] = [
  { title: 'Behind the dryer', body: 'Lint collects around the connection and on the floor behind the machine.' },
  { title: 'Transition duct', body: 'The short flexible piece is where crushing and kinks happen.' },
  { title: 'Hidden run', body: 'Duct through walls, ceilings or an attic. Every turn catches more lint.' },
  { title: 'Outside hood', body: 'The flap should open when the dryer runs. Nests and lint hold it shut.' },
];

export const MULTI_UNIT = {
  title: 'Apartment complexes, condos and townhomes',
  lede: 'One call covers a building or a whole property. Tell us the unit count and where the dryers vent, and Andrew will propose a schedule and price it before any work starts.',
  points: [
    'One schedule for the whole property',
    'Access can be coordinated with tenants if you prefer',
    'Per-unit notes and photos for your maintenance file',
    'Managed properties get the 10% partner rate on cleanings and inspections',
    'Chimneys and fireplaces can be inspected on the same schedule',
  ],
};

export function costAnswer(): string {
  const ours = ourPriceLines();
  const own = ours.length ? `First Chimney pricing: ${ours.map((l) => `${l.label.toLowerCase()} ${l.price}`).join(', ')}. ` : '';
  return `${own}For comparison, Angi’s 2026 data puts the U.S. average at $145, with most homeowners paying $104 to $188. Roof vents run higher, about $150 to $250. Those are published market figures, not a First Chimney quote. Tell us where your vent exits and how long the run is, and we will give you a price before any work.`;
}

/** Plain-text paragraphs for the prerendered page, llms.txt and llms-full.txt. */
export function dryerVentFacts(): string[] {
  return [
    `Fire risk: ${FIRE_FACT.text.replace(/\.$/, '')} (${FIRE_FACT.stat}, U.S. Fire Administration).`,
    ...ourPriceLines().map((l) => `First Chimney price, ${l.label.toLowerCase()}: ${l.price}.`),
    `Published market prices, checked ${MARKET_PRICES.checked} (third-party figures, not a First Chimney quote): ${MARKET_PRICES.rows.map((r) => `${r.label}: ${r.value}${r.note ? ` (${r.note})` : ''}`).join('; ')}.`,
    `${MULTI_UNIT.title}: ${MULTI_UNIT.lede} ${MULTI_UNIT.points.join('. ')}.`,
    `Referral: Give $25, get $25. A friend you refer gets ${REFERRAL.friendOffer} and you get ${REFERRAL.referrerOffer}. ${REFERRAL.terms}`,
  ];
}
