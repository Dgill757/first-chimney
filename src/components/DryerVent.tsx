/** Dryer-vent-only sections for the service page, plus the home page feature. */
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Building2, Check, Gift, Wind } from 'lucide-react';
import LeadForm from '@/components/LeadForm';
import { CallLink, Reveal } from '@/components/ui';
import { DRYER_VENT_ID, FIRE_FACT, MARKET_PRICES, MULTI_UNIT, ourPriceLines, PRICE_FACTORS, VENT_RUN } from '@/data/dryerVent';
import { REFERRAL } from '@/data/growth';
import { SOURCES } from '@/data/sources';
import { IMAGES } from '@/lib/site';
import { track } from '@/lib/track';

const SourceLink = ({ id, children }: { id: keyof typeof SOURCES; children: string }) => (
  <a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ember underline-offset-4 hover:underline">
    {children} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
  </a>
);

export function DryerVentSections() {
  const ours = ourPriceLines();
  const sources = [...new Set(MARKET_PRICES.rows.map((r) => r.source))];
  return (
    <>
      <section className="section border-t hairline" aria-labelledby="run-h">
        <div className="wrap">
          <h2 id="run-h" className="display-md text-bone">The whole run, not just the lint trap</h2>
          <ol className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VENT_RUN.map((x, i) => (
              <Reveal as="li" key={x.title} delay={i * 0.04} className="card relative p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ember/15 font-display text-lg font-bold text-ember">{i + 1}</span>
                <h3 className="mt-5 text-lg text-bone">{x.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{x.body}</p>
              </Reveal>
            ))}
          </ol>
          <div className="card mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 border-ember/30 p-6 sm:p-8">
            <p className="font-display text-5xl font-bold text-ember">{FIRE_FACT.stat}</p>
            <p className="min-w-0 flex-1 basis-64 text-lg text-bone">
              {FIRE_FACT.text} <span className="block text-sm text-mute">Source: <SourceLink id={FIRE_FACT.source}>U.S. Fire Administration</SourceLink></span>
            </p>
          </div>
        </div>
      </section>

      <section id="cost" className="section border-t hairline bg-ink-2" aria-labelledby="cost-h">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="min-w-0">
            <h2 id="cost-h" className="display-md text-bone">What dryer vent cleaning costs</h2>
            <p className="mt-5 text-mute">Every vent is different, so you get your price before any work starts. What moves it:</p>
            <ul className="mt-6 grid gap-3">
              {PRICE_FACTORS.map((f) => (
                <li key={f} className="flex gap-3 text-mute">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-ember" strokeWidth={2} aria-hidden /> {f}
                </li>
              ))}
            </ul>
            <a href="#request" className="btn btn-primary mt-8">
              Get my price <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <div className="min-w-0">
            {ours.length > 0 && (
              <div className="card mb-5 border-ember/30 p-6 sm:p-8">
                <h3 className="text-xl text-bone">First Chimney pricing</h3>
                <dl className="mt-4 grid gap-3">
                  {ours.map((l) => (
                    <div key={l.label} className="flex items-baseline justify-between gap-4">
                      <dt className="text-mute">{l.label}</dt>
                      <dd className="font-display text-2xl text-bone">{l.price}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <div className="card p-6 sm:p-8">
              <h3 className="text-xl text-bone">What others are paying</h3>
              <p className="mt-1 text-sm text-dim">Published market figures, checked {MARKET_PRICES.checked}. Not a First Chimney quote.</p>
              <dl className="mt-5 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                {MARKET_PRICES.rows.map((r) => (
                  <div key={r.label} className="flex items-start justify-between gap-4 py-4">
                    <dt className="min-w-0 text-mute">
                      {r.label}
                      {r.note && <span className="block text-sm text-dim">{r.note}</span>}
                    </dt>
                    <dd className="shrink-0 text-right font-medium text-bone">{r.value}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-4 grid gap-1 text-sm text-dim">
                {sources.map((id) => (
                  <li key={id}>
                    <SourceLink id={id}>{`${SOURCES[id].publisher}: ${SOURCES[id].label}`}</SourceLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="multi-unit" className="section border-t hairline" aria-labelledby="multi-h">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[1fr_minmax(0,30rem)]">
          <div className="min-w-0">
            <Building2 className="h-8 w-8 text-ember" strokeWidth={1.75} aria-hidden />
            <h2 id="multi-h" className="display-md mt-5 text-bone">{MULTI_UNIT.title}</h2>
            <p className="lede mt-4">{MULTI_UNIT.lede}</p>
            <ul className="mt-8 grid gap-4">
              {MULTI_UNIT.points.map((x) => (
                <li key={x} className="flex gap-3 text-mute">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-ember" strokeWidth={2} aria-hidden /> {x}
                </li>
              ))}
            </ul>
            <Link to="/partners/property-managers" className="link-arrow mt-8 inline-flex items-center gap-1.5 font-medium text-ember">
              Property manager partner program <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="card min-w-0 p-6 sm:p-8">
            <h3 className="text-xl text-bone">Price a whole property</h3>
            <div className="mt-5">
              <LeadForm
                formId="service-request"
                defaultService="Dryer Vent Cleaning"
                fields={['name', 'phone', 'email', 'city', 'state', 'message']}
                required={['name', 'phone', 'message']}
                messageLabel="Property name, number of units, where the dryers vent"
                messagePlaceholder="Example: 48 units, three buildings, most vents exit the roof"
                details={() => 'Multi-unit: Yes\nRequest: apartment / multi-unit dryer vent cleaning'}
                submitLabel="Request a property quote"
                successTitle="Andrew will be in touch."
                successBody={<p>Thanks. Expect a call or text to talk through the units and a schedule.</p>}
                dense
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section border-t hairline" aria-labelledby="refer-h">
        <div className="wrap">
          <div className="card flex flex-wrap items-center justify-between gap-6 border-ember/30 p-7 sm:p-9">
            <div className="flex min-w-0 flex-1 basis-80 gap-5">
              <Gift className="h-9 w-9 shrink-0 text-ember" strokeWidth={1.5} aria-hidden />
              <div className="min-w-0">
                <h2 id="refer-h" className="text-2xl text-bone">Give $25, get $25</h2>
                <p className="mt-2 text-mute">
                  Your friend gets {REFERRAL.friendOffer}. You get {REFERRAL.referrerOffer}.
                </p>
                <p className="mt-2 text-sm text-dim">{REFERRAL.terms}</p>
              </div>
            </div>
            <Link to="/refer-a-friend" onClick={() => track('cta_click', { placement: 'dryer_referral' })} className="btn btn-primary">
              Refer a friend <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

/** Home page band: dryer vent cleaning is easy to miss in a list of chimney services. */
export function DryerVentFeature() {
  return (
    <section className="section pt-0" aria-labelledby="dryer-h">
      <div className="wrap">
        <div className="card grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[1fr_1fr]">
          <div className="min-w-0 p-7 sm:p-10">
            <p className="eyebrow flex items-center gap-2">
              <Wind className="h-4 w-4" aria-hidden /> Dryer vent cleaning
            </p>
            <h2 id="dryer-h" className="display-md mt-4 text-bone">Dryer taking two cycles? We clean the vent too.</h2>
            <p className="mt-4 text-mute">Houses, townhomes, condos and whole apartment complexes. Priced before any work starts.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/services/${DRYER_VENT_ID}`} onClick={() => track('cta_click', { placement: 'home_dryer' })} className="btn btn-primary">
                Dryer vent cleaning <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link to={`/services/${DRYER_VENT_ID}#multi-unit`} className="btn btn-ghost">
                Apartments and condos
              </Link>
              <CallLink placement="home_dryer" />
            </div>
          </div>
          <div className="relative min-h-[16rem]">
            <img src={IMAGES.laundryHome} alt="Bright home laundry room with a front-loading machine and storage shelves" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}
