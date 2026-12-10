import { expect, Locator, Page } from '@playwright/test';
import { Autocomplete } from '../../components/Autocomplete';
import { DataTable } from '../../components/DataTable.page';
import { FooterDataTablePage } from '../../components/FooterDataTable.page';
import { ServiceProviderDeleteDialogPage } from '../../components/ServiceProviderDeleteDialog.page';
import { ServiceProviderDetailsBySchuleViewPage } from './ServiceProviderDetailsBySchuleView.page';

export class ServiceProviderManagementBySchuleViewPage {
  private readonly resultTable: Locator;
  private readonly dataTable: DataTable;
  private readonly footer: FooterDataTablePage;
  private readonly schuleAutocomplete: Autocomplete;
  private readonly schuleFilterInput: Locator;
  private readonly deleteDialog: ServiceProviderDeleteDialogPage;
  private readonly errorAlertTitle: Locator;
  private readonly errorAlertText: Locator;
  private readonly errorAlertButton: Locator;

  constructor(protected readonly page: Page) {
    this.resultTable = this.page.getByTestId('result-table');
    this.dataTable = new DataTable(this.page, this.resultTable);
    this.footer = new FooterDataTablePage(this.page);
    this.schuleAutocomplete = new Autocomplete(
      this.page,
      this.page.getByTestId('service-provider-management-by-schule-organisation-select'),
    );
    this.schuleFilterInput = this.page
      .getByTestId('service-provider-management-by-schule-organisation-select')
      .locator('input');
    this.deleteDialog = new ServiceProviderDeleteDialogPage(this.page);
    this.errorAlertTitle = this.page.getByTestId('service-provider-management-by-schule-error-alert-title');
    this.errorAlertText = this.page.getByTestId('service-provider-management-by-schule-error-alert-text');
    this.errorAlertButton = this.page.getByTestId('service-provider-management-by-schule-error-alert-button');
  }

  private getRow(angebotName: string): Locator {
    return this.page.locator('tr').filter({ hasText: angebotName });
  }

  public async openDeleteDialog(angebotName: string): Promise<ServiceProviderDeleteDialogPage> {
    await expect(async (): Promise<void> => {
      await this.getRow(angebotName).getByTestId('open-service-provider-delete-dialog-icon').click();
      await this.deleteDialog.assertConfirmationVisible(angebotName);
    }).toPass({ timeout: 20_000 });
    return this.deleteDialog;
  }

  public async closeErrorAlertAndReturnToList(): Promise<void> {
    await this.errorAlertButton.click();
    await expect(this.errorAlertTitle).toBeHidden();
  }

  private async waitForResultTableLoad(): Promise<void> {
    await expect(this.resultTable).not.toContainText('Daten werden abgerufen...');
  }

  public async waitForPageLoad(): Promise<ServiceProviderManagementBySchuleViewPage> {
    await expect(this.page).toHaveURL(/\/admin\/angebote\/schulspezifisch(?:\?.*)?$/);
    await expect(this.page.getByTestId('admin-headline')).toHaveText('Administrationsbereich');
    await expect(this.page.getByTestId('reset-filter-button')).toBeVisible();
    return this;
  }

  public async filterBySchule(schuleName: string): Promise<void> {
    await this.schuleAutocomplete.searchByTitle(schuleName);
    // Vuetify may refocus the filter after its menu closes. A focused filter wraps onto two lines and collapses
    // on the next mousedown, shifting the table so that a following row click no longer hits the row.
    const menuId: string | null = await this.schuleFilterInput.getAttribute('aria-controls');
    if (menuId) {
      await expect(this.page.locator(`#${menuId}`)).toBeHidden();
    }
    await this.schuleFilterInput.blur();
    await expect(this.schuleFilterInput).not.toBeFocused();
    await this.waitForResultTableLoad();
    await expect(this.page.getByTestId('layout-card-headline')).toContainText(schuleName);
  }

  public async openServiceProviderByName(angebotName: string): Promise<ServiceProviderDetailsBySchuleViewPage> {
    const row = this.page.locator('tr').filter({ hasText: angebotName });
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
    await row.click();

    const detailsViewPage: ServiceProviderDetailsBySchuleViewPage = new ServiceProviderDetailsBySchuleViewPage(
      this.page,
    );
    await detailsViewPage.waitForPageLoad();
    return detailsViewPage;
  }

  public async openServiceProviderDetailsById(
    angebotId: string,
    organisationId: string,
  ): Promise<ServiceProviderDetailsBySchuleViewPage> {
    // The frontend row click can omit the required orga query for multi-school users, causing the route guard to redirect back to the management page.
    await this.page.goto(
      `/admin/angebote/schulspezifisch/${encodeURIComponent(angebotId)}?orga=${encodeURIComponent(organisationId)}`,
    );
    await expect(this.page).toHaveURL((url: URL): boolean => {
      return (
        url.pathname === `/admin/angebote/schulspezifisch/${encodeURIComponent(angebotId)}` &&
        url.searchParams.get('orga') === organisationId
      );
    });

    const detailsViewPage: ServiceProviderDetailsBySchuleViewPage = new ServiceProviderDetailsBySchuleViewPage(
      this.page,
    );
    await detailsViewPage.waitForPageLoad();
    await detailsViewPage.assertRollenerweiterungBearbeitenVisible();
    return detailsViewPage;
  }

  public async openServiceProviderDetails(
    angebotName: string,
    schuleName?: string,
  ): Promise<ServiceProviderDetailsBySchuleViewPage> {
    if (schuleName) {
      await this.filterBySchule(schuleName);
    }

    const detailsViewPage: ServiceProviderDetailsBySchuleViewPage = await this.openServiceProviderByName(angebotName);
    await detailsViewPage.assertRollenerweiterungBearbeitenVisible();
    return detailsViewPage;
  }

  /* assertions */

  public async assertHeadline(schuleName?: string): Promise<void> {
    const expectedText: string = schuleName ? `Angebotsverwaltung ${schuleName}` : 'Angebotsverwaltung';
    await expect(this.page.getByTestId('layout-card-headline')).toHaveText(expectedText);
  }

  public async assertSchuleFilterPreselectedAndDisabled(schuleName: string): Promise<void> {
    await this.schuleAutocomplete.isDisabled();
    await this.schuleAutocomplete.assertTextSoft(schuleName);
  }

  public async assertNoSchuleSelectedInFilter(): Promise<void> {
    await expect(this.schuleFilterInput).toHaveValue('');
  }

  public async assertSelectableSchulen(schulNamen: string[]): Promise<void> {
    await this.schuleAutocomplete.checkVisibleDropdownOptions(schulNamen, false, undefined, true);
  }

  public async assertChooseSchuleFirstHint(): Promise<void> {
    await expect(this.resultTable).toContainText('Bitte wählen Sie zunächst im Filter eine Schule aus.');
  }

  public async assertNoServiceProviderProvidedBySchule(schuleName: string): Promise<void> {
    await this.waitForResultTableLoad();
    await expect(this.dataTable.getRow(schuleName)).toHaveCount(0);
  }

  public async checkHeaders(expectedHeaders: string[]): Promise<void> {
    // Unlike other tables in this project, this table hides the selection checkbox column, so no offset is needed.
    const headers: Locator = this.resultTable.locator('thead th.v-data-table__th');
    await expect(headers).toHaveCount(expectedHeaders.length);
    for (const [index, headerText] of expectedHeaders.entries()) {
      await expect(headers.nth(index).locator('.v-data-table-header__content')).toHaveText(headerText);
    }
  }

  public async assertServiceProviderRow(angebotName: string, kategorie: string, providedBy: string): Promise<void> {
    const row: Locator = this.dataTable.getRow(angebotName);
    await expect(row.locator('td').nth(0)).toHaveText(kategorie);
    await this.dataTable.checkCellInRow(angebotName, 2, providedBy);
  }

  public async assertPaginationVisible(): Promise<void> {
    await expect(this.footer.comboboxAnzahlEintraege).toBeVisible();
    await expect(this.footer.textAktuelleSeite).toBeVisible();
  }

  public async assertServiceProviderPresent(angebotName: string): Promise<void> {
    await expect(this.getRow(angebotName)).toBeVisible();
  }

  public async assertServiceProviderAbsent(angebotName: string): Promise<void> {
    await expect(this.getRow(angebotName)).toHaveCount(0);
  }

  public async assertDeleteIconVisible(angebotName: string): Promise<void> {
    await expect(this.getRow(angebotName).getByTestId('open-service-provider-delete-dialog-icon')).toBeVisible();
  }

  public async assertDeleteIconHidden(angebotName: string): Promise<void> {
    await expect(this.getRow(angebotName).getByTestId('open-service-provider-delete-dialog-icon')).toHaveCount(0);
  }

  public async assertDeleteErrorAlert(expectedTitle: string, expectedText: string): Promise<void> {
    await expect(this.errorAlertTitle).toHaveText(expectedTitle);
    await expect(this.errorAlertText).toHaveText(expectedText);
    await expect(this.errorAlertButton).toBeVisible();
  }
}
