import { afterAll, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { colleague, createShipment, recordStatus, removeTestShipments, uniqueCustomer } from './support.ts';

afterAll(removeTestShipments);

// Survives client-side refreshes but not a page load, so it proves nothing was reloaded.
const markPage = () => (document.documentElement.dataset.openedOnce = 'yes');
const pageMark = () => document.documentElement.dataset.openedOnce ?? 'reloaded';

describe('live updates', () => {
  test('a customer watching the tracking page sees a new status without reloading', async ({ app, screen, browser }) => {
    const staff = await colleague();
    const shipment = await createShipment(staff);

    await app.open(`/track/${shipment.tracking_number}`);
    await expect(screen.getByRole('status', 'Current status')).toHaveText('Created');
    await expect(screen.getByRole('status', 'Connection')).toHaveText('Live', { timeout: 15_000 });
    await browser.evaluate(markPage);

    const { error } = await recordStatus(staff, shipment.id, 'in_transit', 'Binghamton depot', 'Left on the 9am truck');
    expect(error).toBeNull();

    await expect(screen.getByRole('status', 'Current status')).toHaveText('In transit', { timeout: 10_000 });
    await expect(screen.getByRole('list', 'Timeline')).toContainText('Binghamton depot');
    await expect(screen.getByRole('list', 'Timeline')).toContainText('Left on the 9am truck');
    expect(await browser.evaluate(pageMark)).toBe('yes');
  });

  test('the staff board shows a colleague\'s new shipment and its status changes without reloading', { session: 'staff' }, async ({ app, screen, browser }) => {
    const staff = await colleague();
    const customer = uniqueCustomer();

    await app.open('/shipments');
    await expect(screen.getByRole('status', 'Connection')).toHaveText('Live', { timeout: 15_000 });
    await browser.evaluate(markPage);

    const shipment = await createShipment(staff, customer);
    const row = screen.getByRole('row').filter({ hasText: customer });
    await expect(row).toContainText('Created', { timeout: 10_000 });

    await recordStatus(staff, shipment.id, 'in_transit');
    await recordStatus(staff, shipment.id, 'missing');
    await expect(row).toContainText('Missing', { timeout: 10_000 });
    expect(await browser.evaluate(pageMark)).toBe('yes');
  });
});
