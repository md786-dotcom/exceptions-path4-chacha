import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LiveRefresh } from '@/components/LiveRefresh';
import { CurrentStatus } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { formatDay } from '@/lib/dates';
import { getShipment, isLate, STATUS_LABELS } from '@/lib/shipments';
import { requireStaff } from '@/lib/supabase/server';
import { StatusForm } from './StatusForm';

export const metadata: Metadata = { title: 'Shipment' };

export default async function ShipmentPage({ params }: PageProps<'/shipments/[id]'>) {
  const db = await requireStaff();
  const shipment = await getShipment(db, (await params).id);
  if (!shipment) notFound();

  return (
    <>
      <p><Link href="/shipments">Back to the board</Link></p>
      <header className="page-head">
        <h1>{shipment.customerName}</h1>
        <LiveRefresh topic="staff:shipments" />
      </header>
      <CurrentStatus status={shipment.status} late={isLate(shipment)} />
      <dl className="facts">
        <div><dt>Route</dt><dd>{shipment.origin} → {shipment.destination}</dd></div>
        <div><dt>Promised by</dt><dd>{formatDay(shipment.promisedOn)}</dd></div>
        <div><dt>Contents</dt><dd>{shipment.contents}</dd></div>
        <div><dt>Reams</dt><dd>{shipment.reams.toLocaleString('en-GB')}</dd></div>
        <div>
          <dt>Customer’s tracking page</dt>
          <dd><Link className="code" href={`/track/${shipment.trackingNumber}`}>{shipment.trackingNumber}</Link></dd>
        </div>
      </dl>
      <div className="detail">
        <Timeline events={shipment.events} />
        <section>
          <h2>Record a status</h2>
          {shipment.nextStatuses.length > 0 ? (
            <StatusForm
              shipmentId={shipment.id}
              options={shipment.nextStatuses.map((value) => ({ value, label: STATUS_LABELS[value] }))}
            />
          ) : (
            <p>This shipment is delivered, so there is nothing left to record.</p>
          )}
        </section>
      </div>
    </>
  );
}
