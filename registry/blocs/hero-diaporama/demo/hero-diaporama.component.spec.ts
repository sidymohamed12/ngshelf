import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroDiaporamaComponent } from '../hero-diaporama.component';

describe('HeroDiaporamaComponent', () => {
  let fixture: ComponentFixture<HeroDiaporamaComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(HeroDiaporamaComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Refuges',
      vues: ['A', 'B', 'C'].map((titre) => ({
        titre,
        texte: 'x',
        image: 'a.jpg',
        action: 'Voir',
        lien: '#',
      })),
      ...entrees,
    })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });

  it('garde l’ancienne vue dessous le temps du passage', async () => {
    await monter();
    racine.querySelectorAll('button')[2]?.click();
    await fixture.whenStable();
    const etats = [...racine.querySelectorAll<HTMLElement>('[data-etat]')].map(
      (vue) => vue.dataset['etat'],
    );
    expect(etats).toEqual(['sorti', 'attente', 'ici']);
    expect(racine.querySelectorAll('[inert]')).toHaveLength(2);
    expect(fixture.componentInstance.actif()).toBe(2);
  });
});
