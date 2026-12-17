# Tags

## Environments

Tags control which tests are run. We use this to differentiate different environments, which may have different capabilities.
Every test must have at least one suite from [base/tags.ts](../base/tags.ts), either directly or inherited
from an enclosing `test.describe()`. Prefer the exported constants as a single tag or an array.
Playwright also recognizes tags in test and group titles.

`npm run lint` and `npm run lint:ci` run `npm run lint:suites` after ESLint. This check uses Playwright
`--list` to collect tests without starting browsers or running test bodies. It checks the resolved tags
before execution filters are applied, including disabled tests. Missing suites fail the check locally
and in CI, including scheduled runs. There is no nightly fallback.
CI also tests the reporter against isolated examples outside the E2E test directory.

Use `{ tag: DO_NOT_RUN }` (`@do-not-run`) to disable a test. Playwright excludes it from local and CI runs
even when it inherits an active suite.

| Tag         | Base functionality | third-party systems | Login |
| ----------- | ------------------ | ------------------- | ----- |
| dev         | x                  |                     |       |
| stage       | x                  | x                   |       |
| stage-smoke |                    |                     | x     |

```sh
FRONTEND_URL='https://test.dev.spsh.dbildungsplattform.de/' npx playwright test -g "@stage-smoke"
```

To assign a tag to a test:

```typescript
// tests/example.spec.ts
import { DEV, STAGE } from '../base/tags';
test(`Example test`, { tag: [DEV, STAGE] }, async () => {});
```
