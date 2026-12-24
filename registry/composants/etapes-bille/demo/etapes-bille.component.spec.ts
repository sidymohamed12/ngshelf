import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EtapesBilleComponent } from '../etapes-bille.component';

describe('EtapesBilleComponent', () => {
  let fixture: ComponentFixture<EtapesBilleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(EtapesBilleComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Commande',
      etapes: ['Panier', 'Adresse', 'Paiement'],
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

  it('dit l’étape en cours et permet de revenir aux précédentes seulement', async () => {
    await monter({ actuelle: 1 });
    expect(racine.querySelector('[aria-current="step"]')?.textContent?.trim()).toBe('Adresse');
    const boutons = [...racine.querySelectorAll('button')];
    expect(boutons.map((bouton) => bouton.textContent?.trim())).toEqual(['Panier']);
    boutons[0]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actuelle()).toBe(0);
    expect(racine.querySelector('button')).toBeNull();
  });

  it('ne propose aucun retour quand la navigation est coupée', async () => {
    await monter({ actuelle: 2, navigable: false });
    expect(racine.querySelector('button')).toBeNull();
  });

  it('saute seulement quand l’étape change, et jamais sans animations', async () => {
    const animer = vi.fn();
    HTMLElement.prototype.animate = animer;
    try {
      await monter({ actuelle: 1 });
      expect(animer).not.toHaveBeenCalled();
      fixture.componentRef.setInput('actuelle', 2);
      await fixture.whenStable();
      expect(animer).toHaveBeenCalledTimes(3);
      fixture.componentRef.setInput('animations', false);
      fixture.componentRef.setInput('actuelle', 0);
      await fixture.whenStable();
      expect(animer).toHaveBeenCalledTimes(3);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });
});
