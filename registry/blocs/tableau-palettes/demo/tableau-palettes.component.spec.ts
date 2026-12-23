import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PagePalettes, TableauPalettesComponent } from '../tableau-palettes.component';

const PAGES: readonly PagePalettes[] = [
  {
    nom: 'Mois',
    lignes: [
      { libelle: 'Départs', valeur: '148' },
      { libelle: 'Gares', valeur: '36' },
    ],
  },
  { nom: 'Année', lignes: [{ libelle: 'Départs', valeur: '1 702' }] },
];

describe('TableauPalettesComponent', () => {
  let fixture: ComponentFixture<TableauPalettesComponent>;
  let racine: HTMLElement;

  /** Texte montré par les palettes, ligne par ligne (moitié du haut de chaque cellule). */
  const affiche = (): string[] => {
    const lettres = [...racine.querySelectorAll('[data-cellule]')].map(
      (c) => c.firstElementChild?.textContent ?? '',
    );
    const colonnes = 'DÉPARTS'.length + '1 702'.length;
    return Array.from({ length: lettres.length / colonnes }, (_, i) =>
      lettres.slice(i * colonnes, (i + 1) * colonnes).join(''),
    );
  };

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TableauPalettesComponent);
    fixture.componentRef.setInput('titre', 'Le réseau en chiffres');
    fixture.componentRef.setInput('pages', PAGES);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('aligne libellés à gauche et valeurs à droite, sur la plus longue de toutes les pages', async () => {
    await monter({ animations: false });
    expect(affiche()).toEqual(['DÉPARTS  148', 'GARES     36']);
  });

  it('change de page au clic et vide les lignes en trop', async () => {
    await monter({ animations: false });
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(affiche()).toEqual(['DÉPARTS1 702', ' '.repeat(12)]);
    const presses = [...racine.querySelectorAll('button')].map(
      (b) => b.ariaPressed ?? b.getAttribute('aria-pressed'),
    );
    expect(presses).toEqual(['false', 'true']);
  });

  it('cache les palettes aux lecteurs d’écran et leur donne une liste équivalente', async () => {
    await monter();
    expect(racine.querySelector('[data-cellule]')?.closest('[aria-hidden="true"]')).not.toBeNull();
    const textes = [...racine.querySelectorAll('dt, dd')].map((e) => e.textContent);
    expect(textes).toEqual(['Départs', '148', 'Gares', '36']);
  });

  it('n’affiche aucun bouton pour une seule page', async () => {
    await monter({ pages: PAGES.slice(0, 1) });
    expect(racine.querySelector('button')).toBeNull();
  });

  it('suit un changement des données', async () => {
    await monter({ animations: false });
    fixture.componentRef.setInput('pages', [
      { nom: 'Mois', lignes: [{ libelle: 'Départs', valeur: '9 999' }] },
    ]);
    await fixture.whenStable();
    expect(affiche()).toEqual(['DÉPARTS9 999']);
  });
});
