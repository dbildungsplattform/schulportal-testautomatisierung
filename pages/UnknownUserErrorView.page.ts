import { expect, type Page, type Request } from '@playwright/test';
import { LandingViewPage } from './LandingView.page';

export class UnknownUserErrorViewPage {
  constructor(private readonly page: Page) {}

  public async waitForPageLoad(): Promise<UnknownUserErrorViewPage> {
    await expect(this.page.getByTestId('spsh-alert-title')).toHaveText('Unbekannter Benutzer');

    return this;
  }

  public async logout(): Promise<LandingViewPage> {
    const [request]: [Request, void] = await Promise.all([
      this.page.waitForRequest((request: Request): boolean => new URL(request.url()).pathname === '/api/auth/logout'),
      this.page.getByTestId('spsh-alert-button').click(),
    ]);
    expect(request.method(), 'Unknown-user logout must use POST').toBe('POST');
    const landingPage: LandingViewPage = new LandingViewPage(this.page);
    await landingPage.waitForPageLoad();
    await expect(this.page.getByTestId('nav-login-button')).toBeVisible();

    return landingPage;
  }
}
