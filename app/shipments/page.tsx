import type { Metadata } from 'next';
import Link from 'next/link';
import { signOut } from '@/app/login/actions';
import { LiveRefresh } from '@/components/LiveRefresh';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDay, formatMoment } from '@/lib/dates';
import { isLate, listShipments, STATUS_LABELS, STATUSES } from '@/lib/shipments';
import { requireStaff } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Dispatch board' };

export default async function BoardPage({ searchParams }: PageProps<'/shipments'>) {
  const db = await requireStaff();
  const requested = (await searchParams).status;
  const status = STATUSES.find((name) => name === requested);
  const { shipments, counts, all, matching } = await listShipments(db, status);

  return (
    <>
      <header className="page-head">
        <h1>Dispatch board</h1>
        <LiveRefresh topic="staff:shipments" />
        <Link className="button" href="/shipments/new">New shipment</Link>
        <form action={signOut}><button type="submit" className="quiet">Sign out</button></form>
      </header>

      <nav className="filters" aria-label="Filter by status">
        <Link href="/shipments" aria-current={status ? undefined : 'page'}><b>{all}</b> All</Link>
        {STATUSES.map((name) => (
          <Link key={name} href={`/shipments?status=${name}`} data-status={name} aria-current={status === name ? 'page' : undefined}>
            <b>{counts[name]}</b> {STATUS_LABELS[name]}
          </Link>
        ))}
      </nav>

      {shipments.length === 0 ? (
        <div className="empty">
          <h2>{status ? `Nothing is ${STATUS_LABELS[status].toLowerCase()}` : 'No shipments yet'}</h2>
          <p>{status ? <Link href="/shipments">See all shipments</Link> : <Link href="/shipments/new">Create the first shipment</Link>}</p>
        </div>
      ) : (
        // The explicit roles keep this a table for screen readers when small screens stack it.
        <table className="board" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {['Customer', 'Route', 'Reams', 'Promised', 'Status', 'Last update'].map((heading) => (
                <th key={heading} role="columnheader" scope="col">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {shipments.map((shipment) => (
              <tr key={shipment.id} role="row">
                <td role="cell">
                  <div className="board-customer">
                    <Link href={`/shipments/${shipment.id}`}>{shipment.customerName}</Link>
                    <span className="code">{shipment.trackingNumber}</span>
                  </div>
                </td>
                <td role="cell" data-label="Route">{shipment.origin} → {shipment.destination}</td>
                <td role="cell" data-label="Reams" className="number">{shipment.reams.toLocaleString('en-GB')}</td>
                <td role="cell" data-label="Promised">{formatDay(shipment.promisedOn)}</td>
                <td role="cell" data-label="Status"><StatusBadge status={shipment.status} late={isLate(shipment)} /></td>
                <td role="cell" data-label="Last update">{formatMoment(shipment.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {matching > shipments.length && (
        <p className="hint">Showing the {shipments.length} most recently updated of {matching}.</p>
      )}
    </>
  );
}
