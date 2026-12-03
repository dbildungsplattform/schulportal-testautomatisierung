import { expect, Page, type Request } from '@playwright/test';
import { LandingViewPage } from '../LandingView.page';
import { LoginViewPage } from '../LoginView.page';
import { ProfileViewPage } from '../ProfileView.page';
import { invalidateCsrf } from '../../base/api/playwrightFetchAdapter';

export class HeaderPage {
  /* add global locators here */

  constructor(protected readonly page: Page) {}

  public async logout(): Promise<LandingViewPage> {
    const landingUrl: string = new URL('/', this.page.url()).href;
    const [logoutRequest]: [Request, void, void] = await Promise.all([
      this.waitForLogoutRequest(),
      this.page.waitForURL(landingUrl, { waitUntil: 'load', timeout: 15000 }),
      this.requestLogout(),
    ]);
    expect(logoutRequest.method(), 'Logout must use a POST request').toBe('POST');

    const landingPage: LandingViewPage = new LandingViewPage(this.page);
    await landingPage.waitForPageLoad();
    await expect(
      this.page.getByTestId('nav-login-button'),
      'Logout did not complete: expected the unauthenticated header on the landing page',
    ).toBeVisible();

    // Defensive cleanup after a verified logout: Playwright was observed to keep a stale session cookie
    // after Keycloak ended the session, which caused a Keycloak error on the next login.
    await this.page.context().clearCookies();
    invalidateCsrf(this.page);
    return landingPage;
  }

  public async requestLogout(): Promise<void> {
    await this.page.getByTestId('nav-logout-button').click();
  }

  public async navigateToLogin(): Promise<LoginViewPage> {
    await this.page.getByTestId('nav-login-button').click();
    return new LoginViewPage(this.page);
  }

  public async navigateToProfile(): Promise<ProfileViewPage> {
    await this.page.getByTestId('nav-profile-button').click();
    return new ProfileViewPage(this.page);
  }

  /* assertions */
  public async checkIfIconsAreVisible(): Promise<void> {
    await expect(this.page.getByTestId('profile-icon')).toBeVisible();
    await expect(this.page.getByTestId('logout-icon')).toBeVisible();
  }

  private waitForLogoutRequest(): Promise<Request> {
    return this.page.waitForRequest(
      (request: Request): boolean => new URL(request.url()).pathname === '/api/auth/logout',
    );
  }
}
