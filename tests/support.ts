import { createClient } from '@supabase/supabase-js';
import type { Database } from '../lib/database.types.ts';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** What anyone on the internet can do: the public key and nothing else. */
export const visitor = () => createClient<Database>(url, publishableKey, options);

/** Clean-up and account set-up only. Never used to check behaviour. */
export const admin = () => createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, options);

export async function signIn(email: string, password: string) {
  const client = visitor();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

/** A second staff member working from another machine. */
export const colleague = () => signIn(process.env.STAFF_EMAIL!, process.env.STAFF_PASSWORD!);

// Each test file runs in its own process, so clean-up only touches that file's rows.
const prefix = `E2E ${crypto.randomUUID().slice(0, 8)}`;
export const uniqueCustomer = () => `${prefix} ${crypto.randomUUID().slice(0, 8)}`;

export async function createShipment(
  staff: Awaited<ReturnType<typeof signIn>>,
  customer = uniqueCustomer(),
  promisedOn = '2099-12-31',
) {
  const { data, error } = await staff.rpc('create_shipment', {
    p_customer_name: customer,
    p_origin: 'Scranton',
    p_destination: 'Utica',
    p_contents: 'A4 copy paper',
    p_reams: 40,
    p_promised_on: promisedOn,
  });
  if (error) throw error;
  return data;
}

export async function recordStatus(
  staff: Awaited<ReturnType<typeof signIn>>,
  shipmentId: string,
  status: Database['public']['Enums']['shipment_status'],
  location = 'Binghamton depot',
  note = '',
) {
  return staff.rpc('record_shipment_status', {
    p_shipment_id: shipmentId,
    p_status: status,
    p_location: location,
    p_note: note,
  });
}

export async function removeTestShipments() {
  const { error } = await admin().from('shipments').delete().like('customer_name', `${prefix} %`);
  if (error) throw error;
}
