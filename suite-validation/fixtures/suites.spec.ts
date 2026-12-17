import * as pw from '@playwright/test';
import { DEV, DO_NOT_RUN } from '../../base/tags';

const alias = pw.test;
const body = async (): Promise<void> => {
  throw new Error('Validation fixtures must only be collected, never executed.');
};

alias.describe('inherited', { tag: DEV }, () => {
  alias('child', body);
});
alias('disabled', { tag: DO_NOT_RUN }, body);
pw.test('untagged', body);
alias.skip('unknown suite', { tag: '@developer' }, body);
