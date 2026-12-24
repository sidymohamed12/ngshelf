import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChargementColonnesComponent } from '../chargement-colonnes.component';

describe('ChargementColonnesComponent', () => {
  let fixture: ComponentFixture<ChargementColonnesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChargementColonnesComponent);
    for (const [nom, valeur] of Object.entries({ valeur: 0, ...entrees })) {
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

  const barre = (): Element | null => racine.querySelector('[role="progressbar"]');
  const contenu = (): Element | null => barre()?.previousElementSibling ?? null;

  it('garde le contenu inerte jusqu’à cent, puis lève le rideau', async () => {
    await monter({ colonnes: 4 });
    expect(contenu()?.hasAttribute('inert')).toBe(true);
    fixture.componentRef.setInput('valeur', 47);
    await fixture.whenStable();
    expect(barre()?.getAttribute('aria-valuenow')).toBe('47');
    fixture.componentRef.setInput('valeur', 130);
    await fixture.whenStable();
    expect(barre()?.getAttribute('aria-valuenow')).toBe('100');
    expect(contenu()?.hasAttribute('inert')).toBe(false);
    expect(racine.querySelector('[data-pret]')).not.toBeNull();
  });
});
