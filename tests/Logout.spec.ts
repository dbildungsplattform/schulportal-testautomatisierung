import { expect, test, type Dialog, type Page, type Request, type Route } from '@playwright/test';
import {
  OrganisationsTyp,
  RollenSystemRechtEnum,
  TraegerschaftTyp,
  UserinfoResponseToJSON,
  type FeatureFlagResponse,
  type OrganisationResponse,
  type UserinfoResponse,
} from '../base/api/generated';
import { DEV, STAGE } from '../base/tags';
import { SchuleEditViewPage } from '../pages/admin/organisationen/schulen/SchuleEditView.page';
import { HeaderPage } from '../pages/components/Header.page';
import { LogoutViewPage } from '../pages/LogoutView.page';
import { UnknownUserErrorViewPage } from '../pages/UnknownUserErrorView.page';

const schoolId: string = '00000000-0000-4000-8000-000000000331';
const schoolPath: string = `/admin/schulen/${schoolId}/edit`;
const csrfToken: string = 'logout-regression-csrf-token';

interface RecordedAuthRequests {
  csrfTokenRequests: Request[];
  logoutCsrfTokenRequests: Request[];
  logoutRequests: Request[];
}

async function mockLogoutBackend(
  page: Page,
  initiallyAuthenticated: boolean,
  failFirstCsrfTokenRequest: boolean = false,
): Promise<RecordedAuthRequests> {
  let authenticated: boolean = initiallyAuthenticated;
  const csrfTokenRequests: Request[] = [];
  const logoutCsrfTokenRequests: Request[] = [];
  const logoutRequests: Request[] = [];
  const schultraeger: OrganisationResponse = {
    id: '00000000-0000-4000-8000-000000000332',
    administriertVon: null,
    zugehoerigZu: null,
    kennung: null,
    name: 'Logout-Test-Schultraeger',
    namensergaenzung: null,
    kuerzel: 'LT',
    typ: OrganisationsTyp.Traeger,
    traegerschaft: TraegerschaftTyp._01,
    itslearningEnabled: false,
    version: 1,
    emailAdress: 'schultraeger@example.invalid',
  };
  const schule: OrganisationResponse = {
    ...schultraeger,
    id: schoolId,
    administriertVon: schultraeger.id,
    zugehoerigZu: schultraeger.id,
    kennung: '1234567',
    name: 'Logout-Test-Schule',
    typ: OrganisationsTyp.Schule,
  };
  const userinfo: UserinfoResponse = {
    sub: '00000000-0000-4000-8000-000000000333',
    personId: '00000000-0000-4000-8000-000000000334',
    name: 'Logout Test',
    givenName: 'Logout',
    familyName: 'Test',
    middleName: null,
    preferredUsername: 'logout-test',
    profile: null,
    picture: null,
    website: null,
    email: null,
    emailVerified: null,
    zoneinfo: null,
    locale: null,
    phoneNumber: null,
    updatedAt: null,
    passwordUpdatedAt: null,
    personenkontexte: [
      {
        organisation: schule,
        rolle: { systemrechte: [RollenSystemRechtEnum.SchulenVerwalten], serviceProviderIds: [] },
      },
    ],
    acr: 'gold',
    timeLimits: [],
  };

  await page.route('**/api/**', async (route: Route): Promise<void> => {
    const request: Request = route.request();
    const path: string = new URL(request.url()).pathname;
    switch (path) {
      case '/api/config':
        await route.fulfill({
          json: {
            rolleBearbeitenEnabled: false,
            befristungBearbeitenEnabled: false,
            rolleErweiternEnabled: false,
            setUemPasswordEnabled: false,
            schulischeAngeboteErstellen: false,
          } satisfies FeatureFlagResponse,
        });
        return;
      case '/api/auth/logininfo':
        await route.fulfill({
          status: authenticated ? 200 : 401,
          json: authenticated ? UserinfoResponseToJSON(userinfo) : { message: 'Unauthenticated' },
        });
        return;
      case '/api/auth/csrf-token':
        csrfTokenRequests.push(request);
        if (failFirstCsrfTokenRequest && csrfTokenRequests.length === 1) {
          await route.fulfill({ status: 500, json: { message: 'CSRF token temporarily unavailable' } });
          return;
        }
        await route.fulfill({
          status: authenticated ? 200 : 401,
          json: authenticated ? { csrfToken } : { message: 'Unauthenticated' },
        });
        return;
      case '/api/auth/logout/csrf-token':
        logoutCsrfTokenRequests.push(request);
        if (authenticated) {
          await route.fulfill({ json: { csrfToken } });
        } else {
          await route.fulfill({ status: 204 });
        }
        return;
      case '/api/rolle/systemrechte':
        await route.fulfill({ json: [] });
        return;
      case `/api/organisationen/${schoolId}`:
        await route.fulfill({ json: schule });
        return;
      case '/api/organisationen/parents-by-ids':
        await route.fulfill({ json: { parents: [schultraeger] } });
        return;
      case '/api/organisationen/root/children':
        await route.fulfill({ json: [schultraeger] });
        return;
      case '/api/auth/logout':
        logoutRequests.push(request);
        if (authenticated && new URLSearchParams(request.postData() ?? '').get('csrfToken') !== csrfToken) {
          await route.fulfill({ status: 400, json: { message: 'Invalid CSRF token' } });
          return;
        }
        authenticated = false;
        await route.fulfill({ status: 302, headers: { location: '/' } });
        return;
      default:
        await route.abort();
        throw new Error(`Unexpected backend request in logout regression: ${request.method()} ${path}`);
    }
  });

  return { csrfTokenRequests, logoutCsrfTokenRequests, logoutRequests };
}

test.describe('Logout', () => {
  test('Abgebrochener Logout erhält ungespeicherte Änderungen', { tag: [DEV, STAGE] }, async ({ page }) => {
    const { logoutRequests }: RecordedAuthRequests = await mockLogoutBackend(page, true);
    let pendingRootRequest: Route | undefined;
    await page.route('**/api/organisationen/root/children', (route: Route): void => {
      pendingRootRequest = route;
    });
    await page.goto(schoolPath);
    const schule: SchuleEditViewPage = await new SchuleEditViewPage(page).waitForPageLoad();
    const changedName: string = 'Nicht gespeicherte Schule';
    await schule.changeNameWithoutSaving(changedName);

    const header: HeaderPage = new HeaderPage(page);
    await header.requestLogout();
    await schule.cancelUnsavedChanges();

    await expect(page).toHaveURL(new RegExp(`${schoolPath}$`));
    await schule.assertSchulname(changedName);
    await header.checkIfIconsAreVisible();
    expect(logoutRequests).toHaveLength(0);

    // A late API failure must still redirect to login after the cancelled logout.
    await expect.poll((): Route | undefined => pendingRootRequest).toBeDefined();
    if (!pendingRootRequest) {
      throw new Error('The pending organisation request was not captured');
    }
    await page.route('**/api/auth/login?**', async (route: Route): Promise<void> => {
      await route.fulfill({ contentType: 'text/html', body: 'Login redirect' });
    });
    page.once('dialog', async (dialog: Dialog): Promise<void> => {
      await dialog.accept();
    });
    const loginRedirect: Promise<Request> = page.waitForRequest(
      (request: Request): boolean => new URL(request.url()).pathname === '/api/auth/login',
    );
    await pendingRootRequest.fulfill({ status: 401, json: { message: 'Session expired' } });
    await loginRedirect;
    await expect(page).toHaveURL(/\/api\/auth\/login\?redirectUrl=/);
  });

  test('Unbekannter Benutzer kann sich ohne CSRF-Token abmelden', { tag: [DEV, STAGE] }, async ({ page }) => {
    const { logoutRequests }: RecordedAuthRequests = await mockLogoutBackend(page, false);
    await page.goto('/login-error');
    const errorPage: UnknownUserErrorViewPage = await new UnknownUserErrorViewPage(page).waitForPageLoad();

    await errorPage.logout();

    expect(logoutRequests).toHaveLength(1);
    expect(new URLSearchParams(logoutRequests[0].postData() ?? '').has('csrfToken')).toBe(false);
  });

  test('Direkter Aufruf von /logout meldet erst nach Bestätigung ab', { tag: [DEV, STAGE] }, async ({ page }) => {
    const { logoutCsrfTokenRequests, logoutRequests }: RecordedAuthRequests = await mockLogoutBackend(page, false);
    await page.goto('/logout');
    const logoutPage: LogoutViewPage = await new LogoutViewPage(page).waitForPageLoad();

    await expect(page).toHaveURL('/logout');
    expect(logoutCsrfTokenRequests).toHaveLength(0);
    expect(logoutRequests).toHaveLength(0);

    await logoutPage.confirmLogout();

    await expect(page).toHaveURL('/');
    expect(logoutCsrfTokenRequests).toHaveLength(1);
    expect(logoutRequests).toHaveLength(1);
    expect(logoutRequests[0].method()).toBe('POST');
  });

  test('Logout lädt bei aktiver Sitzung ein fehlendes CSRF-Token nach', { tag: [DEV, STAGE] }, async ({ page }) => {
    const { csrfTokenRequests, logoutCsrfTokenRequests, logoutRequests }: RecordedAuthRequests =
      await mockLogoutBackend(page, true, true);
    await page.goto(schoolPath);
    await new SchuleEditViewPage(page).waitForPageLoad();
    expect(csrfTokenRequests).toHaveLength(1);

    await new HeaderPage(page).logout();

    expect(logoutCsrfTokenRequests).toHaveLength(1);
    expect(logoutRequests).toHaveLength(1);
    expect(new URLSearchParams(logoutRequests[0].postData() ?? '').get('csrfToken')).toBe(csrfToken);
  });
});
