/**
 * Every website form must say which service it is about, put that on the pipeline card,
 * and file the card in the right column. Mocked fetch: no real CRM is touched.
 * Run: npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardLabel, customFieldValues, deliver, DRYER_STAGE, pipelineFor, SERVICE_TYPES, serviceType, validateLead, type Lead } from '../api/lead.ts';
import { SERVICES } from '../src/data/services.ts';

const base = { formId: 'service-request', name: 'Pat Example', phone: '(757) 555-0142', consent: true };
const lead = (over: Record<string, unknown> = {}): Lead => {
  const v = validateLead({ ...base, ...over });
  assert.ok(v.ok, JSON.stringify(v));
  return (v as { ok: true; lead: Lead }).lead;
};

test('every service offered on the site maps to its own card value', () => {
  const offered = [...SERVICES.map((s) => s.title), 'Holiday $199 cleaning + inspection', 'Fireplace design or product', 'Not sure yet'];
  const mapped = offered.map((s) => serviceType(lead({ service: s })));
  for (const [i, m] of mapped.entries()) {
    assert.ok((SERVICE_TYPES as readonly string[]).includes(m), `${offered[i]} -> ${m}`);
    assert.notEqual(m, 'Other', offered[i]);
  }
  assert.equal(new Set(mapped).size, offered.length, `two services share a value: ${mapped.join(' | ')}`);
});

test('forms without a service picker fill the service in themselves', () => {
  assert.equal(serviceType(lead({ formId: 'holiday-199' })), 'Holiday $199 Cleaning + Inspection');
  assert.equal(serviceType(lead({ formId: 'shop-quote' })), 'Fireplace / Insert Install');
  assert.equal(serviceType(lead({ formId: 'fireplace-designer', service: 'Fireplace build' })), 'Fireplace / Insert Install');
  assert.equal(serviceType(lead({ formId: 'contact' })), 'Not Sure Yet');
  assert.equal(serviceType(lead({ formId: 'testimonial' })), '');
  assert.equal(serviceType(lead({ formId: 'job-application' })), '');
});

test('dryer vent leads get their own column; other boards are unaffected', () => {
  assert.deepEqual(pipelineFor('service-request', 'Dryer Vent Cleaning'), { pipeline: 'Jobs', stage: DRYER_STAGE });
  assert.deepEqual(pipelineFor('contact', 'Crown Repair'), { pipeline: 'Jobs', stage: 'New Lead' });
  assert.equal(pipelineFor('partner', 'Dryer Vent Cleaning')?.pipeline, 'Partners');
  assert.equal(pipelineFor('fireplace-designer', 'Fireplace / Insert Install')?.pipeline, 'Fireplace Projects');
});

test('card labels name the service', () => {
  assert.equal(cardLabel(lead({ service: 'Dryer Vent Cleaning' })), 'Dryer Vent Cleaning');
  assert.equal(cardLabel(lead({ service: 'Dryer Vent Cleaning', details: 'Multi-unit: Yes' })), 'Dryer Vent Cleaning (Multi-unit)');
  assert.equal(cardLabel(lead({ formId: 'referral', service: 'Chimney Crown Repair' })), 'Referral: Crown Repair');
  assert.equal(cardLabel(lead({ formId: 'partner', service: 'Dryer Vent Cleaning' })), 'Partner: Dryer Vent Cleaning');
  assert.equal(cardLabel(lead({ formId: 'partner' })), 'Partner');
  assert.equal(cardLabel(lead({ formId: 'job-application', details: 'Position: Mason' })), 'Job Application: Mason');
});

test('contact fields carry the same service value as the card', () => {
  const f = customFieldValues(lead({ service: 'Masonry Repair & Rebuilds' }), 'FC-S');
  assert.equal(f['contact.service_requested'], 'Masonry / Rebuild');
  assert.equal(f['contact.card_label'], '- Masonry / Rebuild');
});

/* --- Delivery against a fake GoHighLevel -------------------------------- */

type Call = { method: string; url: string; body: any };
type Card = { id: string; name: string; pipelineStageId: string; status: string };
function fakeCrm(opts: { isNew: boolean; cards?: Card[]; rejectFields?: boolean }) {
  const calls: Call[] = [];
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const method = String(init.method ?? 'GET');
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push({ method, url, body });
    if (url.includes('/customFields'))
      return json({ customFields: [{ id: 'f_job', fieldKey: 'opportunity.job_type' }, { id: 'f_svc', fieldKey: 'contact.service_requested' }, { id: 'f_label', fieldKey: 'contact.card_label' }] });
    if (url.includes('/opportunities/pipelines'))
      return json({ pipelines: [{ id: 'jobs', name: 'Jobs', stages: [{ id: 's_new', name: 'New Lead' }, { id: 's_dryer', name: DRYER_STAGE }, { id: 's_sched', name: 'Scheduled' }, { id: 's_done', name: 'Job Complete' }] }] });
    if (url.includes('/opportunities/search')) return json({ opportunities: opts.cards ?? [] });
    if (url.endsWith('/contacts/upsert')) return json({ new: opts.isNew, contact: { id: 'c_1' } });
    if (url.endsWith('/opportunities/') && opts.rejectFields && body.customFields) return json({ message: 'bad field' }, 422);
    return json({});
  }) as typeof fetch;
  return { calls, fetcher };
}
const ENV = { GHL_PRIVATE_TOKEN: 'pit-test', GHL_LOCATION_ID: 'loc_1' };
const created = (calls: Call[]) => calls.filter((c) => c.method === 'POST' && c.url.endsWith('/opportunities/'));
const updated = (calls: Call[]) => calls.filter((c) => c.method === 'PUT' && /\/opportunities\/o_/.test(c.url));

test('a new dryer vent lead opens a named, labelled card in the dryer column', async () => {
  const { calls, fetcher } = fakeCrm({ isNew: true });
  await deliver(lead({ service: 'Dryer Vent Cleaning' }), 'FC-D1', ENV, fetcher);
  const [c] = created(calls);
  assert.equal(c.body.name, 'Pat Example - Dryer Vent Cleaning');
  assert.equal(c.body.pipelineStageId, 's_dryer');
  assert.deepEqual(c.body.customFields, [{ id: 'f_job', field_value: 'Dryer Vent Cleaning' }]);
  assert.equal(updated(calls).length, 0);
});

test('a returning customer with a finished card gets it back in the intake column', async () => {
  const { calls, fetcher } = fakeCrm({ isNew: false, cards: [{ id: 'o_1', name: 'Pat Example - Chimney Cleaning', pipelineStageId: 's_done', status: 'open' }] });
  await deliver(lead({ service: 'Dryer Vent Cleaning' }), 'FC-D2', ENV, fetcher);
  const [u] = updated(calls);
  assert.equal(u.body.pipelineStageId, 's_dryer');
  assert.equal(u.body.name, 'Pat Example - Dryer Vent Cleaning');
  assert.equal(u.body.status, 'open');
  assert.equal(created(calls).length, 0);
  const removed = calls.filter((c) => c.method === 'DELETE' && c.url.endsWith('/tags')).flatMap((c) => c.body.tags);
  assert.ok(removed.includes('contacted') && removed.includes('scheduled'));
});

test('a job in progress stays in its column and gains the new service in its name', async () => {
  const { calls, fetcher } = fakeCrm({ isNew: false, cards: [{ id: 'o_2', name: 'Pat Example - Chimney Relining', pipelineStageId: 's_sched', status: 'open' }] });
  await deliver(lead({ service: 'Dryer Vent Cleaning' }), 'FC-D3', ENV, fetcher);
  const [u] = updated(calls);
  assert.equal(u.body.name, 'Pat Example - Chimney Relining + Dryer Vent Cleaning');
  assert.equal(u.body.pipelineStageId, undefined);
  assert.equal(u.body.customFields, undefined);
  const label = calls.find((c) => c.method === 'PUT' && c.url.endsWith('/contacts/c_1'));
  assert.deepEqual(label?.body.customFields, [{ id: 'f_label', field_value: '- Chimney Relining + Dryer Vent Cleaning' }]);
});

test('an unnamed request is replaced while it waits in intake, never pulled back once work has started', async () => {
  const card = (pipelineStageId: string) => ({ id: 'o_3', name: 'Pat Example - Not Sure Yet', pipelineStageId, status: 'open' });

  const waiting = fakeCrm({ isNew: false, cards: [card('s_new')] });
  await deliver(lead({ service: 'Dryer Vent Cleaning' }), 'FC-D5', ENV, waiting.fetcher);
  assert.equal(updated(waiting.calls)[0].body.pipelineStageId, 's_dryer');
  assert.equal(updated(waiting.calls)[0].body.name, 'Pat Example - Dryer Vent Cleaning');

  const booked = fakeCrm({ isNew: false, cards: [card('s_sched')] });
  await deliver(lead({ service: 'Dryer Vent Cleaning' }), 'FC-D6', ENV, booked.fetcher);
  assert.equal(updated(booked.calls)[0].body.pipelineStageId, undefined);
  assert.equal(updated(booked.calls)[0].body.name, 'Pat Example - Not Sure Yet + Dryer Vent Cleaning');
  const cleared = booked.calls.filter((c) => c.method === 'DELETE' && c.url.endsWith('/tags')).flatMap((c) => c.body.tags);
  assert.ok(!cleared.includes('contacted') && !cleared.includes('scheduled'), 'progress tags must survive on a booked job');
});

test('a rejected card field never costs the card', async () => {
  const { calls, fetcher } = fakeCrm({ isNew: true, rejectFields: true });
  await deliver(lead({ service: 'Leak Repair & Waterproofing' }), 'FC-D4', ENV, fetcher);
  const attempts = created(calls);
  assert.equal(attempts.length, 2);
  assert.equal(attempts[1].body.customFields, undefined);
  assert.equal(attempts[1].body.name, 'Pat Example - Leak Repair');
});
