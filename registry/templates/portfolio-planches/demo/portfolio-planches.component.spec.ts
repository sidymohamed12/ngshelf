import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PortfolioPlanchesComponent } from '../portfolio-planches.component';

describe('PortfolioPlanchesComponent', () => {
  let fixture: ComponentFixture<PortfolioPlanchesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PortfolioPlanchesComponent);
    for (const [nom, valeur] of Object.entries({
      auteur: 'Lina',
      projets: ['Un', 'Deux', 'Trois'].map((titre) => ({
        titre,
        detail: 'x',
        image: titre + '.jpg',
        lien: '#' + titre,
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

  const etats = (): (string | undefined)[] =>
    [...racine.querySelectorAll<HTMLElement>('main [data-etat]')].map((un) => un.dataset['etat']);
  const sens = (): string | undefined =>
    (racine.firstElementChild as HTMLElement).style.getPropertyValue('--sens');

  it('change de projet dans le sens du plus court chemin', async () => {
    await monter();
    racine.querySelectorAll<HTMLElement>('[data-projet]')[1]?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    expect(sens()).toBe('1');
    expect(racine.querySelector('h2')?.textContent?.trim()).toBe('Deux');
    racine.querySelectorAll<HTMLElement>('[data-projet]')[0]?.click();
    await fixture.whenStable();
    expect(sens()).toBe('-1');
  });

  it('se parcourt aux flèches, en boucle', async () => {
    await monter();
    const groupe = racine.querySelector('[role="group"]');
    groupe?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(2);
    expect(racine.querySelectorAll('h1')).toHaveLength(1);
  });
});
