'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const credentials = z.object({ email: z.email(), password: z.string().min(1).max(200) });
// The same words whether the account is unknown, the password is wrong or the person is not staff.
const REFUSED = 'That email or password is not right.';

export async function signIn(_previous: string | null, form: FormData): Promise<string | null> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return REFUSED;

  const db = await createClient();
  const { data, error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    return error.code === 'invalid_credentials' ? REFUSED : 'We couldn’t sign you in right now. Wait a minute, then try again.';
  }
  if (data.user.app_metadata.role !== 'staff') {
    await db.auth.signOut({ scope: 'local' });
    return REFUSED;
  }
  redirect('/shipments');
}

export async function signOut() {
  const db = await createClient();
  await db.auth.signOut({ scope: 'local' }); // this browser only
  redirect('/login');
}
