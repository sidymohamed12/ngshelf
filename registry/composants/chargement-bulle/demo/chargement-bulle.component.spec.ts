import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChargementBulleComponent } from '../chargement-bulle.component';

describe('ChargementBulleComponent', () => {
  let fixture: ComponentFixture<ChargementBulleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChargementBulleComponent);
    for (const [nom, valeur] of Object.entries({ libelle: 'Envoi', valeur: 20, ...entrees })) {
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

  const barre = (): HTMLElement => racine.querySelector('[role="progressbar"]') as HTMLElement;
  const bulle = (): string => barre().querySelector('span')?.textContent?.trim() ?? '';

  it('annonce la valeur, bornée entre 0 et 100, et la fin', async () => {
    await monter({ valeur: 140, animations: false });
    expect(barre().getAttribute('aria-valuenow')).toBe('100');
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Terminé');
    fixture.componentRef.setInput('valeur', 42);
    await fixture.whenStable();
    expect(barre().getAttribute('aria-valuenow')).toBe('42');
    expect(bulle()).toBe('42 %');
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('');
  });

  it('rejoint la valeur sur un ressort, en penchant, puis s’arrête', async () => {
    let rappels: FrameRequestCallback[] = [];
    await monter();
    const style = (racine.firstElementChild as HTMLElement).style;
    // Laisse finir le premier calcul, au repos, avant de tenir l'horloge.
    await vi.waitFor(() => expect(style.getPropertyValue('--angle')).toBe('0.00deg'), 4000);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    fixture.componentRef.setInput('valeur', 80);
    TestBed.tick();
    let penche = 0;
    let images = 0;
    while (rappels.length && images++ < 900) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(images * 16);
      penche = Math.min(penche, Number.parseFloat(style.getPropertyValue('--angle')) || 0);
    }
    expect(penche).toBeLessThan(-5);
    expect(images).toBeLessThan(900);
    expect(Number(style.getPropertyValue('--x'))).toBe(0.8);
    expect(style.getPropertyValue('--angle')).toBe('0.00deg');
  });
});
