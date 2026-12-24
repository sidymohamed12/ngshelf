import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TarifsCurseurComponent } from '../tarifs-curseur.component';

describe('TarifsCurseurComponent', () => {
  let fixture: ComponentFixture<TarifsCurseurComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TarifsCurseurComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Tarifs',
      formules: [
        { nom: 'A', jusqua: 10, prix: 9, atouts: ['x'] },
        { nom: 'B', jusqua: 30, prix: 7, atouts: ['y'] },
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

  const prix = (): string => racine.querySelector('output')?.textContent?.trim() ?? '';
  const active = (): string =>
    racine.querySelector('li[data-active] p')?.textContent?.trim().charAt(0) ?? '';
  async function regler(valeur: string): Promise<void> {
    const curseur = racine.querySelector('input') as HTMLInputElement;
    curseur.value = valeur;
    curseur.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('calcule le prix de la formule atteinte, bornes comprises', async () => {
    await monter();
    await regler('10');
    expect([prix(), active()]).toEqual(['90 € par mois pour 10 personnes', 'A']);
    await regler('11');
    expect([prix(), active()]).toEqual(['77 € par mois pour 11 personnes', 'B']);
    await regler('60');
    expect([prix(), active()]).toEqual(['420 € par mois pour 60 personnes', 'B']);
  });

  it('allume un point par personne', async () => {
    await monter({ quantite: 12, max: 40 });
    expect(racine.querySelectorAll('[data-allume]')).toHaveLength(12);
  });

  it('émet la taille choisie', async () => {
    await monter({ quantite: 14 });
    const choix: number[] = [];
    fixture.componentInstance.choisir.subscribe((taille) => choix.push(taille));
    racine.querySelector('button')?.click();
    expect(choix).toEqual([14]);
  });
});
