'use client';

import { useActionState } from 'react';
import { Field } from '@/components/Field';
import { signIn } from './actions';

export function LoginForm() {
  const [problem, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="stack">
      {problem && <p role="alert" className="alert">{problem}</p>}
      <Field label="Email" name="email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" enterKeyHint="done" required />
      <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
