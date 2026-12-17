// Demo: creates sample shipments and moves them along until all are delivered.
// It signs in as staff and follows the same rules as the website.
import { createClient } from '@supabase/supabase-js';
import { setTimeout as wait } from 'node:timers/promises';
import type { Database } from '../lib/database.types';
import { createShipment, getShipment, recordStatus, STATUS_LABELS } from '../lib/shipments';

const PAUSE_MS = 3000;
const site = process.env.SITE_URL ?? 'http://localhost:3000';
const orders = [
  ['Lackawanna County Schools', 'Scranton', 'Carbondale', 'A4 copy paper, 80 gsm', 400],
  ['Harper Collins Print Room', 'Scranton', 'New York', 'Letterhead, cream', 120],
  ['Dunmore High School', 'Scranton', 'Dunmore', 'Card stock, white', 60],
  ['Blue Cross of Pennsylvania', 'Utica', 'Harrisburg', 'A4 copy paper, recycled', 900],
  ['Prince Family Paper', 'Nashua', 'Scranton', 'Legal pads, yellow', 75],
] as const;
const depots = ['Binghamton depot', 'Wilkes-Barre hub', 'Allentown yard', 'Route 81 checkpoint', 'Albany sorting centre'];
const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]!;

const db = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false } },
);
const { error } = await db.auth.signInWithPassword({
  email: process.env.STAFF_EMAIL!,
  password: process.env.STAFF_PASSWORD!,
});
if (error) throw error;

const active = new Set<string>();
for (const [customerName, origin, destination, contents, reams] of orders) {
  const promisedOn = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const created = await createShipment(db, { customerName, origin, destination, contents, reams, promisedOn });
  if (!created.ok) throw new Error(created.message);
  active.add(created.value.id);
  console.log(`${customerName}: ${site}/track/${created.value.trackingNumber}`);
}

console.log('\nMoving shipments along. Press Ctrl+C to stop.\n');
while (active.size > 0) {
  await wait(PAUSE_MS);
  const id = pick([...active]);
  const shipment = await getShipment(db, id);
  const status = shipment && pick(shipment.nextStatuses);
  if (!shipment || !status) {
    active.delete(id);
    continue;
  }
  const location = status === 'delivered' ? shipment.destination : pick(depots);
  const recorded = await recordStatus(db, { shipmentId: id, status, location });
  console.log(`${shipment.customerName}: ${recorded.ok ? `${STATUS_LABELS[status]}, ${location}` : recorded.message}`);
}
console.log('\nEverything is delivered.');
process.exit(0); // the signed-in client would otherwise keep the process open
