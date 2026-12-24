import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccordeonRessortComponent } from '../accordeon-ressort.component';

describe('AccordeonRessortComponent', () => {
  let fixture: ComponentFixture<AccordeonRessortComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AccordeonRessortComponent);
    for (const [nom, valeur] of Object.entries({
      lignes: ['A', 'B', 'C'].map((titre) => ({ titre, texte: 'Texte ' + titre })),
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

  const lignes = (): HTMLElement[] =>
    [...racine.querySelectorAll<HTMLElement>('[role="region"]')].map(
      (volet) => volet.parentElement as HTMLElement,
    );
  async function toucher(rang: number): Promise<void> {
    racine.querySelectorAll('button')[rang]?.click();
    await fixture.whenStable();
  }

  it('ouvre une ligne à la fois et la détache de ses voisines', async () => {
    await monter();
    await toucher(1);
    expect(lignes().map((ligne) => ligne.hasAttribute('data-ouverte'))).toEqual([
      false,
      true,
      false,
    ]);
    expect(lignes()[0]?.hasAttribute('data-bas')).toBe(true);
    expect(lignes()[2]?.hasAttribute('data-haut')).toBe(true);
    await toucher(2);
    expect(racine.querySelectorAll('[aria-expanded="true"]')).toHaveLength(1);
  });

  it('se referme au second clic et rend le contenu caché inerte', async () => {
    await monter({ ouverte: 0 });
    expect(racine.querySelectorAll('[inert]')).toHaveLength(2);
    await toucher(0);
    expect(racine.querySelectorAll('[inert]')).toHaveLength(3);
    expect(lignes()[1]?.hasAttribute('data-haut')).toBe(false);
  });
});
