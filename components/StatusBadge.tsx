import { STATUS_LABELS, type ShipmentStatus } from '@/lib/shipments';

export function StatusBadge({ status, late }: { status: ShipmentStatus; late: boolean }) {
  return (
    <span className="badges">
      <span className="badge" data-status={status}>{STATUS_LABELS[status]}</span>
      {late && <span className="badge" data-status="late">Late</span>}
    </span>
  );
}

/** The large status on a shipment's own page. Screen readers hear it change. */
export function CurrentStatus({ status, late }: { status: ShipmentStatus; late: boolean }) {
  return (
    <div className="current-status" data-status={status}>
      <p role="status" aria-label="Current status">{STATUS_LABELS[status]}</p>
      {late && <span className="badge" data-status="late">Late</span>}
    </div>
  );
}
