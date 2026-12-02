# Actions

## Structure

The actual workflow is in `run-playwright.yml`. This workflow can be used directly via "Run workflow" in Github's Actions GUI or from other workflows. Additionally we defined the following workflows, which function as triggers for the main workflow:

| file                                  | function                                                         |
| ------------------------------------- | ---------------------------------------------------------------- |
| `run-playwright-pullrequest-main.yml` | runs the workflow on push to any branch with an open PR to main. |
| `run-playwright-push-main.yml`        | runs the workflow after push to main                             |
| `run-playwright-scheduled.yml`        | runs the workflows on a schedule with different browsers         |

## Parameters of `run-playwright.yml`

| input                | meaning                                                                                                                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontendHostname`   | hostname of the frontend to test against                                                                                                                                                                                                                         |
| `test_tag`           | Playwright test tag selecting the tests to run (`dev`, `stage`, `stage-smoke`), default `dev`                                                                                                                                                                    |
| `browser`            | browser to use, default `chromium`                                                                                                                                                                                                                               |
| `playwright_git_ref` | Git branch or release tag of this repository to take the tests from, default `main`. Use the release tag (created together with the release tags of the other repositories) when testing a release or hotfix on Stage, so the tests match the deployed features. |
