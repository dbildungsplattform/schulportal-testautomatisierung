# Schulportal Playwright, Doku für lokale Ausführung von den Tests

## Playwright lokal installieren

git clone https://github.com/dBildungsplattform/schulportal-testautomatisierung
cd schulportal-testautomatisierung
npm ci
npx playwright install --with-deps

## Entwicklungsumgebung

Empfohlen wird VS-Code

## Oft verwendetet Konsolenbefehle

### Code-Generator lokal starten:

#### npx playwright codegen https://main.dev.spsh.dbildungsplattform.de

#### npx playwright codegen https://SPSH-1234.dev.spsh.dbildungsplattform.de

#### npx playwright codegen https://spsh.staging.spsh.dbildungsplattform.de

#### npx playwright codegen https://localhost:8099/ --ignore-https-errors

### API generieren

Grundlage für die API-Generierung sind die Swagger Docs aus dem Backend (`dbildungs-iam-server`). Der Generator liest sie live von `http://localhost:9090/docs-json` (siehe `inputSpec` in `openapitools.json`). Es gibt keine lokale Kopie der Spec.

1. Java Runtime Environment lokal installieren.
2. Das Backend lokal starten, sodass `http://localhost:9090/docs-json` erreichbar ist.
3. Die Generierung ausführen:

`npm run generate-api`

Das Ergebnis wird nach `base/api/generated/` geschrieben.

### Tests lokal ausführen

#### Gegen das lokal gestartete Entwicklungssystem testen

Nach der Installation der npm-Abhängigkeiten und Playwright-Browser (siehe oben):

1. Das lokale Entwicklungssystem muss bereits laufen: Client unter `https://localhost:8099/`, Backend, Keycloak und die benötigten Dienste. Die Tests starten diese Dienste nicht selbst.
2. Auch privacyIDEA muss erreichbar und eingerichtet sein: Das globale Setup legt Test-Admins an und richtet für diese automatisch 2FA ein, auch bei Auswahl der Dev-Tests.
3. Lege im Root dieses Testprojekts eine `.env` mit folgenden Werten an:

```env
FRONTEND_URL=https://localhost:8099/
USER=ssuperadmin
PW="<Passwort des lokalen Dev-Seed-Benutzers>"
```

Das Passwort für `ssuperadmin` steht im Backend-Projekt in [02_person.json](https://github.com/dbildungsplattform/dbildungs-iam-server/blob/main/seeding/dev/01/02_person.json).
Die `.env` ist von Git ausgeschlossen. Falls der initiale Login-Benutzer bereits 2FA verwendet, ergänze dessen `OTP_SEED_B32`.

Die Konfiguration lädt zuerst `.env.dev` und danach `.env`. Werte aus `.env` überschreiben auch bereits gesetzte Umgebungsvariablen.
Eine `.env.local` wird **nicht automatisch geladen**; übernimm benötigte lokale Werte in `.env`.
Für `localhost` und `127.0.0.1` ignoriert Playwright HTTPS-Zertifikatsfehler automatisch. Eine Zertifikatsausnahme in Safari ist dafür nicht nötig.

Starte im Root dieses Testprojekts zunächst die Dev-Tests mit Chromium:

```bash
npx playwright test --project chromium -g "@dev" --headed
npx playwright test tests/navigation/Navigieren.spec.ts --project firefox --repeat-each=10 --max-failures=0
```

Mit `--headed` sind die Browserfenster sichtbar; ohne diese Option laufen die Tests im Hintergrund.
Für Safari-nahe Tests kannst du `--project webkit` verwenden. Das ist Playwrights WebKit, nicht die installierte Safari-Version; das globale Setup benötigt weiterhin Chromium.

Die Tests verändern lokale Daten. Das globale Teardown versucht anschließend, die angelegten Testdaten zu entfernen.
Den letzten Ergebnisbericht öffnest du mit `npx playwright show-report`.

#### Alle Tests mit einer beliebigen URL ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test
```

#### Alle Tests mit einem bestimmten Browser ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test --project chromium
```

#### Tracing aktivieren
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test --trace on
```

#### Alle Tests mit einem bestimmten Tag ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test -g "@dev"
```

#### Alle Tests mit einem bestimmten Stichwort ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test -g "Stichwort"
```

#### Alle Tests einer bestimmten Datei ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test Schule.spec.ts
```

#### Alle Tests OHNE ein bestimmtes Stichwort ausführen
```
USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test --grep-invert "Stichwort"
```

### Lokale Ausfuehrung gegen Stage (mit 2FA)

Um Tests lokal gegen Stage auszuführen, muss der initiale Login-User bereits ein konfiguriertes 2FA-Token haben, und der passende Seed muss lokal gesetzt sein.

1. Lege eine `.env`-Datei im Projekt-Root an (oder überschreibe die Variablen beim Start der Tests).
2. Setze mindestens die folgenden Variablen:

```env
USER="<stage-admin-username>"
PW="<stage-admin-password>"
FRONTEND_URL="<stage-url>"
OTP_SEED_B32="<base32-seed-of-the-users-2fa-token>"
```

3. Starte die Tests lokal, zum Beispiel:

```bash
npx playwright test --project=chromium
```

Hinweis: `global-setup` erstellt pro Worker dedizierte Admin-Accounts und konfiguriert für diese automatisch 2FA. Für den initialen Start ist entscheidend, dass der initiale `USER` auf Stage mit gütigem `OTP_SEED_B32` funktioniert.

#### debug-mode:

PWDEBUG=1 USER='xxx' PW='xxx' FRONTEND_URL='https://main.dev.spsh.dbildungsplattform.de/' npx playwright test -g "Einen Benutzer mit der Rolle Lehrkraft anlegen"

### Den letzten Report von der Testausführung öffnen:

npx playwright show-report

## AI Agents and MCP

### Copilot Instructions

The file `.github/copilot-instructions.md` in this repository is just a **placeholder**.
A Symlink has been created to use AGENTS.md as routing entry point and should work on every other computer after cloning the repo.

If the symlink should not work, re-create it with this command:
```bash
cd .github
rm copilot-instructions.md
ln -s ../AGENTS.md copilot-instructions.md
```

> **Why Symlink?** GitHub Copilot reads `.github/copilot-instructions.md` automatically.
> `AGENTS.md` is used by the Copilot Coding Agent and CLI as entry point.
> The Symlink ensures that both use the same file.

### Agent routing
`AGENTS.md` is the mandatory entry point for every AI coding session. It routes requests to specialized instruction files under `.github/instructions/`:

| Topic | Instruction file |
|---|---|
| Playwright / E2E / Page Objects / Fixtures | `testing_agent.md` |
| Frontend architecture reference (read-only for E2E authors) | `frontend_agent.md` |
| Code review / refactoring | `review_agent.md` |
| DevOps / CI / Docker / Helm / Workflows | `devops_agent.md` |
| Cross-repo / workspace-wide stack | `basic_stack.md` |


### Jira MCP server
A Jira MCP server is configured in `.vscode/mcp.json` using Dataport's [jira-mcp](https://git.dataport.de/dsaitools/dpaircoder/jira-mcp). It gives Copilot direct access to ticket data without leaving the editor.

Since `.vscode/mcp.json` is ignored by Git, an example for the MCP config lies in `.vscode/mcp.json.example`. Copy this example to your .vscode folder.

**Setup:**
1. Clone [jira-mcp](https://git.dataport.de/dsaitools/dpaircoder/jira-mcp) repository locally
2. move to cloned folder and run `poetry install`
3. copy environment variable file `cp .env.example .env`
4. Populate it with Jira URL and your Jira PAT (Personal Access Token):
  ```
  JIRA_URL=https://jira.example.com
  JIRA_PAT=your_personal_access_token_here
  ```
5. navigate to this repo and copy mcp.json to .vscode folder `cp .vscode/mcp.json.example .vscode/mcp.json`
6. Start the MCP server in VS Code -> Ctrl+Shift+P -> MCP: List Servers -> jira-mcp

**Usage:** In Copilot chat, reference a ticket by key (e.g. `SPSH-1234`) and Copilot will fetch the current ticket data via the MCP tool.

**Write access:** `jira-mcp` has no read-only mode and also exposes tools that modify Jira (create/update/transition issues, comments, test cases). `AGENTS.md` instructs agents to use them only on explicit request and after confirmation, but this is a prompt-level guardrail, not a technical restriction. To enforce read-only access:
- Disable the write tools in the Copilot chat tool picker (Configure Tools → `jira-mcp`).
- Do not enable auto-approval for `jira-mcp` tools, so every call needs manual confirmation.
- For strict enforcement, use a PAT of a Jira user that only has read permissions (a PAT inherits all permissions of its user).

## Umgebungen

Die Ladereihenfolge ist in `playwright.config.ts` konfiguriert:

1. `.env.dev` als Standardwerte, soweit die Variablen nicht bereits gesetzt sind.
2. `.env` als optionale lokale Konfiguration mit Vorrang vor allen bereits gesetzten Werten.

Andere Umgebungsdateien, etwa `.env.local` oder `.env.stage`, werden nicht automatisch geladen.
Prüfe vor jedem Lauf die Ziel-URL und Zugangsdaten, damit die Tests nur die beabsichtigte Umgebung verändern.

## ESLint ausführen

npm run lint

## Testdatenerstellung durch die Playwright-Tests

Generated test data uses `TAuto-PW-<token>-`, followed by an entity marker and random data. The 6-letter token is derived from the run ID, so each run and shard has its own namespace. Playwright initializes one `TEST_RUN_ID` before loading tests: a UUID locally, or `<repository_id>-<run_id>-<shard>` in CI. Global teardown deletes only data with the current run's and shard's prefix. See [test data generation and cleanup](docs/testdaten.md#run-and-shard-isolation) for details.

## Hinweise für die Entwicklung der Tests

### Während der Entwicklung nur einen Test markieren, der alleine ausgeführt wird(temporär only hinzufügen in dem Test)

test.only('2 Schulen nacheinander anlegen', async ({ page }: PlaywrightTestArgs) => {

## Definition Testsuiten

Die Testsuiten werden über Tags definiert. Siehe docs/tags.md
