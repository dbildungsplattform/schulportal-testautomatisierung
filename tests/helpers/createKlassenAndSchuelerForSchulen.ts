import { Page } from '@playwright/test';
import { createKlasse } from '../../base/api/organisationApi';
import { createRolleAndPersonWithPersonenkontext, UserInfo } from '../../base/api/personApi';
import { typeSchueler } from '../../base/rollentypen';
import { createMany } from '../../base/utils/concurrency';
import { generateKlassenname } from '../../base/utils/generateTestdata';

export interface KlassenAndSchuelerData {
  klassenNamenSchule: string[];
  schuelerSchule: UserInfo[];
}

interface Klassen {
  id: string;
  klassenCount: number;
}

interface KlasseData {
  id: string;
  name: string;
}

interface Schueler {
  schuleId: string;
  klasseId: string;
  count: number;
}

interface Schule {
  schuleId: string;
  klassenCount: number;
  schuelerCount: number;
}

export async function createKlassenAndSchuelerForSchulen(
  page: Page,
  schulen: Schule[],
): Promise<KlassenAndSchuelerData[]> {
  return Promise.all(
    schulen.map(async (schule: Schule): Promise<KlassenAndSchuelerData> => {
      const klassen: KlasseData[] = await createKlassenForSchule(page, {
        id: schule.schuleId,
        klassenCount: schule.klassenCount,
      });
      const klassenNamenSchule: string[] = klassen.map((klasse: KlasseData): string => klasse.name);
      let schuelerSchule: UserInfo[] = [];

      if (schule.schuelerCount > 0) {
        const ersteKlasse: KlasseData | undefined = klassen[0];
        if (!ersteKlasse) {
          throw new Error('Creating Schüler requires at least one Klasse.');
        }
        schuelerSchule = await createSchuelerForSchule(page, {
          schuleId: schule.schuleId,
          klasseId: ersteKlasse.id,
          count: schule.schuelerCount,
        });
      }

      return { klassenNamenSchule, schuelerSchule };
    }),
  );
}

/**
 * Erstellt Klassen für eine Schule
 */
async function createKlassenForSchule(page: Page, klasse: Klassen): Promise<KlasseData[]> {
  return createMany(klasse.klassenCount, async () => {
    const name: string = generateKlassenname();
    const id: string = await createKlasse(page, klasse.id, name);
    return { id, name };
  });
}

/**
 * Erstellt Schüler für eine Schule und ordnet sie einer Klasse zu
 */
async function createSchuelerForSchule(page: Page, schueler: Schueler): Promise<UserInfo[]> {
  return createMany(schueler.count, async () => {
    return createRolleAndPersonWithPersonenkontext(page, {
      organisationId: schueler.schuleId,
      rollenArt: typeSchueler,
      klasseId: schueler.klasseId,
    });
  });
}
