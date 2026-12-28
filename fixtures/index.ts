// fixtures/index.ts
import { mergeTests } from '@playwright/test';
import { test as pageTest } from './pages.fixture';
import { test as authTest } from './auth.fixture';

export const test = mergeTests(pageTest, authTest);
export { expect } from '@playwright/test';
