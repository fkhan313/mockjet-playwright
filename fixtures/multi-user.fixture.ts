import { test as base, type Page, type BrowserContext } from '@playwright/test';
import { authFiles } from '../config/auth.config';
import type { UserRole } from './auth.fixture';

type MultiUserFixtures = {
  getPageAs: (role: UserRole) => Promise<Page>;
};

export const test = base.extend<MultiUserFixtures>({
  getPageAs: async ({ browser, baseURL }, use) => {
    const contexts: BrowserContext[] = [];

    const getPageAs = async (role: UserRole): Promise<Page> => {
      const context = await browser.newContext({
        baseURL,
        storageState:
          role === 'guest'
            ? { cookies: [], origins: [] }
            : authFiles[role],
      });

      contexts.push(context);

      return context.newPage();
    };

    try {
      await use(getPageAs);
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
    }
  },
});