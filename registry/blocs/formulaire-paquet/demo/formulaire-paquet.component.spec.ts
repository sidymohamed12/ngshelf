import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormulairePaquetComponent } from '../formulaire-paquet.component';

describe('FormulairePaquetComponent', () => {
  let fixture: ComponentFixture<FormulairePaquetComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FormulairePaquetComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Réserver',
      questions: [
        { cle: 'combien', question: 'Combien ?', choix: ['Deux', 'Trois'] },
        { cle: 'nom', question: 'Quel nom ?' },
      ],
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

  const formulaires = (): HTMLFormElement[] => [...racine.querySelectorAll('form')];
  async function donnerNom(nom: string): Promise<void> {
    (formulaires()[1]?.querySelector('input') as HTMLInputElement).value = nom;
    formulaires()[1]?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('passe d’une carte à l’autre et rend toutes les réponses', async () => {
    await monter();
    const envoyer = vi.fn();
    fixture.componentInstance.envoyer.subscribe(envoyer);
    formulaires()[0]?.querySelectorAll<HTMLElement>('[aria-pressed]')[1]?.click();
    await fixture.whenStable();
    expect(formulaires()[0]?.hasAttribute('data-passee')).toBe(true);
    await donnerNom(' ');
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('Écrivez');
    await donnerNom('Awa');
    expect(envoyer).toHaveBeenCalledWith({ combien: 'Trois', nom: 'Awa' });
  });

  it('revient à une carte déjà répondue', async () => {
    await monter();
    formulaires()[0]?.querySelector<HTMLElement>('[aria-pressed]')?.click();
    await fixture.whenStable();
    racine.querySelector<HTMLElement>('[aria-label^="Modifier"]')?.click();
    await fixture.whenStable();
    expect(formulaires()[0]?.hasAttribute('inert')).toBe(false);
    expect(formulaires()[0]?.querySelector('[aria-pressed="true"]')?.textContent?.trim()).toBe(
      'Deux',
    );
  });
});
