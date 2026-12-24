import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormulaireRecuComponent } from '../formulaire-recu.component';

describe('FormulaireRecuComponent', () => {
  let fixture: ComponentFixture<FormulaireRecuComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FormulaireRecuComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Commande',
      enseigne: 'Halle',
      champs: [
        { nom: 'prenom', libelle: 'Prénom' },
        { nom: 'taille', libelle: 'Taille', choix: ['Petit', 'Grand'] },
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

  it('imprime une ligne par réponse, puis repart à zéro', async () => {
    await monter();
    const envoyer = vi.fn();
    fixture.componentInstance.envoyer.subscribe(envoyer);
    const pleines = (): number => racine.querySelectorAll('[data-pleine]').length;
    const champ = racine.querySelector('input') as HTMLInputElement;
    champ.value = 'Awa';
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(pleines()).toBe(1);
    const liste = racine.querySelector('select') as HTMLSelectElement;
    liste.value = 'Grand';
    liste.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    // La dernière ligne, le code-barres, vient quand tout est rempli.
    expect(pleines()).toBe(3);
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(envoyer).toHaveBeenCalledWith({ prenom: 'Awa', taille: 'Grand' });
    expect(pleines()).toBe(0);
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('C’est noté');
  });
});
