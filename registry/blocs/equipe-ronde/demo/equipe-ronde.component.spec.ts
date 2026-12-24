import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipeRondeComponent } from '../equipe-ronde.component';

describe('EquipeRondeComponent', () => {
  let fixture: ComponentFixture<EquipeRondeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(EquipeRondeComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Équipe',
      membres: ['A', 'B', 'C', 'D', 'E'].map((nom) => ({ nom, role: 'x', photo: 'a.jpg' })),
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

  const tours = (): number =>
    Number(
      racine.querySelector<HTMLElement>('[style*="--tours"]')?.style.getPropertyValue('--tours'),
    );

  it('tourne par le chemin le plus court', async () => {
    await monter();
    racine.querySelectorAll('button')[4]?.click();
    await fixture.whenStable();
    expect(tours()).toBeCloseTo(0.2);
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(tours()).toBeCloseTo(-0.2);
    expect(racine.querySelector('[data-etat="ici"]')?.textContent).toContain('B');
  });

  it('se parcourt aux flèches', async () => {
    await monter();
    racine
      .querySelector('[role="group"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-pressed')).toBe('true');
    expect(fixture.componentInstance.actif()).toBe(1);
  });
});
