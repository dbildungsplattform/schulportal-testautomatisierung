# Actions

## Structure

The actual workflow is in `run-playwright.yml`. This workflow can be used directly via "Run workflow" in Github's Actions GUI or from other workflows. Additionally we defined the following workflows, which function as triggers for the main workflow:

| file                                  | function                                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `run-playwright-pullrequest-main.yml` | runs the workflow on push to any branch with an open PR to main.                                          |
| `run-playwright-push-main.yml`        | runs the workflow after push to main                                                                      |
| `run-playwright-scheduled.yml`        | runs the workflows on a schedule with different browsers                                                  |
| `run-playwright-smoke-stage.yml`      | runs the stage smoke tests daily against Stage, using the tests of the release deployed there (see below) |

## Parameters of `run-playwright.yml`

| input                | meaning                                                                                                                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontendHostname`   | hostname of the frontend to test against                                                                                                                                                                                                                         |
| `test_tag`           | Playwright test tag selecting the tests to run (`dev`, `stage`, `stage-smoke`), default `dev`                                                                                                                                                                    |
| `browser`            | browser to use, default `chromium`                                                                                                                                                                                                                               |
| `playwright_git_ref` | Git branch or release tag of this repository to take the tests from, default `main`. Use the release tag (created together with the release tags of the other repositories) when testing a release or hotfix on Stage, so the tests match the deployed features. |

## Stage smoke test

`run-playwright-smoke-stage.yml` takes the Playwright tests from the release tag that is currently deployed on Stage instead of `main`, so tests for features that are not yet on Stage do not fail the run. It determines the release from the latest successful `staging / rollout` job of the `Rollout to Instances` workflow in `spsh-app-release`. That repository is private, so the secret `SPSH_APP_RELEASE_TOKEN` (fine-grained token with `Actions: read` on `dBildungsplattform/spsh-app-release`) is required.

If the release cannot be determined (secret missing, API error, no successful staging rollout, or the release tag does not exist in this repository), the run falls back to `main` and shows a warning.
