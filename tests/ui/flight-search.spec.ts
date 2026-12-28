//import { expect } from '@playwright/test';
//import { test } from '../../fixtures/pages.fixture';
import { test, expect } from '../../fixtures';

test.describe('Flight Search', () => {
  test.use({ userRole: 'regular' });
  test('one way flight search', { tag: '@smoke' }, async ({ flightSearchPage }) => {
    await flightSearchPage.goToFlightSearchPage();
    await flightSearchPage.searchOneWayFlight('DFW', 'JFK');
    await flightSearchPage.page.waitForURL(/results\.html/);
    await expect(flightSearchPage.page).toHaveURL(/results\.html/);
    await expect(flightSearchPage.page.getByTestId('auth-menu-trigger')).toContainText(
      'Alex Rivera',
    );
  });
});
