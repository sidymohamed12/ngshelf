import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PileNotificationsComponent } from '../pile-notifications.component';

const NOTIFICATIONS = ['Colis', 'Message', 'Paiement', 'Réunion'].map((titre, id) => ({
  id,
  titre,
  texte: 'Texte ' + titre,
}));

describe('PileNotificationsComponent', () => {
  let fixture: ComponentFixture<PileNotificationsComponent>;
  let racine: HTMLElement;

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
  });
  afterEach(() => {
    fixture.nativeElement.remove();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PileNotificationsComponent);
    const toutes = { notifications: NOTIFICATIONS, animations: false, ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  const places = (): HTMLElement[] => [...racine.querySelectorAll('li')];
  const titres = (): (string | undefined)[] =>
    [...racine.querySelectorAll('h3')].map((t) => t.textContent?.trim());
  function pointer(cible: Element, type: string, x: number, pointerType = 'mouse'): void {
    const evenement = new MouseEvent(type, { clientX: x, bubbles: true });
    Object.defineProperty(evenement, 'pointerType', { value: pointerType });
    cible.dispatchEvent(evenement);
  }

  it('empile les cartes, cache les plus anciennes et annonce la dernière', async () => {
    await monter();
    expect(places().map((p) => p.hasAttribute('data-cachee'))).toEqual([false, false, false, true]);
    expect(places()[1]?.style.transform).toBe('translateY(12px) scale(0.945)');
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Colis. Texte Colis');
  });

  it('se déplie au survol puis se replie', async () => {
    await monter();
    const zone = racine.querySelector('section') as HTMLElement;
    pointer(zone, 'pointerenter', 0);
    await fixture.whenStable();
    expect(places().map((p) => p.style.transform)).toEqual(
      [0, 90, 180, 270].map((y) => `translateY(${y}px)`),
    );
    pointer(zone, 'pointerleave', 0);
    await fixture.whenStable();
    expect(places()[3]?.hasAttribute('data-cachee')).toBe(true);
  });

  it('retire une carte glissée assez loin, et garde les autres', async () => {
    await monter();
    const retirees: string[] = [];
    fixture.componentInstance.retiree.subscribe((n) => retirees.push(n.titre));
    const carte = racine.querySelector('[data-carte]') as HTMLElement;
    pointer(carte, 'pointerdown', 0);
    pointer(carte, 'pointermove', 140);
    pointer(carte, 'pointerup', 140);
    await fixture.whenStable();
    expect(titres()).toEqual(['Message', 'Paiement', 'Réunion']);
    expect(retirees).toEqual(['Colis']);
  });

  it('passe le focus à la carte suivante quand on retire au clavier', async () => {
    await monter();
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(titres()).toEqual(['Colis', 'Paiement', 'Réunion']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Retirer : Paiement');
  });

  it('se déplie d’un toucher et se replie en touchant ailleurs', async () => {
    await monter();
    const carte = racine.querySelector('[data-carte]') as HTMLElement;
    pointer(carte, 'pointerdown', 0, 'touch');
    pointer(carte, 'pointerup', 0, 'touch');
    await fixture.whenStable();
    expect(racine.querySelector('ol')?.hasAttribute('data-ouverte')).toBe(true);
    pointer(document.body, 'pointerdown', 0, 'touch');
    await fixture.whenStable();
    expect(racine.querySelector('ol')?.hasAttribute('data-ouverte')).toBe(false);
  });
});
