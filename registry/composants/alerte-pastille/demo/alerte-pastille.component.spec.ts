import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertePastilleComponent } from '../alerte-pastille.component';

describe('AlertePastilleComponent', () => {
  let fixture: ComponentFixture<AlertePastilleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AlertePastilleComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Fermé lundi',
      texte: 'On revient mardi.',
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

  it('se range et se rouvre avec le même bouton', async () => {
    await monter();
    const bouton = racine.querySelector('button') as HTMLButtonElement;
    bouton.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouverte()).toBe(false);
    expect(bouton.getAttribute('aria-label')).toBe('Rouvrir l’annonce : Fermé lundi');
    expect(racine.querySelector('[role="status"]')?.hasAttribute('inert')).toBe(true);
    bouton.click();
    await fixture.whenStable();
    expect(racine.querySelector('[data-ouverte]')).not.toBeNull();
  });
});
