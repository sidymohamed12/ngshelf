import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EtapesRubanComponent } from '../etapes-ruban.component';

describe('EtapesRubanComponent', () => {
  let fixture: ComponentFixture<EtapesRubanComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(EtapesRubanComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Commande',
      etapes: ['Panier', 'Adresse', 'Paiement'],
      actif: 1,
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

  it('coche les étapes passées et marque celle en cours', async () => {
    await monter();
    const etapes = [...racine.querySelectorAll('li')];
    expect(etapes[0]?.textContent).toContain('Panier, terminée');
    expect(etapes[1]?.getAttribute('aria-current')).toBe('step');
    fixture.componentRef.setInput('actif', 3);
    await fixture.whenStable();
    expect(racine.querySelectorAll('[data-faite]')).toHaveLength(3);
    expect(racine.querySelector('[data-place="ici"]')?.textContent?.trim()).toBe('Paiement');
  });
});
