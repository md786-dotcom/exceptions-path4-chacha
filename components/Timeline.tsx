import { formatMoment } from '@/lib/dates';
import { STATUS_LABELS, type ShipmentEvent } from '@/lib/shipments';

export function Timeline({ events }: { events: ShipmentEvent[] }) {
  return (
    <section className="timeline">
      <h2>Timeline</h2>
      <ol role="list" aria-label="Timeline">
        {events.map((event) => (
          <li key={event.id} data-status={event.status}>
            <time dateTime={event.recordedAt}>{formatMoment(event.recordedAt)}</time>
            <div>
              <p className="timeline-status">{STATUS_LABELS[event.status]}</p>
              <p>{event.location}</p>
              {event.note && <p className="timeline-note">{event.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
