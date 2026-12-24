import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavbarTiroirsComponent } from '../navbar-tiroirs.component';

describe('NavbarTiroirsComponent', () => {
  let fixture: ComponentFixture<NavbarTiroirsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NavbarTiroirsComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Ponton',
      rubriques: [{ titre: 'Louer', liens: [{ libelle: 'Voiliers', href: '#v' }] }],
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

  const bouton = (): HTMLButtonElement | null => racine.querySelector('[aria-expanded]');
  const volet = (): Element | null =>
    racine.querySelector('#' + bouton()?.getAttribute('aria-controls'));

  it('déplie ses cartes puis se referme avec Échap en rendant le focus', async () => {
    await monter();
    expect(volet()?.hasAttribute('inert')).toBe(true);
    bouton()?.click();
    await fixture.whenStable();
    expect(bouton()?.getAttribute('aria-expanded')).toBe('true');
    expect(volet()?.hasAttribute('inert')).toBe(false);
    volet()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(volet()?.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(bouton());
  });

  it('se referme au clic en dehors', async () => {
    await monter({ ouverte: true });
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouverte()).toBe(false);
  });
});
