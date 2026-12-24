import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoutiqueRayonComponent } from '../boutique-rayon.component';

describe('BoutiqueRayonComponent', () => {
  let fixture: ComponentFixture<BoutiqueRayonComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BoutiqueRayonComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Halle',
      titre: 'L’étal',
      produits: [
        { id: 'a', nom: 'Miel', detail: 'x', prix: 9, rayon: 'Placard', image: 'a.jpg' },
        { id: 'b', nom: 'Raisin', detail: 'x', prix: 3, rayon: 'Fruits', image: 'b.jpg' },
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

  const noms = (): (string | undefined)[] =>
    [...racine.querySelectorAll('h2')].map((nom) => nom.textContent?.trim());
  const filtre = (rang: number): HTMLButtonElement =>
    racine.querySelectorAll<HTMLButtonElement>('[role="group"] button')[rang] as HTMLButtonElement;

  it('range les produits du rayon choisi, une fois les autres sortis', async () => {
    await monter();
    filtre(2).click();
    await fixture.whenStable();
    expect(racine.querySelector('[data-produit="a"]')?.hasAttribute('data-part')).toBe(true);
    await vi.waitFor(() => expect(noms()).toEqual(['Raisin']), 4000);
    filtre(0).click();
    await vi.waitFor(() => expect(noms()).toEqual(['Miel', 'Raisin']), 4000);
  });

  it('tient le panier et le donne à la commande', async () => {
    await monter({ animations: false });
    const commander = vi.fn();
    fixture.componentInstance.commander.subscribe(commander);
    const ajouter = racine.querySelector<HTMLElement>('li button');
    ajouter?.click();
    ajouter?.click();
    await fixture.whenStable();
    expect(racine.querySelector('[role="status"]')?.textContent).toBe('2');
    expect(racine.querySelector('[data-pleine] p')?.textContent).toContain('18,00');
    racine.querySelector<HTMLElement>('[data-pleine] button')?.click();
    expect(commander).toHaveBeenCalledWith({ a: 2 });
    racine.querySelectorAll<HTMLElement>('li button')[1]?.click();
    racine.querySelectorAll<HTMLElement>('li button')[1]?.click();
    await fixture.whenStable();
    expect(racine.querySelector('[data-pleine]')).toBeNull();
  });
});
