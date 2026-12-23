import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BilletDetachableComponent } from '../billet-detachable.component';

describe('BilletDetachableComponent', () => {
  let fixture: ComponentFixture<BilletDetachableComponent>;
  let racine: HTMLElement;
  let reservations: number;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BilletDetachableComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'Concert', ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    reservations = 0;
    fixture.componentInstance.reserve.subscribe(() => reservations++);
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });
  const talon = (): HTMLButtonElement => racine.querySelector('button') as HTMLButtonElement;
  function pointer(type: string, x: number): void {
    talon().dispatchEvent(new MouseEvent(type, { clientX: x, bubbles: true }));
  }

  it('se détache au clic, une seule fois, et annonce la confirmation', async () => {
    await monter({ animations: false });
    talon().focus();
    talon().click();
    await fixture.whenStable();
    talon().click();
    await fixture.whenStable();
    expect(reservations).toBe(1);
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('Place réservée');
    expect(document.activeElement).toBe(racine.querySelector('[tabindex="-1"]'));
  });

  it('pivote quand on le tire et revient si on le lâche trop tôt', async () => {
    await monter();
    vi.spyOn(talon().parentElement as HTMLElement, 'offsetLeft', 'get').mockReturnValue(800);
    pointer('pointerdown', 0);
    pointer('pointermove', 60);
    expect(talon().style.transform).toBe('rotate(7.8deg)');
    pointer('pointerup', 60);
    expect(talon().style.transform).toBe('');
    expect(fixture.componentInstance.detache()).toBe(false);
  });

  it('se tire vers le bas quand le talon est sous le billet', async () => {
    await monter();
    pointer('pointerdown', 0);
    talon().dispatchEvent(new MouseEvent('pointermove', { clientY: 60, bubbles: true }));
    expect(talon().style.transform).toBe('rotate(-7.8deg)');
  });

  it('se déchire quand on tire assez loin', async () => {
    await monter();
    const chute = { onfinish: null as (() => void) | null, cancel: vi.fn() };
    talon().animate = vi.fn().mockReturnValue(chute);
    vi.spyOn(talon().parentElement as HTMLElement, 'offsetLeft', 'get').mockReturnValue(800);
    pointer('pointerdown', 0);
    pointer('pointermove', 200);
    expect(reservations).toBe(0);
    chute.onfinish?.();
    expect(reservations).toBe(1);
    expect(fixture.componentInstance.detache()).toBe(true);
  });
});
