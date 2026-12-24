import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarNouvellesComponent } from '../avatar-nouvelles.component';

describe('AvatarNouvellesComponent', () => {
  let fixture: ComponentFixture<AvatarNouvellesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AvatarNouvellesComponent);
    for (const [nom, valeur] of Object.entries({
      nom: 'Khady',
      photos: ['a', 'b', 'c'].map((src) => ({ src, alt: '' })),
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

  it('avance d’une nouvelle par toucher et boucle', async () => {
    await monter();
    const bouton = racine.querySelector('button') as HTMLButtonElement;
    const vues = (): number => racine.querySelectorAll('[data-vue]').length;
    bouton.click();
    await fixture.whenStable();
    expect(vues()).toBe(1);
    expect(racine.querySelector('[data-etat="ici"]')?.getAttribute('src')).toBe('b');
    bouton.click();
    bouton.click();
    await fixture.whenStable();
    expect(vues()).toBe(0);
    expect(fixture.componentInstance.vues()).toBe(0);
  });
});
