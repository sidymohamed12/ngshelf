import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarteFendue, ImageFendueCartesComponent } from '../image-fendue-cartes.component';

const CARTES: readonly CarteFendue[] = [
  { etiquette: 'Avant', titre: 'Préparer', texte: 'Un appel.' },
  { titre: 'Partir', texte: 'Dix jours.' },
  { titre: 'Revenir', texte: 'Un carnet.' },
];

describe('ImageFendueCartesComponent', () => {
  let fixture: ComponentFixture<ImageFendueCartesComponent>;
  let racine: HTMLElement;

  const section = (): HTMLElement | null => racine.querySelector('section');
  const variable = (nom: string): string | undefined => section()?.style.getPropertyValue(nom);

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ImageFendueCartesComponent);
    fixture.componentRef.setInput('titre', 'La vallée à pied');
    fixture.componentRef.setInput('image', 'vallee.svg');
    fixture.componentRef.setInput('cartes', CARTES);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(titre?.textContent?.trim()).toBe('La vallée à pied');
    expect(section()?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  it('donne un panneau par carte, placés de part et d’autre du centre', async () => {
    await monter();
    const panneaux = [...racine.querySelectorAll('li')];
    expect(panneaux.map((p) => p.style.getPropertyValue('--c'))).toEqual(['-1', '0', '1']);
    expect(variable('--n')).toBe('3');
    expect(racine.querySelectorAll('h3').length).toBe(3);
  });

  it('s’arrête à quatre panneaux', async () => {
    await monter({ cartes: [...CARTES, ...CARTES] });
    expect(racine.querySelectorAll('li').length).toBe(4);
  });

  it('ne décrit la photo qu’une fois aux lecteurs d’écran', async () => {
    await monter({ alt: 'Une vallée' });
    const alts = [...racine.querySelectorAll('img')].map((i) => i.getAttribute('alt'));
    expect(alts).toEqual(['Une vallée', '', '']);
  });

  it('pose la progression en pilotage manuel, bornée entre 0 et 1', async () => {
    await monter({ pilotage: 'manuel', progression: 0.25 });
    expect(variable('--ngs-p')).toBe('0.25');
    fixture.componentRef.setInput('progression', 9);
    await fixture.whenStable();
    expect(variable('--ngs-p')).toBe('1');
  });

  it('montre les cartes tout de suite, sans épinglage, quand les animations sont coupées', async () => {
    await monter({ animations: false });
    await fixture.whenStable();
    expect(variable('--ngs-p')).toBe('1');
    expect(variable('--ngs-longueur')).toBe('1');
    expect(racine.classList.contains('ngs-sans-animation')).toBe(true);
  });

  it('retire ses écouteurs à la destruction', async () => {
    const retrait = vi.spyOn(window, 'removeEventListener');
    await monter();
    fixture.destroy();
    expect(retrait).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(retrait).toHaveBeenCalledWith('resize', expect.any(Function));
    retrait.mockRestore();
  });
});
