import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModaleFenteComponent } from '../modale-fente.component';

describe('ModaleFenteComponent', () => {
  let fixture: ComponentFixture<ModaleFenteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ModaleFenteComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'Quitter ?', ...entrees })) {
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

  beforeEach(() => {
    // jsdom ne connaît pas l'ouverture des dialogues.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.open = false;
    };
  });
  const dialogue = (): HTMLDialogElement => racine.querySelector('dialog') as HTMLDialogElement;

  it('joue sa sortie avant de se fermer, avec Échap', async () => {
    await monter({ ouverte: true });
    expect(dialogue().open).toBe(true);
    dialogue().dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(dialogue().dataset['etat']).toBe('sorti');
    await vi.waitFor(() => expect(dialogue().open).toBe(false), 4000);
    expect(fixture.componentInstance.ouverte()).toBe(false);
  });

  it('se ferme d’un coup sans mouvement', async () => {
    await monter({ ouverte: true, animations: false });
    dialogue().click();
    await fixture.whenStable();
    expect(dialogue().open).toBe(false);
  });
});
