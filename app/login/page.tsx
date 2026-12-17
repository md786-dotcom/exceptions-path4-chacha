import type { Metadata } from 'next';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Staff sign in' };

export default function LoginPage() {
  return (
    <div className="narrow">
      <h1>Staff sign in</h1>
      <LoginForm />
    </div>
  );
}
