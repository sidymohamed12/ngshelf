import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LiensApercuComponent } from '../liens-apercu.component';

describe('LiensApercuComponent', () => {
  let fixture: ComponentFixture<LiensApercuComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LiensApercuComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Chantiers',
      liens: ['A', 'B', 'C'].map((libelle) => ({ libelle, href: '#', image: libelle + '.jpg' })),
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
    [...racine.querySelectorAll('img')].map((image) => image.dataset['etat']);
  async function entrer(rang: number): Promise<void> {
    racine
      .querySelectorAll('a')
      [rang]?.dispatchEvent(new MouseEvent('pointerenter', { clientX: 10, clientY: 10 }));
    await fixture.whenStable();
  }

  it('montre la photo du lien visé, chasse la précédente, puis se referme', async () => {
    await monter();
    const nav = racine.querySelector('nav');
    await entrer(0);
    expect(nav?.hasAttribute('data-ouvert')).toBe(true);
    await entrer(2);
    expect(etats()).toEqual(['sorti', 'attente', 'ici']);
    nav?.dispatchEvent(new MouseEvent('pointerleave'));
    await fixture.whenStable();
    expect(nav?.hasAttribute('data-ouvert')).toBe(false);
    expect(etats()[2]).toBe('sorti');
  });

  it('suit aussi le focus', async () => {
    await monter();
    racine.querySelectorAll('a')[1]?.focus();
    await fixture.whenStable();
    expect(etats()).toEqual(['attente', 'ici', 'attente']);
  });
});
