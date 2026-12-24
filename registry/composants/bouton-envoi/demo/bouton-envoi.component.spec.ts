import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoutonEnvoiComponent } from '../bouton-envoi.component';

describe('BoutonEnvoiComponent', () => {
  let fixture: ComponentFixture<BoutonEnvoiComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BoutonEnvoiComponent);
    for (const [nom, valeur] of Object.entries({ etat: 'repos', ...entrees })) {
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

  const bouton = (): HTMLButtonElement => racine.querySelector('button') as HTMLButtonElement;
  async function passer(etat: string): Promise<void> {
    fixture.componentRef.setInput('etat', etat);
    await fixture.whenStable();
  }

  it('n’envoie qu’au repos ou après un échec', async () => {
    await monter();
    const envoyer = vi.fn();
    fixture.componentInstance.envoyer.subscribe(envoyer);
    bouton().click();
    await passer('envoi');
    bouton().click();
    expect(bouton().getAttribute('aria-disabled')).toBe('true');
    await passer('fait');
    bouton().click();
    expect(envoyer).toHaveBeenCalledTimes(1);
    await passer('echec');
    bouton().click();
    expect(envoyer).toHaveBeenCalledTimes(2);
  });

  it('annonce l’avancement et le résultat', async () => {
    await monter({ libelleFait: 'Demande envoyée' });
    const annonce = (): string | null | undefined =>
      racine.querySelector('[role="status"]')?.textContent;
    await passer('envoi');
    expect(annonce()).toBe('Envoi en cours');
    await passer('fait');
    expect(annonce()).toBe('Demande envoyée');
  });
});
