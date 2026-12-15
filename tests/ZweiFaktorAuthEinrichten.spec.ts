import { Page } from '@playwright/test';
import { RollenSystemRechtEnum } from '../base/api/generated/models/RollenSystemRechtEnum';
import {
  createPerson,
  createPersonWithPersonenkontext,
  createRolleAndPersonWithPersonenkontext,
  UserInfo,
} from '../base/api/personApi';
import { createRolle, RollenArt, RollenMerkmal } from '../base/api/rolleApi';
import { getServiceProviderId } from '../base/api/serviceProviderApi';
import { createKlasse, getOrganisationId } from '../base/api/organisationApi';
import { test as base } from '../base/fixtures';
import { landSH, testschule665Name, testschuleName } from '../base/organisation';
import { lehrkraftOeffentlichRolle } from '../base/rollen';
import { typeLehrer, typeSchuladmin } from '../base/rollentypen';
import { email, itslearning, schulportaladmin } from '../base/sp';
import { DEV, STAGE } from '../base/tags';
import {
  generateKlassenname,
  generateKopersNr,
  generateNachname,
  generateRolleName,
  generateVorname,
} from '../base/utils/generateTestdata';
import { PersonManagementViewPage } from '../pages/admin/personen/PersonManagementView.page';
import { PersonDetailsViewPage } from '../pages/admin/personen/details/PersonDetailsView.page';
import { HeaderPage } from '../pages/components/Header.page';
import { LoginViewPage } from '../pages/LoginView.page';
import { ProfileViewPage } from '../pages/ProfileView.page';

interface Persona {
  label: string;
  twoFactorSectionVisible: boolean;
  create: (page: Page) => Promise<UserInfo>;
}

const lehrkraft: Persona = {
  label: 'Lehrkraft',
  twoFactorSectionVisible: true,
  create: (page: Page): Promise<UserInfo> =>
    createRolleAndPersonWithPersonenkontext(page, {
      organisationName: testschuleName,
      rollenArt: typeLehrer,
      serviceProviderNames: [email],
    }),
};

const schuladmin: Persona = {
  label: 'Schuladmin',
  twoFactorSectionVisible: true,
  create: (page: Page): Promise<UserInfo> =>
    createRolleAndPersonWithPersonenkontext(page, {
      organisationName: testschule665Name,
      rollenArt: typeSchuladmin,
      serviceProviderNames: [schulportaladmin],
      systemrechte: new Set([RollenSystemRechtEnum.PersonenVerwalten]),
    }),
};

const landesadmin: Persona = {
  label: 'Landesadmin',
  twoFactorSectionVisible: true,
  create: (page: Page): Promise<UserInfo> =>
    createRolleAndPersonWithPersonenkontext(page, {
      organisationName: landSH,
      rollenArt: RollenArt.Sysadmin,
      serviceProviderNames: [schulportaladmin],
      systemrechte: new Set([
        RollenSystemRechtEnum.RollenVerwalten,
        RollenSystemRechtEnum.PersonenSofortLoeschen,
        RollenSystemRechtEnum.PersonenVerwalten,
        RollenSystemRechtEnum.SchulenVerwalten,
        RollenSystemRechtEnum.KlassenVerwalten,
        RollenSystemRechtEnum.SchultraegerVerwalten,
        RollenSystemRechtEnum.PersonenAnlegen,
      ]),
    }),
};

const schueler: Persona = {
  label: 'Schüler',
  twoFactorSectionVisible: false,
  create: async (page: Page): Promise<UserInfo> => {
    const schuleId: string = await getOrganisationId(page, testschuleName);
    const klasseId: string = await createKlasse(page, schuleId, generateKlassenname());
    const rolleId: string = await createRolle(
      page,
      RollenArt.Lern,
      schuleId,
      generateRolleName(),
      undefined,
      undefined,
      new Set([await getServiceProviderId(page, itslearning, schuleId, RollenArt.Lern)]),
    );
    return createPerson(page, {
      organisationId: schuleId,
      rolleId,
      familienname: generateNachname(),
      vorname: generateVorname(),
      klasseId,
    });
  },
};

async function openPersonDetails(
  personManagementViewPage: PersonManagementViewPage,
  username: string,
  persona: Persona,
): Promise<PersonDetailsViewPage> {
  const personDetailsView: PersonDetailsViewPage = await base.step('Gesamtübersicht öffnen', () =>
    personManagementViewPage.searchAndOpenGesamtuebersicht(username),
  );

  await base.step(`Gesamtübersicht Abschnitte prüfen für ${persona.label}`, async () => {
    await personDetailsView.checkSections({ twoFactor: persona.twoFactorSectionVisible });
  });

  return personDetailsView;
}

const test = base.extend<{
  /** Person under test; override per describe with `test.use({ persona })`. */
  persona: Persona;
  /** Creates the persona as Landesadmin, opens its Gesamtübersicht and checks the sections. */
  personDetailsView: PersonDetailsViewPage;
  lehrkraftAtTestSchule: UserInfo;
  personDetailsViewAsSchuladmin: PersonDetailsViewPage;
}>({
  persona: [lehrkraft, { option: true }],

  personDetailsView: async ({ page, asLandesadmin, persona }, use): Promise<void> => {
    const userInfo: UserInfo = await base.step(`Testdaten: ${persona.label} anlegen`, () => persona.create(page));
    await use(await openPersonDetails(asLandesadmin.personManagementViewPage, userInfo.username, persona));
  },

  lehrkraftAtTestSchule: async ({ page, testSchule }, use): Promise<void> => {
    const userInfo: UserInfo = await base.step('Testdaten: Lehrkraft anlegen', () =>
      createPersonWithPersonenkontext(
        page,
        testSchule.name,
        lehrkraftOeffentlichRolle,
        undefined,
        undefined,
        generateKopersNr(),
      ),
    );
    await use(userInfo);
  },

  // Create the Lehrkraft before asSchuladmin switches the shared page to Schuladmin.
  personDetailsViewAsSchuladmin: async ({ lehrkraftAtTestSchule, asSchuladmin }, use): Promise<void> => {
    await use(
      await openPersonDetails(asSchuladmin.personManagementViewPage, lehrkraftAtTestSchule.username, lehrkraft),
    );
  },
});

async function setUpAndCheckSoftwareToken(personDetailsView: PersonDetailsViewPage): Promise<void> {
  await test.step('2FA Token einrichten', async () => {
    await personDetailsView.addSoftwareTokenAndCloseDialog();
  });

  await test.step('2FA Status prüfen dass ein Token eingerichtet ist', async () => {
    await personDetailsView.check2FASetup(true);
  });
}

test.describe('Zwei-Faktor-Authentifizierung über eigenes Profil einrichten', () => {
  test(
    '2FA über eigenes Profil einrichten als Lehrkraft',
    { tag: [DEV, STAGE] },
    async ({ page, asLandesadmin: _asLandesadmin }) => {
      const header: HeaderPage = new HeaderPage(page);
      const login: LoginViewPage = new LoginViewPage(page);
      const profileView: ProfileViewPage = new ProfileViewPage(page);
      const rollenart: RollenArt = typeLehrer;
      const rollenMerkmalNamen = new Set<RollenMerkmal>([RollenMerkmal.KopersPflicht]);
      const kopersnummer: string = generateKopersNr();

      await test.step('Lehrer via API anlegen und mit diesem anmelden', async () => {
        const userInfo: UserInfo = await createRolleAndPersonWithPersonenkontext(page, {
          organisationName: testschuleName,
          rollenArt: rollenart,
          rollenMerkmalNamen,
          serviceProviderNames: [email],
          koPersNr: kopersnummer,
        });
        await header.logout();
        await header.navigateToLogin();
        await login.login(userInfo.username, userInfo.password);
        await login.updatePassword();
      });

      await test.step('Profil öffnen', async () => {
        await header.navigateToProfile();
        await profileView.waitForPageLoad();
      });

      await test.step('2FA öffnen', async () => {
        await profileView.open2FADialog();
      });

      await test.step('2FA Texte prüfen und QR-Code generieren', async () => {
        await profileView.assert2FADialogIntro();
        await profileView.proceedTo2FAQrCode();
      });

      await test.step('QR-Code-Display prüfen', async () => {
        await profileView.assert2FAQrCodeDisplayed();
        await profileView.proceedToOtpEntry();
      });

      await test.step('OTP-Dialog prüfen und Fehler anzeigen', async () => {
        await profileView.assert2FAOtpEntryPrompt();
        await profileView.submitEmptyOtpAndCheckError();
      });

      await test.step('Dialog schließen', async () => {
        await profileView.close2FADialog();
        await profileView.assert2FACard();
      });
    },
  );
});

test.describe('Zwei-Faktor-Authentifizierung als Admin einrichten', () => {
  test.describe(() => {
    test.use({ persona: schueler });

    test('2FA Abschnitt ist für Schüler nicht sichtbar', { tag: [DEV, STAGE] }, async ({ personDetailsView }) => {
      await test.step('Unsichtbarkeit des 2FA Abschnitts prüfen', async () => {
        await personDetailsView.checkSectionsNotVisible({ twoFactor: true });
      });
    });
  });

  [lehrkraft, schuladmin].forEach((persona: Persona) => {
    test.describe(() => {
      test.use({ persona });

      test(
        `2FA Status prüfen: kein Token eingerichtet für ${persona.label}`,
        { tag: [DEV, STAGE] },
        async ({ personDetailsView }) => {
          await test.step('2FA Status prüfen dass kein Token eingerichtet ist', async () => {
            await personDetailsView.check2FASetup(false);
          });
        },
      );
    });
  });

  [landesadmin, schuladmin].forEach((persona: Persona) => {
    test.describe(() => {
      test.use({ persona });

      test(
        `2FA Token einrichten und Status prüfen für ${persona.label}`,
        { tag: [DEV, STAGE] },
        async ({ personDetailsView }) => {
          await setUpAndCheckSoftwareToken(personDetailsView);
        },
      );
    });
  });

  test(
    '2FA Token einrichten und Status prüfen für Lehrkraft',
    { tag: [DEV, STAGE] },
    async ({ personDetailsViewAsSchuladmin }) => {
      await setUpAndCheckSoftwareToken(personDetailsViewAsSchuladmin);
    },
  );

  test(
    '2FA Token einrichten und QR Code drucken für Lehrkraft',
    { tag: [DEV, STAGE] },
    async ({ personDetailsViewAsSchuladmin }) => {
      await test.step('2FA Token einrichten und drucken', async () => {
        await personDetailsViewAsSchuladmin.addSoftwareTokenAndPrintQRCode();
      });
    },
  );

  test(
    '2FA Token einrichten, Status prüfen und Token zurücksetzen für Lehrkraft',
    { tag: [DEV, STAGE] },
    async ({ personDetailsView }) => {
      await test.step('Token einrichten', async () => {
        await personDetailsView.addSoftwareTokenAndCloseDialog();
      });

      await test.step('2FA Status prüfen dass ein Token eingerichtet ist', async () => {
        await personDetailsView.check2FASetup(true);
      });

      await test.step('Token zurücksetzen', async () => {
        await personDetailsView.resetSoftwareToken();
        await personDetailsView.check2FASetup(false);
      });
    },
  );
});
