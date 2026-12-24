import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoutonRideauComponent } from '../bouton-rideau.component';

describe('BoutonRideauComponent', () => {
  let fixture: ComponentFixture<BoutonRideauComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BoutonRideauComponent);
    for (const [nom, valeur] of Object.entries({ texte: 'Réserver', ...entrees })) {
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

  it('fait entrer et sortir la couleur par le bord franchi', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, 200, 60),
    );
    await monter();
    const bouton = racine.querySelector('button') as HTMLButtonElement;
    const surface = bouton.firstElementChild as HTMLElement;
    bouton.dispatchEvent(new PointerEvent('pointerenter', { clientX: 200, clientY: 30 }));
    await fixture.whenStable();
    expect(surface.style.getPropertyValue('--x')).toBe('101%');
    expect(surface.hasAttribute('data-rempli')).toBe(true);
    bouton.dispatchEvent(new PointerEvent('pointerleave', { clientX: 100, clientY: 0 }));
    await fixture.whenStable();
    expect(surface.style.getPropertyValue('--y')).toBe('-101%');
    expect(surface.hasAttribute('data-rempli')).toBe(false);
  });

  it('devient un lien quand on lui donne une adresse', async () => {
    await monter({ lien: '/visite' });
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/visite');
    expect(racine.querySelector('button')).toBeNull();
  });
});
