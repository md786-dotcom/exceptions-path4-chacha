import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';

test.setup('staff sign in', { sessions: ['staff'] }, async ({ app, screen, session, browser }) => {
  const staff = credentials.user('staff');
  await app.open('/login');
  await screen.getByLabel('Email').fill(staff.username);
  await screen.getByLabel('Password').fill(staff.password);
  await screen.getByRole('button', 'Sign in').tap();
  await expect(browser).toHaveURL('/shipments', { timeout: 15_000 });
  await session.save('staff');
});
