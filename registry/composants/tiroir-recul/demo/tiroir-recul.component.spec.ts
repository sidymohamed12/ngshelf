import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TiroirReculComponent } from '../tiroir-recul.component';

describe('TiroirReculComponent', () => {
  let fixture: ComponentFixture<TiroirReculComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TiroirReculComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'Panier', ...entrees })) {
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

  it('fait reculer la page à l’ouverture et la rend à la fermeture', async () => {
    const page = document.createElement('div');
    await monter({ page });
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    expect(dialogue().open).toBe(true);
    expect(page.style.scale).toBe('0.93');
    dialogue().dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(dialogue().dataset['etat']).toBe('sorti');
    expect(page.style.scale).toBe('');
    await vi.waitFor(() => expect(dialogue().open).toBe(false), 4000);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('s’ouvre et se ferme d’un coup sans mouvement', async () => {
    const page = document.createElement('div');
    await monter({ page, animations: false, ouvert: true });
    expect(page.style.scale).toBe('');
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(dialogue().open).toBe(false);
  });
});
