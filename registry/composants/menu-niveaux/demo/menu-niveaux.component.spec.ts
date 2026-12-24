import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MenuNiveauxComponent } from '../menu-niveaux.component';

describe('MenuNiveauxComponent', () => {
  let fixture: ComponentFixture<MenuNiveauxComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(MenuNiveauxComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Actions',
      entrees: [{ libelle: 'Renommer' }, { libelle: 'Exporter', enfants: [{ libelle: 'PDF' }] }],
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

  const actif = (): string | undefined => document.activeElement?.textContent?.trim();
  async function frapper(key: string): Promise<void> {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
  }

  it('descend dans un sous-menu, choisit et se ferme', async () => {
    await monter();
    const choisir = vi.fn();
    fixture.componentInstance.choisir.subscribe(choisir);
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(actif()).toBe('Renommer');
    await frapper('ArrowDown');
    (document.activeElement as HTMLElement).click();
    await fixture.whenStable();
    expect(actif()).toBe('PDF');
    (document.activeElement as HTMLElement).click();
    await fixture.whenStable();
    expect(choisir).toHaveBeenCalledWith('PDF');
    expect(racine.querySelector('[data-ouvert]')).toBeNull();
  });

  it('remonte puis ferme avec Échap', async () => {
    await monter();
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    racine.querySelectorAll<HTMLElement>('ul:not([inert]) button')[1]?.click();
    await fixture.whenStable();
    await frapper('Escape');
    expect(actif()).toBe('Exporter');
    await frapper('Escape');
    expect(actif()).toBe('Actions');
  });
});
