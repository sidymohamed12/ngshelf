import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavbarMarchesComponent } from '../navbar-marches.component';

describe('NavbarMarchesComponent', () => {
  let fixture: ComponentFixture<NavbarMarchesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NavbarMarchesComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Grève',
      liens: ['A', 'B', 'C'].map((libelle) => ({ libelle, href: '#' + libelle, image: 'a.jpg' })),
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

  const panneau = (): HTMLDialogElement => racine.querySelector('dialog') as HTMLDialogElement;

  beforeEach(() => {
    // jsdom ne sait pas ouvrir un dialogue.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement): void {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement): void {
      this.open = false;
    };
  });

  it('joue sa sortie avant de fermer le dialogue', async () => {
    await monter();
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(panneau().open).toBe(true);
    expect(panneau().dataset['etat']).toBe('ici');
    panneau().dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(panneau().open).toBe(true);
    expect(panneau().dataset['etat']).toBe('sorti');
    await vi.waitFor(() => expect(panneau().open).toBe(false), 2000);
  });

  it('se ferme d’un coup sans mouvement et montre la photo du lien visé', async () => {
    await monter({ animations: false, ouvert: true });
    panneau().querySelectorAll('li a')[1]?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();
    const photos = [...panneau().querySelectorAll<HTMLElement>('span[data-etat]')];
    expect(photos.map((photo) => photo.dataset['etat'])).toEqual(['sorti', 'ici', 'attente']);
    fixture.componentRef.setInput('ouvert', false);
    await fixture.whenStable();
    expect(panneau().open).toBe(false);
  });
});
