import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import config from './playwright.config';

if (!process.argv.includes('--list')) {
  throw new Error('Suite validation is collection-only. Use npm run lint:suites.');
}

// Collect each test once, without browser projects or execution filters such as DO_NOT_RUN.
export default defineConfig({
  testDir: config.testDir,
  forbidOnly: true,
  reporter: [[fileURLToPath(new URL('./suite-validation/reporter.ts', import.meta.url))]],
});
