import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MenuEventailComponent } from '../menu-eventail.component';

describe('MenuEventailComponent', () => {
  let fixture: ComponentFixture<MenuEventailComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(MenuEventailComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Ajouter',
      actions: ['Note', 'Photo', 'Lieu'].map((libelle) => ({ libelle, trace: 'M0 0' })),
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

  const bouton = (): HTMLElement => racine.querySelector('[aria-haspopup]') as HTMLElement;
  const elements = (): HTMLElement[] => [
    ...racine.querySelectorAll<HTMLElement>('[role="menuitem"]'),
  ];
  async function presser(key: string): Promise<void> {
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  }

  it('se parcourt aux flèches, et Échap rend le focus au bouton', async () => {
    await monter();
    bouton().focus();
    await presser('ArrowUp');
    expect(bouton().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(elements()[0]);
    await presser('ArrowDown');
    expect(document.activeElement).toBe(elements()[2]);
    await presser('Escape');
    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bouton());
  });

  it('émet le rang choisi et se referme', async () => {
    await monter({ ouvert: true });
    const choix: number[] = [];
    fixture.componentInstance.choisie.subscribe((rang) => choix.push(rang));
    elements()[1]?.click();
    expect(choix).toEqual([1]);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('se ferme d’un clic à côté', async () => {
    await monter({ ouvert: true });
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });
});
