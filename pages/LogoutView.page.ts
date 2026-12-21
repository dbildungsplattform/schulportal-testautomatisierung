import { expect, type Page } from '@playwright/test';
import { LandingViewPage } from './LandingView.page';

export class LogoutViewPage {
  public constructor(private readonly page: Page) {}

  public async waitForPageLoad(): Promise<LogoutViewPage> {
    await expect(this.page.getByTestId('confirm-logout-button')).toBeVisible();
    return this;
  }

  public async confirmLogout(): Promise<LandingViewPage> {
    await this.page.getByTestId('confirm-logout-button').click();
    return new LandingViewPage(this.page).waitForPageLoad();
  }
}
