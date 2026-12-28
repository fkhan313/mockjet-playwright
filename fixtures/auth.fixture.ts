import { test as base } from '@playwright/test';
import { authFiles } from '../config/auth.config';

type UserRole = 'guest' | 'regular' | 'silver' | 'gold';

type TestOptions = {
  userRole: UserRole;
};

export const test = base.extend<TestOptions>({
  userRole: ['guest', { option: true }],

  storageState: async ({ userRole }, use) => {
    if (userRole === 'guest') {
      await use({
        cookies: [],
        origins: [],
      });

      return;
    }

    await use(authFiles[userRole]);
  },
});

export { expect } from '@playwright/test';