import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

function validateSuites(...args) {
  const result = spawnSync(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve('@playwright/test/cli')),
      'test',
      '--list',
      '--config=suite-validation/fixtures',
      ...args,
    ],
    { encoding: 'utf8' },
  );
  assert.ifError(result.error);
  return result;
}

test('suite validation includes inherited and disabled tests', () => {
  const result = validateSuites('--grep', 'valid suites');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Checked 3 tests for suite tags\. Missing: 0\./);
});

test('suite validation fails only for tests without a recognized suite', () => {
  const result = validateSuites();
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /suites\.spec\.ts:\d+:\d+ - Missing suite: untagged/);
  assert.match(result.stderr, /Missing suite: unknown suite/);
  assert.match(result.stdout, /Checked 5 tests for suite tags\. Missing: 2\./);
});
