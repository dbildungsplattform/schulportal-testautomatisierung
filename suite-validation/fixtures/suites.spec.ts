import * as pw from '@playwright/test';
import { test } from '@playwright/test';
import { DEV, DO_NOT_RUN } from '../../base/tags';

const body = async (): Promise<void> => {
  throw new Error('Validation fixtures must only be collected, never executed.');
};

test.describe('valid suites', { tag: DEV }, () => {
  test('inherited', body);
  test('disabled despite inherited suite', { tag: DO_NOT_RUN }, body);
});
test('valid suites: disabled', { tag: DO_NOT_RUN }, body);
pw.test('untagged', body);
// Intentionally skipped to verify that skipped tests also require a valid suite.
test.skip('unknown suite', { tag: '@developer' }, body);
