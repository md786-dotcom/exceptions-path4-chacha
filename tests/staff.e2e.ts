import { afterAll, describe, test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';
import { admin, colleague, createShipment, recordStatus, removeTestShipments, uniqueCustomer } from './support.ts';

afterAll(removeTestShipments);

describe('signing in', () => {
  test('a signed-out visitor is sent to sign in', async ({ app, browser }) => {
    await app.open('/shipments');
    await expect(browser).toHaveURL('/login');
  });

  test('a wrong password is refused', async ({ app, screen, browser }) => {
    await app.open('/login');
    await screen.getByLabel('Email').fill(credentials.user('staff').username);
    await screen.getByLabel('Password').fill('not-the-password');
    await screen.getByRole('button', 'Sign in').tap();
    await expect(screen.getByRole('alert').filter({ hasText: 'email or password' })).toBeVisible();
    await expect(browser).toHaveURL('/login');
  });

  test('an account that is not staff is refused with the same message', async ({ app, screen, browser }) => {
    const email = `e2e-${crypto.randomUUID()}@example.com`;
    const password = crypto.randomUUID();
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    try {
      await app.open('/login');
      await screen.getByLabel('Email').fill(email);
      await screen.getByLabel('Password').fill(password);
      await screen.getByRole('button', 'Sign in').tap();
      await expect(screen.getByRole('alert').filter({ hasText: 'email or password' })).toBeVisible();
      await app.open('/shipments');
      await expect(browser).toHaveURL('/login');
    } finally {
      await admin().auth.admin.deleteUser(data.user.id);
    }
  });

  test('signing out closes the board', async ({ app, screen, browser }) => {
    await app.open('/login');
    await screen.getByLabel('Email').fill(credentials.user('staff').username);
    await screen.getByLabel('Password').fill(credentials.user('staff').password);
    await screen.getByRole('button', 'Sign in').tap();
    await expect(browser).toHaveURL('/shipments', { timeout: 15_000 });
    await screen.getByRole('button', 'Sign out').tap();
    await expect(browser).toHaveURL('/login', { timeout: 10_000 });
    await app.open('/shipments');
    await expect(browser).toHaveURL('/login');
  });
});

describe('running shipments', { session: 'staff' }, () => {
  test('staff create a shipment and move it along', async ({ app, screen, browser }) => {
    const customer = uniqueCustomer();
    await app.open('/shipments/new');
    await screen.getByLabel('Customer').fill(customer);
    await screen.getByLabel('From').fill('Scranton');
    await screen.getByLabel('To').fill('Utica');
    await screen.getByLabel('Contents').fill('A4 copy paper');
    await screen.getByLabel('Reams').fill('40');
    await screen.getByLabel('Promised date').fill('2099-12-31');
    await screen.getByRole('button', 'Create shipment').tap();

    await expect(browser).toHaveURL(/\/shipments\/[0-9a-f-]{36}$/, { timeout: 15_000 });
    await expect(screen.getByRole('status', 'Current status')).toHaveText('Created');
    await expect(screen.getByRole('link', /^DM-[0-9A-F]{20}$/)).toBeVisible();

    await screen.getByLabel('New status').selectOption('In transit');
    await screen.getByLabel('Location').fill('Binghamton depot');
    await screen.getByRole('button', 'Record status').tap();
    await expect(screen.getByRole('status', 'Current status')).toHaveText('In transit', { timeout: 10_000 });
    await expect(screen.getByRole('list', 'Timeline')).toContainText('Binghamton depot');

    await app.open('/shipments');
    await expect(screen.getByRole('row').filter({ hasText: customer })).toContainText('In transit');
  });

  test('blank details are refused by the server', async ({ app, screen, browser }) => {
    await app.open('/shipments/new');
    await screen.getByLabel('Customer').fill('   ');
    await screen.getByLabel('From').fill('Scranton');
    await screen.getByLabel('To').fill('Utica');
    await screen.getByLabel('Contents').fill('A4 copy paper');
    await screen.getByLabel('Reams').fill('40');
    await screen.getByLabel('Promised date').fill('2099-12-31');
    await screen.getByRole('button', 'Create shipment').tap();
    await expect(screen.getByRole('alert').filter({ hasText: 'Customer' })).toBeVisible();
    await expect(browser).toHaveURL('/shipments/new');
    await expect(screen.getByLabel('Contents')).toHaveValue('A4 copy paper');
  });

  test('only legal next statuses are offered, and none once delivered', async ({ app, screen }) => {
    const staff = await colleague();
    const shipment = await createShipment(staff);
    await app.open(`/shipments/${shipment.id}`);
    await expect(screen.getByLabel('New status').getByRole('option')).toHaveText(['Choose a status', 'In transit', 'Delayed']);

    for (const status of ['in_transit', 'out_for_delivery', 'delivered'] as const) {
      expect((await recordStatus(staff, shipment.id, status)).error).toBeNull();
    }
    await app.open(`/shipments/${shipment.id}`);
    await expect(screen.getByRole('status', 'Current status')).toHaveText('Delivered');
    await expect(screen.getByRole('button', 'Record status')).toHaveCount(0);
  });

  test('a shipment past its promised date is marked late until it is delivered', async ({ app, screen }) => {
    const staff = await colleague();
    const customer = uniqueCustomer();
    const shipment = await createShipment(staff, customer, '2020-01-01');
    const row = screen.getByRole('row').filter({ hasText: customer });
    await app.open('/shipments');
    await expect(row).toContainText('Late');

    for (const status of ['in_transit', 'out_for_delivery', 'delivered'] as const) {
      await recordStatus(staff, shipment.id, status);
    }
    await app.open('/shipments');
    await expect(row).toContainText('Delivered');
    await expect(row).not.toContainText('Late');
  });
});
