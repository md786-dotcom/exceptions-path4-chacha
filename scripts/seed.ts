// Creates the staff account from .env.local, or updates it if it already exists.
import { createClient } from '@supabase/supabase-js';

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key, STAFF_EMAIL: email, STAFF_PASSWORD: password } = process.env;
if (!url || !key || !email || !password) throw new Error('Fill in every value in .env.local first. See .env.example.');
if (password.length < 12) throw new Error('STAFF_PASSWORD must be at least 12 characters.');

const { auth } = createClient(url, key, { auth: { persistSession: false } });
const account = { email, password, email_confirm: true, app_metadata: { role: 'staff' } };

const created = await auth.admin.createUser(account);
if (created.error?.code === 'email_exists') {
  const { data, error } = await auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const existing = data.users.find((user) => user.email === email.toLowerCase());
  if (!existing) throw new Error(`${email} exists but is not in the first 1000 accounts.`);
  const updated = await auth.admin.updateUserById(existing.id, account);
  if (updated.error) throw updated.error;
} else if (created.error) {
  throw created.error;
}
console.log(`${email} can now sign in as staff.`);
