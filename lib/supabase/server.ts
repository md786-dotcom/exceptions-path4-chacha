import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Database } from '@/lib/database.types';

export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(toSet) {
          try {
            for (const { name, value, options } of toSet) store.set(name, value, options);
          } catch {
            // Pages can't set cookies. proxy.ts already refreshed the session.
          }
        },
      },
    },
  );
}

/** For staff pages. The database checks again on every read and write. */
export async function requireStaff() {
  const db = await createClient();
  const { data } = await db.auth.getClaims(); // verifies the token's signature
  if (data?.claims.app_metadata?.role !== 'staff') redirect('/login');
  return db;
}
