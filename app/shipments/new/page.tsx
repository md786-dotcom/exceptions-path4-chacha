import type { Metadata } from 'next';
import Link from 'next/link';
import { requireStaff } from '@/lib/supabase/server';
import { NewShipmentForm } from './NewShipmentForm';

export const metadata: Metadata = { title: 'New shipment' };

export default async function NewShipmentPage() {
  await requireStaff();
  return (
    <div className="narrow">
      <p><Link href="/shipments">Back to the board</Link></p>
      <h1>New shipment</h1>
      <NewShipmentForm />
    </div>
  );
}
