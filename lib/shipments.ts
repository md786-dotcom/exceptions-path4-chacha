// The only module that reads or writes shipments. Pages, actions and scripts all go through it.
import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { today } from './dates';
import { Constants, type Database } from './database.types';

type Db = SupabaseClient<Database>;
export type ShipmentStatus = Database['public']['Enums']['shipment_status'];

export const STATUSES = Constants.public.Enums.shipment_status;
export const STATUS_LABELS: Record<ShipmentStatus, string> = {
  created: 'Created',
  in_transit: 'In transit',
  delayed: 'Delayed',
  missing: 'Missing',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};

/** Writes return a refusal for anything a person can put right. `fields` names the inputs at fault. */
export type Refusal = { ok: false; message: string; fields: string[] };
type Result<T> = { ok: true; value: T } | Refusal;

const BOARD_LIMIT = 200;

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} must be ${max} characters or fewer.`);

const newShipment = z.object({
  customerName: text('Customer', 120),
  origin: text('From', 120),
  destination: text('To', 120),
  contents: text('Contents', 200),
  reams: z.coerce
    .number('Reams must be a number.')
    .int('Reams must be a whole number.')
    .min(1, 'Reams must be at least 1.')
    .max(100_000, 'Reams must be 100,000 or fewer.'),
  promisedOn: z.iso.date('Promised date is required.'),
});

const statusRecord = z.object({
  shipmentId: z.uuid(),
  status: z.enum(STATUSES, 'Choose a new status.'),
  location: text('Location', 120),
  note: z.string().trim().max(500, 'Note must be 500 characters or fewer.').default(''),
});

const trackedShipment = z.object({
  trackingNumber: z.string(),
  status: z.enum(STATUSES),
  origin: z.string(),
  destination: z.string(),
  contents: z.string(),
  reams: z.number(),
  promisedOn: z.string(),
  events: z.array(
    z.object({
      id: z.number(),
      status: z.enum(STATUSES),
      location: z.string(),
      note: z.string(),
      recordedAt: z.string(),
    }),
  ),
});

export type ShipmentEvent = z.infer<typeof trackedShipment>['events'][number];

export const normaliseTrackingNumber = (value: string) => value.trim().toUpperCase();

export const isLate = (shipment: { status: ShipmentStatus; promisedOn: string }) =>
  shipment.status !== 'delivered' && shipment.promisedOn < today();

const toShipment = (row: Database['public']['Tables']['shipments']['Row']) => ({
  id: row.id,
  trackingNumber: row.tracking_number,
  customerName: row.customer_name,
  origin: row.origin,
  destination: row.destination,
  contents: row.contents,
  reams: row.reams,
  promisedOn: row.promised_on,
  status: row.status,
  updatedAt: row.updated_at,
});

/** The most recently changed shipments, with a count for every status. */
export async function listShipments(db: Db, status?: ShipmentStatus) {
  let query = db.from('shipments').select('*').order('updated_at', { ascending: false }).limit(BOARD_LIMIT);
  if (status) query = query.eq('status', status);

  const [list, totals] = await Promise.all([query, db.from('shipment_status_counts').select('*')]);
  if (list.error) throw list.error;
  if (totals.error) throw totals.error;

  const counts = Object.fromEntries(STATUSES.map((name) => [name, 0])) as Record<ShipmentStatus, number>;
  for (const row of totals.data) if (row.status) counts[row.status] = row.total ?? 0;
  const all = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return {
    shipments: list.data.map(toShipment),
    counts,
    all,
    matching: status ? counts[status] : all,
  };
}

/** One shipment with its timeline and the statuses it may move to next. */
export async function getShipment(db: Db, id: string) {
  if (!z.uuid().safeParse(id).success) return null;

  const { data, error } = await db
    .from('shipments')
    .select('*, shipment_events(*)')
    .eq('id', id)
    .order('id', { referencedTable: 'shipment_events', ascending: false })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const next = await db
    .from('shipment_status_transitions')
    .select('to_status')
    .eq('from_status', data.status)
    .order('to_status');
  if (next.error) throw next.error;

  return {
    ...toShipment(data),
    events: data.shipment_events.map(
      (event): ShipmentEvent => ({
        id: event.id,
        status: event.status,
        location: event.location,
        note: event.note,
        recordedAt: event.recorded_at,
      }),
    ),
    nextStatuses: next.data.map((row) => row.to_status),
  };
}

/** What the public may see: one shipment, by its exact tracking number. */
export async function trackShipment(db: Db, trackingNumber: string) {
  const { data, error } = await db.rpc('track_shipment', {
    p_tracking_number: normaliseTrackingNumber(trackingNumber),
  });
  if (error) throw error;
  return data === null ? null : trackedShipment.parse(data);
}

export async function createShipment(db: Db, input: unknown): Promise<Result<{ id: string; trackingNumber: string }>> {
  const parsed = newShipment.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const { data, error } = await db.rpc('create_shipment', {
    p_customer_name: parsed.data.customerName,
    p_origin: parsed.data.origin,
    p_destination: parsed.data.destination,
    p_contents: parsed.data.contents,
    p_reams: parsed.data.reams,
    p_promised_on: parsed.data.promisedOn,
  });
  if (error) return refused(error);
  return { ok: true, value: { id: data.id, trackingNumber: data.tracking_number } };
}

export async function recordStatus(db: Db, input: unknown): Promise<Result<null>> {
  const parsed = statusRecord.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const { error } = await db.rpc('record_shipment_status', {
    p_shipment_id: parsed.data.shipmentId,
    p_status: parsed.data.status,
    p_location: parsed.data.location,
    p_note: parsed.data.note,
  });
  return error ? refused(error) : { ok: true, value: null };
}

function invalid(error: z.ZodError): Refusal {
  return {
    ok: false,
    message: error.issues.map((issue) => issue.message).join(' '),
    fields: error.issues.map((issue) => String(issue.path[0])),
  };
}

function refused(error: PostgrestError): Refusal {
  const refusal = (message: string): Refusal => ({ ok: false, message, fields: [] });
  if (error.code === '42501') return refusal('Your session has ended. Sign in again.');
  if (error.message === 'shipment_not_found') return refusal('That shipment no longer exists.');
  if (error.message === 'illegal_transition') {
    return refusal('This shipment has just been changed by someone else. Check its current status and try again.');
  }
  console.error('Shipment write failed', error);
  return refusal('We couldn’t confirm that was saved. Check the board before trying again.');
}
