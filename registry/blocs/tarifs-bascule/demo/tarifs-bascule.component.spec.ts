import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TarifsBasculeComponent } from '../tarifs-bascule.component';

describe('TarifsBasculeComponent', () => {
  let fixture: ComponentFixture<TarifsBasculeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TarifsBasculeComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Tarifs',
      formules: [{ nom: 'A', mois: 100, annee: 80, points: ['x'], action: 'Choisir', lien: '#a' }],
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

  it('fait rouler le prix et montre l’économie à l’année', async () => {
    await monter();
    const lu = (): string | undefined => racine.querySelector('li p > span')?.textContent?.trim();
    const utiles = (): number => racine.querySelectorAll('[data-utile]').length;
    expect(lu()).toBe('100 € par mois');
    expect(utiles()).toBe(3);
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(lu()).toBe('80 € par mois');
    expect(utiles()).toBe(2);
    expect(racine.textContent).toContain('240 € gagnés par an');
    expect(fixture.componentInstance.annuel()).toBe(true);
  });
});
