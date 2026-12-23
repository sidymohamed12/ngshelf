import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableauGlissantComponent } from '../tableau-glissant.component';

describe('TableauGlissantComponent', () => {
  let fixture: ComponentFixture<TableauGlissantComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TableauGlissantComponent);
    for (const [nom, valeur] of Object.entries({
      legende: 'Ventes',
      colonnes: [
        { cle: 'nom', libelle: 'Nom' },
        { cle: 'prix', libelle: 'Prix', nombre: true, unite: '€' },
      ],
      lignes: [
        { nom: 'Éclair', prix: 3 },
        { nom: 'Baguette', prix: 1200 },
        { nom: 'Flan', prix: 25 },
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

  const colonne = (rang: number): string[] =>
    [...racine.querySelectorAll('tbody tr')].map(
      (ligne) => ligne.children[rang]?.textContent?.trim() ?? '',
    );
  async function trier(rang: number): Promise<void> {
    racine.querySelectorAll('button')[rang]?.click();
    await fixture.whenStable();
  }

  it('trie les textes avec leurs accents, puis dans l’autre sens', async () => {
    await monter();
    expect(colonne(0)).toEqual(['Éclair', 'Baguette', 'Flan']);
    await trier(0);
    expect(colonne(0)).toEqual(['Baguette', 'Éclair', 'Flan']);
    await trier(0);
    expect(colonne(0)).toEqual(['Flan', 'Éclair', 'Baguette']);
  });

  it('trie les nombres du plus grand au plus petit d’abord, et annonce le sens', async () => {
    await monter();
    await trier(1);
    expect(colonne(1).map((texte) => texte.replace(/\s/g, ' '))).toEqual([
      '1 200 €',
      '25 €',
      '3 €',
    ]);
    const entetes = [...racine.querySelectorAll('th')].map((th) => th.getAttribute('aria-sort'));
    expect(entetes).toEqual([null, 'descending']);
  });

  it('garde les lignes et les fait glisser depuis leur ancienne place', async () => {
    const jouees: [Element, string][] = [];
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return [...racine.querySelectorAll('tbody tr')].indexOf(this) * 50;
    });
    HTMLElement.prototype.animate = function (images) {
      jouees.push([this, (images as { transform: string[] }).transform[0] ?? '']);
      return {} as Animation;
    };
    try {
      await monter();
      const eclair = racine.querySelector('tbody tr') as Element;
      expect(jouees).toHaveLength(0);
      await trier(1);
      expect(jouees).toContainEqual([eclair, 'translateY(-100px)']);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });
});
