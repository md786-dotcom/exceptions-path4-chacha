'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import * as shipments from '@/lib/shipments';
import { createClient } from '@/lib/supabase/server';

/** A refused form, with what was typed so nobody has to type it again. */
export type FormState = (shipments.Refusal & { values: Record<string, string> }) | null;

const typed = (form: FormData) =>
  Object.fromEntries([...form].filter((entry): entry is [string, string] => typeof entry[1] === 'string'));

export async function createShipment(_previous: FormState, form: FormData): Promise<FormState> {
  const values = typed(form);
  const result = await shipments.createShipment(await createClient(), values);
  if (!result.ok) return { ...result, values };
  redirect(`/shipments/${result.value.id}`);
}

export async function recordStatus(shipmentId: string, _previous: FormState, form: FormData): Promise<FormState> {
  const values = typed(form);
  const result = await shipments.recordStatus(await createClient(), { ...values, shipmentId });
  if (!result.ok) return { ...result, values };
  revalidatePath('/shipments', 'layout');
  return null;
}
