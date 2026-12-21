import { defineConfig } from '@playwright/test';
import validation from '../../playwright.suites.config';

export default defineConfig({ ...validation, testDir: '.' });
