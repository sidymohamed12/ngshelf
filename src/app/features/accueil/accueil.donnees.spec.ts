import { EntreeIndex } from '@shared/models/index-catalogue.model';
import composants from '@generated/registre/index-composant.json';
import blocs from '@generated/registre/index-bloc.json';
import templates from '@generated/registre/index-template.json';
import calendrier from '@generated/registre/fiche/calendrier.json';
import {
  DESIGNS_ACCUEIL,
  PIECES_HERO,
  SLUGS_FAMILLES,
  SLUGS_PLANCHE,
  estDesignAccueil,
} from './accueil.donnees';

const REGISTRE = [...composants, ...blocs, ...templates] as unknown as readonly EntreeIndex[];

describe("données de l'accueil", () => {
  it('pose dans la vitrine des pièces qui existent dans le registre, avec leur vrai type', () => {
    for (const piece of Object.values(PIECES_HERO)) {
      const entree = REGISTRE.find((e) => e.slug === piece.slug);
      expect(entree?.categorie).toBe(piece.categorie);
      expect(entree?.type).toBe(piece.type);
    }
  });

  it('ne compose la planche et les familles que de ressources du registre', () => {
    const slugs = new Set(REGISTRE.map((e) => e.slug));
    for (const slug of SLUGS_PLANCHE) expect(slugs.has(slug)).toBe(true);
    for (const liste of Object.values(SLUGS_FAMILLES)) {
      for (const slug of liste) expect(slugs.has(slug)).toBe(true);
    }
  });

  it('compose une planche de douze pièces distinctes (dernière rangée pleine)', () => {
    expect(new Set(SLUGS_PLANCHE).size).toBe(12);
  });

  it('met les blocs en avant : ils ouvrent la planche et y sont majoritaires', () => {
    const categories = SLUGS_PLANCHE.map(
      (slug) => REGISTRE.find((e) => e.slug === slug)?.categorie,
    );
    const premierComposant = categories.indexOf('composant');
    expect(premierComposant).toBeGreaterThan(categories.length / 2);
    expect(categories.slice(premierComposant)).not.toContain('bloc');
  });

  it('reconnaît les trois thèmes de démonstration et eux seuls', () => {
    expect(DESIGNS_ACCUEIL.every(estDesignAccueil)).toBe(true);
    expect(estDesignAccueil('inconnu')).toBe(false);
    const slugsDesigns = calendrier.designs.map((d) => d.slug);
    expect([...slugsDesigns].sort()).toEqual([...DESIGNS_ACCUEIL].sort());
  });
});
