import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GalerieLivreComponent } from '../galerie-livre.component';

describe('GalerieLivreComponent', () => {
  let fixture: ComponentFixture<GalerieLivreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GalerieLivreComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Carnet',
      pages: ['a', 'b', 'c', 'd'].map((src) => ({ src, alt: src })),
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

  const visibles = (): (string | null)[] =>
    [...racine.querySelectorAll('div:not([aria-hidden]) > img')].map((photo) =>
      photo.getAttribute('alt'),
    );

  it('tourne les feuilles et s’arrête aux couvertures', async () => {
    await monter();
    expect(visibles()).toEqual(['a']);
    const suivant = racine.querySelectorAll('button')[1] as HTMLButtonElement;
    suivant.click();
    await fixture.whenStable();
    expect(visibles()).toEqual(['b', 'c']);
    suivant.click();
    suivant.click();
    await fixture.whenStable();
    expect(visibles()).toEqual(['d']);
    expect(fixture.componentInstance.tournees()).toBe(2);
    expect(suivant.getAttribute('aria-disabled')).toBe('true');
  });
});
