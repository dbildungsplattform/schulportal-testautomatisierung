import { RuleTester } from 'eslint';
import requireSuite from './require-suite.js';

const imports = "import { DEV, STAGE, DO_NOT_RUN } from '../base/tags';";

new RuleTester().run('require-suite', requireSuite, {
  valid: [
    `${imports} test('active', { tag: [DEV, STAGE] }, async () => {});`,
    `${imports} test('disabled', { tag: DO_NOT_RUN }, async () => {});`,
    "import { DEV as local } from '../base/tags'; test('alias', { tag: local }, runTest);",
    "test.skip(condition, 'reason'); test.fixme();",
    `${imports} test('explicit suite', { ...details, tag: DEV }, runTest);`,
    `${imports} test('explicit after dynamic key', { [key]: [], tag: DEV }, runTest);`,
    `${imports} test('literal keys', { ['tag']: DEV, ['annotation']: [] }, runTest);`,
    `import base from '@playwright/test';
     const custom = base.extend({});
     custom.describe('group', { tag: '@dev' }, () => { custom('inherited', runTest); });`,
    `test.describe('outer', { tag: '@stage-smoke' }, () => {
      test.describe('inner', () => {
        for (const name of names) test(name, async () => { test.skip(condition, 'reason'); });
      });
    });`,
  ],
  invalid: [
    "test('missing', async () => {});",
    "import check from '@playwright/test'; check('missing', runTest);",
    "const custom = test.extend({}); custom('missing', runTest);",
    `${imports} const details = { tag: [] }; test('overridden', { tag: DEV, ...details }, runTest);`,
    `${imports} const key = 'tag'; test('overridden', { tag: DEV, [key]: [] }, runTest);`,
    `${imports} const tag = 'annotation'; test('not a tag', { [tag]: DEV }, runTest);`,
    "test.only('focused', runTest);",
    "const title = 'skipped'; const runTest = async () => {}; test.skip(title, runTest);",
    `${imports} function group(DEV) { test('shadowed', { tag: DEV }, runTest); }`,
    "test('empty', { tag: [] }, async () => {});",
    "test('unknown', { tag: ['@other'] }, async () => {});",
    "const DEV = '@other'; test('wrong value', { tag: DEV }, async () => {});",
    "import { test as check } from '../base/fixtures'; check.skip('missing', async () => {});",
    `${imports} test.describe('group', { tag: DEV }, () => {}); test('outside', async () => {});`,
  ].map((code) => ({ code, errors: [{ messageId: 'missing' }] })),
});
