import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelecteurMoletteComponent } from '../selecteur-molette.component';

const COLONNES = [
  { libelle: 'Jour', options: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi'] },
  { libelle: 'Heure', options: ['08', '09', '10'] },
];

describe('SelecteurMoletteComponent', () => {
  let fixture: ComponentFixture<SelecteurMoletteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(SelecteurMoletteComponent);
    const toutes = { label: 'Rendez-vous', colonnes: COLONNES, animations: false, ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  const molette = (i: number): HTMLElement =>
    racine.querySelectorAll<HTMLElement>('[role="listbox"]')[i] as HTMLElement;
  const choisies = (): (string | undefined)[] =>
    [...racine.querySelectorAll('[aria-selected="true"]')].map((o) => o.textContent?.trim());
  async function presser(i: number, key: string): Promise<void> {
    molette(i).dispatchEvent(new KeyboardEvent('keydown', { key }));
    await fixture.whenStable();
  }

  it('annonce une liste par colonne, avec une ligne choisie dans chacune', async () => {
    await monter({ choix: [2, 1] });
    expect(molette(0).getAttribute('aria-label')).toBe('Jour');
    expect(choisies()).toEqual(['Mercredi', '09']);
    const active = molette(1).getAttribute('aria-activedescendant') ?? '';
    expect(racine.querySelector('#' + active)?.textContent?.trim()).toBe('09');
  });

  it('se règle au clavier sans sortir des bornes', async () => {
    await monter();
    await presser(0, 'ArrowDown');
    expect(fixture.componentInstance.choix()).toEqual([1, 0]);
    await presser(0, 'End');
    await presser(0, 'ArrowDown');
    expect(choisies()[0]).toBe('Jeudi');
    await presser(0, 'm');
    await presser(0, 'e');
    expect(choisies()[0]).toBe('Mercredi');
  });

  it('choisit la ligne cliquée et ramène un choix hors bornes', async () => {
    await monter({ choix: [9, 0] });
    expect(choisies()[0]).toBe('Jeudi');
    racine.querySelectorAll<HTMLElement>('[role="option"]')[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.choix()).toEqual([1, 0]);
  });

  it('retient la ligne au centre une fois le défilement calmé', async () => {
    await monter();
    const cible = molette(0);
    vi.spyOn(
      cible.querySelector('[role="option"]') as HTMLElement,
      'offsetHeight',
      'get',
    ).mockReturnValue(44);
    cible.scrollTop = 90;
    cible.dispatchEvent(new Event('scroll'));
    expect(choisies()[0]).toBe('Lundi');
    await vi.waitFor(() => expect(fixture.componentInstance.choix()).toEqual([2, 0]));
  });
});
