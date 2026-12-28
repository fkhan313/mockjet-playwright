import { test, expect } from '../../fixtures';

test('verify multiple user sessions', async ({ getPageAs }) => {
  const regularPage = await getPageAs('regular');
  const silverPage = await getPageAs('silver');
  const goldPage = await getPageAs('gold');
  const guestPage = await getPageAs('guest');

  await regularPage.goto('/');
  await silverPage.goto('/');
  await goldPage.goto('/');
  await guestPage.goto('/');

  await expect(regularPage.getByTestId('auth-menu-trigger'))
    .toContainText('Alex Rivera');

  await expect(silverPage.getByTestId('auth-menu-trigger'))
    .toContainText('Morgan Lee');

  await expect(goldPage.getByTestId('auth-menu-trigger'))
    .toContainText('John Carter');

  await expect(guestPage.getByTestId('sign-in-link'))
    .toBeVisible();
});