import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListeRatureeComponent } from '../liste-raturee.component';

describe('ListeRatureeComponent', () => {
  let fixture: ComponentFixture<ListeRatureeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ListeRatureeComponent);
    for (const [nom, valeur] of Object.entries({
      legende: 'Départ',
      taches: ['Eau', 'Gaz'],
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

  const cases = (): HTMLInputElement[] => [...racine.querySelectorAll('input')];

  it('coche, décoche, et annonce le bilan', async () => {
    await monter();
    const bilan = (): string => racine.querySelector('[role="status"]')?.textContent?.trim() ?? '';
    expect(bilan()).toBe('0 sur 2');
    cases()[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.cochees()).toEqual([1]);
    expect(bilan()).toBe('1 sur 2');
    cases()[0]?.click();
    await fixture.whenStable();
    expect(bilan()).toBe('Tout est fait');
    cases()[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.cochees()).toEqual([0]);
  });

  it('ne lance les confettis qu’à la dernière case, et jamais sans animations', async () => {
    const animer = vi.fn();
    HTMLElement.prototype.animate = animer;
    try {
      await monter();
      cases()[0]?.click();
      expect(animer).not.toHaveBeenCalled();
      cases()[1]?.click();
      expect(animer).toHaveBeenCalled();
      animer.mockClear();
      racine.remove();
      await monter({ animations: false, cochees: [0] });
      cases()[1]?.click();
      expect(animer).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });
});
