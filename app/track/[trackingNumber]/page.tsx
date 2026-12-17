import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CurrentStatus } from '@/components/StatusBadge';
import { LiveRefresh } from '@/components/LiveRefresh';
import { Timeline } from '@/components/Timeline';
import { formatDay } from '@/lib/dates';
import { isLate, trackShipment } from '@/lib/shipments';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Track a shipment', robots: { index: false } };

export default async function TrackPage({ params }: PageProps<'/track/[trackingNumber]'>) {
  const { trackingNumber } = await params;
  const shipment = await trackShipment(await createClient(), decodeURIComponent(trackingNumber));
  if (!shipment) notFound();

  return (
    <article className="waybill">
      <header className="waybill-head">
        <p className="code">{shipment.trackingNumber}</p>
        <LiveRefresh topic={`tracking:${shipment.trackingNumber}`} />
      </header>
      <h1 className="route">
        {shipment.origin} <span className="route-arrow" aria-hidden="true">→</span>
        <span className="visually-hidden">to</span> {shipment.destination}
      </h1>
      <CurrentStatus status={shipment.status} late={isLate(shipment)} />
      <dl className="facts">
        <div><dt>Promised by</dt><dd>{formatDay(shipment.promisedOn)}</dd></div>
        <div><dt>Contents</dt><dd>{shipment.contents}</dd></div>
        <div><dt>Reams</dt><dd>{shipment.reams.toLocaleString('en-GB')}</dd></div>
      </dl>
      <Timeline events={shipment.events} />
    </article>
  );
}
