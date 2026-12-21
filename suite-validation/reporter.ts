import type { FullConfig, FullResult, Reporter, Suite, TestError } from '@playwright/test/reporter';
import { relative } from 'node:path';
import * as suites from '../base/tags';

const validTags = new Set(Object.values(suites));

export default class SuiteReporter implements Reporter {
  private missing = 0;

  public onBegin(_config: FullConfig, suite: Suite): void {
    const tests = suite.allTests();
    for (const test of tests) {
      if (test.tags.some((tag) => validTags.has(tag))) continue;

      this.missing++;
      const { file, line, column } = test.location;
      console.error(`${relative(process.cwd(), file)}:${line}:${column} - Missing suite: ${test.title}`);
    }
    console.log(`Checked ${tests.length} tests for suite tags. Missing: ${this.missing}.`);
  }

  public onError(error: TestError): void {
    console.error(error.stack ?? error.message ?? error.value);
  }

  public onEnd(result: FullResult): Promise<{ status: FullResult['status'] }> {
    return Promise.resolve({ status: this.missing > 0 ? 'failed' : result.status });
  }
}
