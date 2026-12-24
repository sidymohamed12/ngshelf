import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChargementEscalierComponent } from '../chargement-escalier.component';

describe('ChargementEscalierComponent', () => {
  let fixture: ComponentFixture<ChargementEscalierComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChargementEscalierComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'On prépare',
      libelleFini: 'Prêt',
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

  it('annonce la fin et couche l’escalier', async () => {
    await monter();
    const annonce = (): string | undefined =>
      racine.querySelector('[role="status"] [data-ici]')?.textContent?.trim();
    expect(annonce()).toBe('On prépare');
    fixture.componentRef.setInput('fini', true);
    await fixture.whenStable();
    expect(annonce()).toBe('Prêt');
    expect(racine.querySelector('[data-fini]')).not.toBeNull();
  });
});
