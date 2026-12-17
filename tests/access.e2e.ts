// Everything here uses only the public key, as an attacker would.
import { afterAll, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { admin, colleague, createShipment, recordStatus, removeTestShipments, signIn, visitor } from './support.ts';

afterAll(removeTestShipments);

type Client = ReturnType<typeof visitor>;

const joinChannel = (client: Client, topic: string) =>
  new Promise<string>((resolve) => {
    client.channel(topic, { config: { private: true } }).subscribe((status) => resolve(status));
  });

async function expectNoAccess(client: Client, shipmentId: string) {
  const reads = {
    shipments: await client.from('shipments').select('*'),
    events: await client.from('shipment_events').select('*'),
    counts: await client.from('shipment_status_counts').select('*'),
    transitions: await client.from('shipment_status_transitions').select('*'),
  };
  for (const [name, { data }] of Object.entries(reads)) {
    expect(data ?? [], `${name} must not be readable`).toHaveLength(0);
  }

  expect((await client.from('shipments').update({ status: 'delivered' }).eq('id', shipmentId)).error).not.toBeNull();
  expect((await client.from('shipments').delete().eq('id', shipmentId)).error).not.toBeNull();
  expect((await recordStatus(client, shipmentId, 'in_transit')).error?.code).toBe('42501');
  await expect.poll(() => joinChannel(client, 'staff:shipments'), { timeout: 15_000 }).not.toBe('SUBSCRIBED');
}

describe('access rules', () => {
  test('a signed-out visitor cannot read, change or listen to shipments', async () => {
    const shipment = await createShipment(await colleague());
    const client = visitor();
    await expectNoAccess(client, shipment.id);
    await client.removeAllChannels();
  });

  test('a signed-in account that is not staff has no more access than a visitor', async () => {
    const shipment = await createShipment(await colleague());
    const email = `e2e-${crypto.randomUUID()}@example.com`;
    const password = crypto.randomUUID();
    const { data, error } = await admin().auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'staff' }, // the part of the profile a user can edit themselves
    });
    if (error) throw error;
    try {
      const client = await signIn(email, password);
      await expectNoAccess(client, shipment.id);
      await client.removeAllChannels();
    } finally {
      await admin().auth.admin.deleteUser(data.user.id);
    }
  });

  test('even staff cannot rewrite history or skip the status rules', async () => {
    const staff = await colleague();
    const shipment = await createShipment(staff);
    expect((await staff.from('shipment_events').delete().eq('shipment_id', shipment.id)).error).not.toBeNull();
    expect((await staff.from('shipment_events').update({ note: 'x' }).eq('shipment_id', shipment.id)).error).not.toBeNull();
    expect((await staff.from('shipments').update({ status: 'delivered' }).eq('id', shipment.id)).error).not.toBeNull();

    for (const status of ['in_transit', 'out_for_delivery', 'delivered'] as const) {
      expect((await recordStatus(staff, shipment.id, status)).error).toBeNull();
    }
    expect((await recordStatus(staff, shipment.id, 'in_transit')).error?.message).toBe('illegal_transition');
  });

  test('two people recording at once cannot both win', async () => {
    const staff = await colleague();
    const shipment = await createShipment(staff);
    await recordStatus(staff, shipment.id, 'in_transit');
    await recordStatus(staff, shipment.id, 'out_for_delivery');
    const results = await Promise.all(Array.from({ length: 5 }, () => recordStatus(staff, shipment.id, 'delivered')));
    expect(results.filter((result) => result.error === null)).toHaveLength(1);
  });

  test('tracking reveals one shipment, only by its exact number, and never the customer', async () => {
    const shipment = await createShipment(await colleague());
    const client = visitor();
    const { data } = await client.rpc('track_shipment', { p_tracking_number: shipment.tracking_number });
    expect(data).toMatchObject({ trackingNumber: shipment.tracking_number, status: 'created' });
    expect(JSON.stringify(data)).not.toContain(shipment.customer_name);
    expect(JSON.stringify(data)).not.toContain(shipment.id);

    for (const guess of ['%', 'DM-%', shipment.tracking_number.slice(0, -1), '']) {
      expect((await client.rpc('track_shipment', { p_tracking_number: guess })).data).toBeNull();
    }
  });

  test('a visitor can listen to a tracking channel but not send on it', async () => {
    const shipment = await createShipment(await colleague());
    const topic = `tracking:${shipment.tracking_number}`;
    const listener = visitor();
    let heard = 0;
    const joined = await new Promise<string>((resolve) => {
      listener
        .channel(topic, { config: { private: true } })
        .on('broadcast', { event: 'changed' }, () => { heard += 1; })
        .subscribe((status) => resolve(status));
    });
    expect(joined).toBe('SUBSCRIBED');

    const forger = visitor();
    const channel = forger.channel(topic, { config: { private: true, broadcast: { ack: true } } });
    await new Promise((resolve) => channel.subscribe(resolve));
    await channel.send({ type: 'broadcast', event: 'changed', payload: {} });

    // The genuine signal arrives after the forged one was sent, and is the only one heard.
    await recordStatus(await colleague(), shipment.id, 'in_transit');
    await expect.poll(() => heard, { timeout: 10_000 }).toBe(1);
    await Promise.all([listener.removeAllChannels(), forger.removeAllChannels()]);
  });
});

describe('the website', () => {
  test('an unknown tracking number gets a plain answer', async ({ app, screen }) => {
    await app.open('/');
    await screen.getByLabel('Tracking number').fill('DM-00000000000000000000');
    await screen.getByRole('button', 'Track shipment').tap();
    await expect(screen.getByRole('heading', 'We can’t find that shipment')).toBeVisible({ timeout: 10_000 });
  });

  test('a tracking number works in lower case with stray spaces', async ({ app, screen, browser }) => {
    const shipment = await createShipment(await colleague());
    await app.open('/');
    await screen.getByLabel('Tracking number').fill(`  ${shipment.tracking_number.toLowerCase()} `);
    await screen.getByRole('button', 'Track shipment').tap();
    await expect(browser).toHaveURL(`/track/${shipment.tracking_number}`, { timeout: 10_000 });
    await expect(screen.getByRole('status', 'Current status')).toHaveText('Created');
  });

  test('every page is sent with protective headers', async ({ app }) => {
    const response = await fetch(new URL('/', app.baseUrl));
    const csp = response.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('same-origin');
    expect(response.headers.get('x-powered-by')).toBeNull();
  });
});
