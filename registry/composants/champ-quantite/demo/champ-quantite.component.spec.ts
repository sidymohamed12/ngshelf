import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChampQuantiteComponent } from '../champ-quantite.component';

describe('ChampQuantiteComponent', () => {
  let fixture: ComponentFixture<ChampQuantiteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChampQuantiteComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Places',
      minimum: 1,
      maximum: 12,
      valeur: 9,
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

  const compteur = (): HTMLElement => racine.querySelector('[role="spinbutton"]') as HTMLElement;
  async function frapper(key: string): Promise<void> {
    compteur().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    await fixture.whenStable();
  }

  it('compte au clic et au clavier, sans dépasser les limites', async () => {
    await monter();
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(compteur().getAttribute('aria-valuenow')).toBe('10');
    await frapper('PageUp');
    expect(fixture.componentInstance.valeur()).toBe(12);
    await frapper('Home');
    expect(fixture.componentInstance.valeur()).toBe(1);
  });

  it('ouvre un rouleau de plus en passant à dix', async () => {
    await monter();
    const utiles = (): number => racine.querySelectorAll('[data-utile]').length;
    expect(utiles()).toBe(1);
    await frapper('ArrowUp');
    expect(utiles()).toBe(2);
  });
});
