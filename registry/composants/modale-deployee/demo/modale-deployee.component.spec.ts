import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModaleDeployeeComponent } from '../modale-deployee.component';

describe('ModaleDeployeeComponent', () => {
  let fixture: ComponentFixture<ModaleDeployeeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ModaleDeployeeComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Inviter',
      titre: 'Inviter dans l’équipe',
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

  const fenetre = (): HTMLDialogElement => racine.querySelector('dialog') as HTMLDialogElement;

  beforeEach(() => {
    // jsdom ne connaît pas les dialogues modaux.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });

  it('s’ouvre par son bouton et se ferme par la croix', async () => {
    await monter();
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(fenetre().open).toBe(true);
    fenetre().querySelector('button')?.click();
    await fixture.whenStable();
    expect(fenetre().open).toBe(false);
  });

  it('se ferme par Échap et par un clic sur le voile, pas sur le contenu', async () => {
    await monter({ ouverte: true });
    fenetre().querySelector('h2')?.click();
    expect(fixture.componentInstance.ouverte()).toBe(true);
    fenetre().dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(fixture.componentInstance.ouverte()).toBe(false);
    fixture.componentInstance.ouverte.set(true);
    await fixture.whenStable();
    fenetre().click();
    expect(fixture.componentInstance.ouverte()).toBe(false);
  });

  it('attend la fin du retour avant de se fermer', async () => {
    const jouees: { onfinish: (() => void) | null; cancel: () => void }[] = [];
    HTMLElement.prototype.animate = vi.fn(() => {
      const animation = { onfinish: null, cancel: vi.fn() };
      jouees.push(animation);
      return animation as unknown as Animation;
    });
    try {
      await monter({ ouverte: true });
      jouees.length = 0;
      fixture.componentInstance.ouverte.set(false);
      await fixture.whenStable();
      expect(fenetre().open).toBe(true);
      jouees[0]?.onfinish?.();
      expect(fenetre().open).toBe(false);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });
});
