-- Removing a staff account clears these references; the indexes keep that from scanning every row.
create index shipments_created_by_idx on public.shipments (created_by);
create index shipment_events_recorded_by_idx on public.shipment_events (recorded_by);
