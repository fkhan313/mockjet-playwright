import { mergeTests } from '@playwright/test';
import { test as pageTest } from './pages.fixture';
import { test as authTest } from './auth.fixture';
import { test as multiUserTest } from './multi-user.fixture';

export const test = mergeTests(
  pageTest,
  authTest,
  multiUserTest
);

export { expect } from '@playwright/test';