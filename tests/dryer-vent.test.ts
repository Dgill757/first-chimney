import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildTags, validateLead } from '../api/lead.ts';
import { articleBySlug, ARTICLES, ctaIndex } from '../src/data/blog.ts';
import { DRYER_VENT_ID, MARKET_PRICES, ourPriceLines } from '../src/data/dryerVent.ts';
import { serviceById } from '../src/data/services.ts';
import { SOURCES } from '../src/data/sources.ts';
import { buildCatalogRoutes } from '../src/lib/catalogRoutes.ts';
import { shouldShowPopup } from '../src/lib/promo.ts';
import { buildRoutes, fullTitle, routeFor } from '../src/lib/routes.ts';

const path = `/services/${DRYER_VENT_ID}`;

test('dryer vent page: search title, description and quotable answer are the right length', () => {
  const s = serviceById(DRYER_VENT_ID)!;
  const r = routeFor(path)!;
  assert.ok(fullTitle(r).length <= 62, fullTitle(r));
  assert.ok(r.description.length <= 160, String(r.description.length));
  const words = s.answer.trim().split(/\s+/).length;
  assert.ok(words >= 40 && words <= 70, String(words));
});

test('dryer vent page: crawlable text and schema cover cost, apartments and referrals', () => {
  const r = routeFor(path)!;
  const text = r.summary.join(' ');
  assert.match(text, /\$145/);
  assert.match(text, /apartment/i);
  assert.match(text, /Give \$25, get \$25/i);
  const faq = r.jsonLd.find((x) => (x as { '@type': string })['@type'] === 'FAQPage') as { mainEntity: { name: string }[] };
  assert.ok(faq.mainEntity.some((q) => /cost/i.test(q.name)));
  assert.ok(faq.mainEntity.some((q) => /apartment/i.test(q.name)));
  assert.equal(r.image, '/og/og-dryer-vent.jpg');
  assert.ok(existsSync(`public${r.image}`));
  assert.ok(existsSync(`public${serviceById(DRYER_VENT_ID)!.image}`));
});

test('every published market price names a real source', () => {
  assert.ok(MARKET_PRICES.rows.length >= 4);
  for (const row of MARKET_PRICES.rows) assert.match(SOURCES[row.source].url, /^https:\/\//, row.label);
});

test('our own prices stay hidden until filled in, then list smallest tier first', () => {
  assert.deepEqual(ourPriceLines({ wallVent: null, roofVent: null, multiUnit: [] }), []);
  const lines = ourPriceLines({ wallVent: 129, roofVent: 199, multiUnit: [{ minUnits: 20, perUnit: 70 }, { minUnits: 5, perUnit: 89 }] });
  assert.deepEqual(lines.map((l) => l.price), ['$129', '$199', '$89 per unit', '$70 per unit']);
});

test('multi-unit requests reach the new-lead alert and are tagged', () => {
  const v = validateLead({ formId: 'service-request', name: 'Pat Manager', phone: '7035550100', consent: true, service: 'Dryer Vent Cleaning', details: 'Multi-unit: Yes' });
  assert.ok(v.ok);
  if (!v.ok) return;
  const tags = buildTags(v.lead);
  assert.ok(tags.includes('Website Lead'));
  assert.ok(tags.includes('Multi-Unit'));
  assert.ok(tags.includes('Service: Dryer Vent Cleaning'));
});

test('site health: every internal link and redirect lands on a real page or file', () => {
  const routes = buildRoutes(buildCatalogRoutes());
  const known = new Set(routes.map((r) => r.path));
  const resolves = (to: string) => {
    const clean = to.split('#')[0].split('?')[0] || '/';
    return known.has(clean) || existsSync(`public${clean}`);
  };
  for (const r of routes) for (const l of r.links) assert.ok(resolves(l.path), `${r.path} links to missing ${l.path}`);
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: { source: string; destination: string }[] };
  for (const x of redirects.filter((x) => !x.destination.includes(':'))) assert.ok(resolves(x.destination), `${x.source} redirects to missing ${x.destination}`);
  for (const s of ['/dryer-vent', '/apartments']) assert.ok(redirects.some((x) => x.source === s), s);
});

test('site health: every route has its own title and a share image that exists', () => {
  const routes = buildRoutes(buildCatalogRoutes()).filter((r) => !r.noindex);
  const titles = new Map<string, string>();
  for (const r of routes) {
    assert.ok(r.description.length > 20, r.path);
    assert.ok(!titles.has(r.title), `${r.path} and ${titles.get(r.title)} share a title`);
    titles.set(r.title, r.path);
    if (!r.image.startsWith('http')) assert.ok(existsSync(`public${r.image}`), `${r.path} image ${r.image}`);
  }
});

test('the chimney coupon popup never covers the dryer vent page or its guide', () => {
  const base = { preview: false, now: Date.parse('2026-12-02T12:00:00Z'), shownThisSession: false, dismissedAt: null, claimed: false };
  for (const pathname of [path, '/blog/signs-of-a-clogged-dryer-vent']) assert.equal(shouldShowPopup({ ...base, pathname }), false, pathname);
});

test('the mid-article call to action never splits a sentence from its list', () => {
  for (const a of ARTICLES) {
    const i = ctaIndex(a.body);
    if (a.body.some((b, n) => n >= Math.floor(a.body.length / 2) && b.type === 'h2')) assert.equal(a.body[i].type, 'h2', a.slug);
    assert.ok(i > 0 && i < a.body.length, a.slug);
  }
  const body = articleBySlug('signs-of-a-clogged-dryer-vent')!.body;
  assert.equal(body[ctaIndex(body)].type, 'h2');
});
