import { Page } from '@playwright/test';
import { createRolleAndPersonWithPersonenkontext, UserInfo } from '../../base/api/personApi';
import { RolleCase } from '../../base/rollen';
import { schulportaladmin } from '../../base/sp';
import { HeaderPage } from '../../pages/components/Header.page';
import { LandingViewPage } from '../../pages/LandingView.page';
import { LoginViewPage } from '../../pages/LoginView.page';
import { StartViewPage } from '../../pages/StartView.page';

/**
 * Prepares a test user with the specified system rights and logs them into the application.
 *
 * Steps performed by this function:
 * 1. Creates a new user with a role and the specified system rights in the configured organisation.
 * 2. Logs out any existing session.
 * 3. Logs in with the newly created user and completes the mandatory password change.
 * 4. Navigates to the Administration view to ensure the user session is ready for tests.
 *
 * @param page - The Playwright `Page` object representing the browser page.
 * @param rolle - The role case containing the organisation, role type, and permissions.
 */
export async function prepareAndLoginUserWithPermissions(page: Page, rolle: RolleCase): Promise<UserInfo> {
  // Create a new user with role and person context
  const userInfo: UserInfo = await createRolleAndPersonWithPersonenkontext(page, {
    organisationName: rolle.organisationName,
    rollenArt: rolle.rollenArt,
    serviceProviderNames: [schulportaladmin],
    systemrechte: new Set(rolle.permissions),
  });

  // Logout any existing session
  const header: HeaderPage = new HeaderPage(page);
  await header.logout();

  // Navigate to login page and login with the newly created user
  const landingPage: LandingViewPage = new LandingViewPage(page);
  const loginPage: LoginViewPage = await landingPage.navigateToLogin();
  const startPage: StartViewPage = await loginPage.loginNewUserWithPasswordChange(userInfo.username, userInfo.password);

  // Wait for the start page to load and go to administration
  await startPage.waitForPageLoad();
  await startPage.navigateToAdministration();
  return userInfo;
}
