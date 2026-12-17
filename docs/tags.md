# Tags

## Environments

Tags control which tests are run. We use this to differentiate different environments, which may have different capabilities.
Every test must have at least one suite from [base/tags.ts](../base/tags.ts), either directly or inherited
from an enclosing `test.describe()`. Use named imports and pass a single tag or an array. Missing suites
fail `npm run lint:ci`, including on scheduled runs. When spreading options, put `tag` last
(`{ ...details, tag: DEV }`) so the spread cannot override it.

`npm run lint:ci` also runs the rule tests. Run `node --test eslint-rules/require-suite.test.js` to check them separately.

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
