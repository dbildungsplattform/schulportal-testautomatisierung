# Testdaten

Diese Übersicht beschreibt, wie in diesem Projekt Testdaten für Playwright-Tests erstellt, verwendet und wieder aufgeräumt werden.

## Grundprinzipien

- **Testdaten werden ausschließlich über die Backend-API angelegt**, nicht über die UI. Damit bleiben Tests schnell, stabil und unabhängig von UI-Änderungen.
- **UI wird nur für das tatsächliche Testszenario verwendet** (z. B. Login, Navigation, das zu prüfende Verhalten).
- **Testdaten werden im `beforeEach` erstellt – nicht mitten im eigentlichen Testablauf.** Der Testkörper enthält nur das zu prüfende Verhalten und die Assertions.
- **Das globale Teardown räumt die Testdaten nach dem Testlauf auf** (siehe Abschnitt „Aufräumen").
- **Generierte Namen tragen den Präfix `TAuto-PW-…`**, damit Testdaten erkennbar und im Notfall zentral aufräumbar sind.
- **Eindeutigkeit:** Vornamen, Nachnamen, Rollennamen, Klassen- und Schulnamen werden mit Faker und Zufallssuffix generiert, um Kollisionen bei parallelen Tests zu vermeiden.

## Verzeichnisse und Bausteine

| Pfad                                                                                                                                                                                                      | Zweck                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [base/api/](../base/api)                                                                                                                                                                                  | Wrapper um die generierten OpenAPI-Clients (Personen, Organisationen, Rollen, Service-Provider, Personenkontext, 2FA). Hier liegen die High-Level-Funktionen zum Anlegen/Löschen von Testdaten. |
| [base/api/generated/](../base/api/generated)                                                                                                                                                              | Aus `openapispec.json` per `openapi-generator` erzeugter TypeScript-Client. **Nicht manuell editieren.**                                                                                        |
| [base/api/playwrightFetchAdapter.ts](../base/api/playwrightFetchAdapter.ts)                                                                                                                               | Adapter, damit der OpenAPI-Client `page.request.fetch` von Playwright verwendet (nutzt damit den Login-Cookie der Page).                                                                        |
| [base/utils/generateTestdata.ts](../base/utils/generateTestdata.ts)                                                                                                                                       | Generatoren für Vorname, Nachname, Rollenname, Klassenname, Schulname, KoPers-Nr, Dienststellen-Nr, Datumswerte.                                                                                |
| [base/testHelperDeleteTestdata.ts](../base/testHelperDeleteTestdata.ts)                                                                                                                                   | Hilfsfunktionen zum Löschen von Personen/Rollen/Klassen über die API.                                                                                                                           |
| [base/organisation.ts](../base/organisation.ts), [base/rollen.ts](../base/rollen.ts), [base/sp.ts](../base/sp.ts), [base/rollentypen.ts](../base/rollentypen.ts), [base/merkmale.ts](../base/merkmale.ts) | Konstanten für vorhandene Schulen, Standardrollen, Service-Provider, Rollentypen und Merkmale.                                                                                                  |
| [tests/helpers/](../tests/helpers)                                                                                                                                                                        | Wiederverwendbare High-Level-Setups (z. B. [prepareAndLoginUserWithPermissions.ts](../tests/helpers/prepareAndLoginUserWithPermissions.ts)).                                                    |

## API-Wrapper im Überblick

Alle Wrapper folgen demselben Muster: Sie konstruieren den passenden OpenAPI-Client mit dem Playwright-Fetch-Adapter, rufen den Endpunkt auf, prüfen den HTTP-Status mit `expect(...).toBe(2xx)` und liefern eine schlanke Datenstruktur zurück.

### Personen ([base/api/personApi.ts](../base/api/personApi.ts))

- `createPerson(page, { organisationId, rolleId, ... })` – legt eine Person mit einer bestehenden Rolle an. Unterstützt optional eine Klasse und eine zweite Rolle (`secondaryRolleId`) an derselben Schule/Klasse.
- `createUserWithLernRollenInKlassen(page, { schuleId, lernRolleKlassen, ... })` – erstellt Schüler-Kontexte in **einem CREATE** mit Schule/Rolle plus Klasse/Rolle-Tupeln; unterstützt gleiche und unterschiedliche Lern-Rollen über Klassen.
- `createPersonWithPersonenkontext(page, organisationName, rolleName, …)` – Name-basierte Lookup-Grenze: löst Organisation und Rolle per Name auf und legt die Person an.
- `createRolleAndPersonWithPersonenkontext(page, { organisationId | organisationName, rollenArt, ... })` – legt **eine eigene Rolle** + Person an (Standardweg, wenn ein Test isolierte Rechte benötigt). Für `rollenArt: LERN` ist `klasseId` verpflichtend.
- `createTeacherAndLogin(page)` – Convenience: Lehrkraft mit Email/Kalender/Adressbuch anlegen und direkt einloggen.
- `addOrganisationenToPerson(page, personId, organisationIds[], rolleId)` – fügt einer Person eine oder mehrere Organisationen mit derselben Rolle hinzu.
- `setTimeLimitPersonenkontext(...)`, `lockPerson(...)`, `setInbetriebnahmePasswort(...)`, `removeAllPersonenkontexte(...)`, `getEmailByPersonId(...)`, `getPersonId(...)`, `deletePerson(...)`.

### Organisationen / Klassen ([base/api/organisationApi.ts](../base/api/organisationApi.ts))

- `createSchule(page, name, kennung?)` – legt eine Schule unterhalb von „Öffentliche Schulen Land SH" an. **Standardweg für neue Tests:** Schulen werden pro Test mit `createSchule(page, generateSchulname(), generateDienststellenNr())` frisch angelegt. Die statischen Konstanten `testschuleName` und `ersatzTestschuleName` aus [base/organisation.ts](../base/organisation.ts) dürfen für neue Tests **nicht** mehr verwendet werden; bei Refactorings sind sie durch frisch erzeugte Schulen zu ersetzen.
- `getOrganisationId(page, name)` – Schul-/Organisations-ID per Name auflösen (nur für Schulen sinnvoll, die nicht selbst angelegt wurden, z. B. `landSH`).
- `createOrganisation(page, params)` – generischer Anker für individuelle Organisationen.
- `createKlasse(page, schuleId, name)` – legt eine Klasse zu einer Schule an.
- `getKlasseId(page, name)`, `deleteKlasse(page, klasseId)`.

### Rollen ([base/api/rolleApi.ts](../base/api/rolleApi.ts))

- `createRolle(page, rollenArt, organisationId, rolleName, merkmale?)` – legt eine neue Rolle an.
- `addServiceProvidersToRolle(page, rolleId, serviceProviderIds)` – ordnet Service-Provider zu (Email, Kalender, Adressbuch, Schulportal-Administration usw.).
- `getRolleId(page, name)`, `deleteRolle(page, rolleId)`.

### Service-Provider ([base/api/serviceProviderApi.ts](../base/api/serviceProviderApi.ts))

- `getServiceProviderId(page, name, schulstrukturknotenOfRolle, rollenArt)` und `getServiceProviderIds(page, names[])` – IDs für `email`, `kalender`, `adressbuch`, `Schulportal-Administration` etc. (Konstanten in [base/sp.ts](../base/sp.ts)).

## Run and shard isolation

[playwright.config.ts](../playwright.config.ts) calls `initializeTestRunId()` before setup or spec loading, including test-data generation at module scope. Setup, workers, and teardown share the same `TEST_RUN_ID` through the process environment.

- Local runs generate a UUID once when `TEST_RUN_ID` is unset.
- CI supplies `<repository_id>-<run_id>-<shard>`. The repository ID separates callers from different repositories (`schulportal-client`, `dbildungs-iam-server`, `dbildungs-iam-keycloak` and this repository), which may test against the same environment; the shard separates the parallel matrix jobs of one run. Rerun attempts share the namespace: they never run concurrently, and an attempt cleans up leftovers of a cancelled previous attempt. If a workflow run ever calls `run-playwright.yml` more than once, add the distinguishing inputs (e.g. browser, tag) to the ID.
- Explicit IDs must contain only ASCII letters, digits, underscores, and hyphens. Never reuse an ID across independent runs; when running several shards in parallel with an explicit ID, include the shard in the ID.
- `getTestDataPrefix()` in [generateTestdata.ts](../base/utils/generateTestdata.ts) is the single source for generation and cleanup of all entity types: `TAuto-PW-<token>-`.
- The token encodes a SHA-256 hash of the run ID as 6 uppercase letters (26^6 ≈ 309 million values). It only has to separate runs and shards that are active against the same environment at the same time; with about 15 concurrent namespaces, the collision probability is about 1 in 3 million. Letters only, because usernames are derived from the ASCII letters of the name.
- The short prefix keeps generated Schulnamen at 29 characters, below the 30-character truncation in the person details view, and leaves room for the surname within privacyIDEA's username limit.
- Generators resolve the namespace when called, not when imported. Neither generators nor teardown create a missing run ID.

Entity-specific markers and random suffixes remain part of generated names. Numeric fields such as KoPers-Nr and Dienststellen-Nr retain their existing formats. Email local parts stay within 64 characters, including the namespace. `generateNachname(suffix?)` reduces the Faker surname to ASCII letters and shortens it so the derived username (first letter of the Vorname plus the Nachname) stays within privacyIDEA's 40-character limit; an optional suffix is included in that budget.


## Generatoren ([base/utils/generateTestdata.ts](../base/utils/generateTestdata.ts))

Examples below use the token `KQBXMD`; each run and shard gets its own token.

| Function                                                    | Example output                                    |
| ----------------------------------------------------------- | ------------------------------------------------- |
| `generateVorname()`                                          | `TAuto-PW-KQBXMD-VLaraXyz`                           |
| `generateNachname()`                                         | `TAuto-PW-KQBXMD-NMeyerAbc`                          |
| `generateRolleName()`                                        | `TAuto-PW-KQBXMD-R-fluminoQwe`                       |
| `generateKlassenname()`                                      | `TAuto-PW-KQBXMD-K-fluminorQwe`                      |
| `generateSchulname()`                                        | `TAuto-PW-KQBXMD-S-fluminorQwe`                      |
| `generateAngebotname()`                                      | `TAuto-PW-KQBXMD-A-fluminorQwe`                      |
| `generateEmailAddress()`                                    | `TAuto-PW-KQBXMD-E-Lara@example.orgXyz`              |
| `generateKopersNr()`                                         | `081512345678`                                    |
| `generateDienststellenNr()`                                  | `012345678`                                       |
| `generateCurrentDate({ days, months })` / `formatDateDMY(date)` | Date helpers (for example Befristung)              |

## Aufräumen

[Global teardown](../tests/global-teardown.ts) searches all entity types only by the complete current prefix (`TAuto-PW-<token>-`), including its trailing separator. Search results are treated as owned by that namespace. Missing or invalid run IDs abort cleanup before a browser is opened; cleanup never falls back to a broad `TAuto-PW` search.

Deletion order remains Personen, Rollen, Angebote (including their Rollenerweiterungen), Klassen, and Schulen. Unprefixed Klassen are deleted only beneath Schulen returned by the namespaced search. Renamed entities must retain the namespace; tests using other names must track and delete their own resource IDs. Cleanup of abandoned runs is separate and is not performed by normal teardown. New tests should not duplicate this lifecycle with an `afterEach` cleanup.

Ein `afterEach`-Cleanup ist nur bei einer ausdrücklich begründeten Ausnahme erforderlich, wenn Daten noch innerhalb desselben Testlaufs entfernt werden müssen. Dann können die folgenden Hilfsfunktionen verwendet werden:

```ts
let usernames: string[] = [];
let rolleIds: string[] = [];

test.afterEach(async ({ page }) => {
  if (usernames.length > 0) {
    await deletePersonenBySearchStrings(page, usernames);
    usernames = [];
  }
  if (rolleIds.length > 0) {
    await deleteRolleById(rolleIds, page);
    rolleIds = [];
  }
});
```

Hilfsfunktionen in [base/testHelperDeleteTestdata.ts](../base/testHelperDeleteTestdata.ts):

- `deletePersonById(personIds[], page)` / `deletePersonBySearchString(page, search)` / `deletePersonenBySearchStrings(page, search[])`
- `deleteRolleById(rolleIds[], page)` / `deleteRolleByName(rolleNamen[], page)`
- `deleteKlasseByName(klassenNamen[], page)`

Dynamisch angelegte Schulen werden vom globalen Teardown gelöscht. Deshalb werden Schulen für neue Tests mit `createSchule(page, generateSchulname(), generateDienststellenNr())` angelegt; feste Test-Schulen aus [base/organisation.ts](../base/organisation.ts) sind dafür nicht zu verwenden.

## Praxisbeispiele

### Beispiel 1: Lehrkraft mit eigener Rolle anlegen

Beispiel aus [tests/personen/PersonBearbeiten.spec.ts](../tests/personen/PersonBearbeiten.spec.ts):

```ts
const schuleName: string = generateSchulname();
const schuleId: string = await createSchule(page, schuleName, generateDienststellenNr());
const userInfoLehrer = await createRolleAndPersonWithPersonenkontext(page, {
  organisationId: schuleId,
  rollenArt: typeLehrer,
  familienname: generateNachname(),
  vorname: generateVorname(),
  serviceProviderNames: [email],
  rollenName: generateRolleName(),
});
usernames.push(userInfoLehrer.username);
rolleIds.push(userInfoLehrer.rolleId);
```

Hier wird eine neue Schule und darauf eine neue Rolle (`typeLehrer`) mit Service-Provider „email" erzeugt und gleich eine Person darauf gesetzt. Die IDs der neu erstellten Schule und Klasse sollten an nachfolgende API-Helper weitergegeben werden.

### Beispiel 2: Person mit bestehender Rolle und Schule

Aus [tests/LandesbedienstetenSuchenUndHinzufuegen.spec.ts](../tests/LandesbedienstetenSuchenUndHinzufuegen.spec.ts):

```ts
const schuladmin: UserInfo = await createPersonWithPersonenkontext(page, testschuleName, schuladminOeffentlichRolle);
```

Nutzt eine **bereits existierende** Rolle und Schule (per Name aufgelöst). Geeignet, wenn keine spezielle Rechte-Konstellation gebraucht wird.

### Beispiel 3: Person mit zweiter Schule

```ts
const primarySchuleId = await getOrganisationId(page, primarySchuleName);
const secondSchuleId = await getOrganisationId(page, secondSchuleName);
const rolleId = await getRolleId(page, rolle);
await addOrganisationenToPerson(page, schuladmin.personId, [primarySchuleId, secondSchuleId], rolleId);
```

### Beispiel 4: User mit konkreten Systemrechten + Login

Über den Helper [tests/helpers/prepareAndLoginUserWithPermissions.ts](../tests/helpers/prepareAndLoginUserWithPermissions.ts):

```ts
await prepareAndLoginUserWithPermissions(page, [
  RollenSystemRechtEnum.PersonenVerwalten,
  RollenSystemRechtEnum.KlassenVerwalten,
]);
```

Der Helper legt Rolle + Person an, vergibt die Rechte sequentiell (optimistic locking!), fügt eine zweite Schule zu, loggt aus, loggt mit dem neuen User ein und führt den initialen Passwortwechsel durch.

## Entscheidungshilfe: Welche Funktion wann?

| Bedarf                                                                   | Empfohlene Funktion                                                                                           |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Person an existierender Rolle/Schule                                     | `createPersonWithPersonenkontext`                                                                             |
| Person + neue, isolierte Rolle (eigene Rechte/Merkmale/Service-Provider) | `createRolleAndPersonWithPersonenkontext`                                                                     |
| Schüler mit mehreren Klassen/Rollen in einem CREATE                       | `createUserWithLernRollenInKlassen`                                                                            |
| Komplette Lehrkraft inkl. Login                                          | `createTeacherAndLogin`                                                                                       |
| Person mit definierten Systemrechten + Login                             | `prepareAndLoginUserWithPermissions`                                                                          |
| Klasse zu einer Schule                                                   | `createKlasse`                                                                                                |
| Mehrere Klassen + Schüler                                                | [tests/helpers/createKlassenAndSchuelerForSchulen.ts](../tests/helpers/createKlassenAndSchuelerForSchulen.ts) |
| Schule (nur in Ausnahmefällen)                                           | `createSchule` / `createOrganisation`                                                                         |

## Wichtige Constraints

- **Schüler-Setups brauchen immer Schule + Klasse(n):**
  - Für `rollenArt: LERN` ist bei `createRolleAndPersonWithPersonenkontext` eine `klasseId` verpflichtend.
  - Für mehrere Klassen/Rollen verwende `createUserWithLernRollenInKlassen(...)` statt nachträglicher Kontext-Rezepte.
- **Schulen werden für neue Tests dynamisch erzeugt** (`createSchule(...)`) und vom globalen Teardown über den Prefix bereinigt; feste Schulen aus [base/organisation.ts](../base/organisation.ts) sind für neue Tests nicht zu verwenden.
- **Systemrechte für Rollen sequentiell setzen** (Server nutzt optimistic locking auf der Rolle).
- **Befristungs-Pflichtfeld:** Für Rollen mit Merkmal `befristungPflicht` wird in `createPerson` automatisch eine Befristung von 6 Monaten gesetzt.
- **Login mit Test-User:** Nach `createPerson…` muss der Initial-Passwortwechsel durchlaufen werden – dafür gibt es `loginNewUserWithPasswordChange(username, password)` auf der `LoginViewPage`.
- **API nutzt den Page-Cookie:** Aufrufe laufen über [playwrightFetchAdapter.ts](../base/api/playwrightFetchAdapter.ts), die `Page` muss also bereits eingeloggt sein (typisch: `loginAndNavigateToAdministration(page)` als Landesadmin).
