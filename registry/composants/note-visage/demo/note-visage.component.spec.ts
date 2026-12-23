import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoteVisageComponent } from '../note-visage.component';

describe('NoteVisageComponent', () => {
  let fixture: ComponentFixture<NoteVisageComponent>;
  let racine: HTMLElement;
  /** Images d'animation jouées à la main sur une horloge du test. */
  let rappels: FrameRequestCallback[];
  let horloge: number;

  beforeEach(() => {
    rappels = [];
    horloge = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
  });
  afterEach(() => vi.restoreAllMocks());

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NoteVisageComponent);
    for (const [nom, valeur] of Object.entries({ label: 'Votre avis ?', ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  async function avancer(images: number): Promise<void> {
    for (let i = 0; i < images; i++) {
      horloge += 16;
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(horloge);
    }
    await fixture.whenStable();
  }
  const radios = (): HTMLInputElement[] => [...racine.querySelectorAll('input')];
  const bouche = (): string => [...racine.querySelectorAll('path')].at(-1)?.getAttribute('d') ?? '';
  const mot = (): string | undefined => racine.querySelector('p')?.textContent?.trim();

  it('propose une radio nommée par note et relaie le choix', async () => {
    await monter();
    expect(radios().map((radio) => radio.getAttribute('aria-label'))[4]).toBe('5, Ravi');
    expect(new Set(radios().map((radio) => radio.name)).size).toBe(1);
    expect(mot()).toBe('Choisissez une note');
    radios()[3]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.note()).toBe(4);
    expect(mot()).toBe('Content');
  });

  it('dessine la note donnée dès le premier rendu', async () => {
    await monter({ note: 1 });
    const triste = bouche();
    await monter({ note: 5 });
    expect(bouche()).not.toBe(triste);
    await avancer(2);
    expect(rappels).toHaveLength(0);
  });

  it('rejoint l’expression avec un ressort, puis s’arrête', async () => {
    await monter({ note: 5 });
    const ravi = bouche();
    fixture.componentInstance.note.set(1);
    await fixture.whenStable();
    await avancer(4);
    expect(bouche()).not.toBe(ravi);
    fixture.componentInstance.note.set(5);
    await fixture.whenStable();
    await avancer(400);
    expect(bouche()).toBe(ravi);
    expect(rappels).toHaveLength(0);
  });

  it('montre la note survolée sans la choisir', async () => {
    await monter({ note: 2 });
    const cran = racine.querySelectorAll('label')[4];
    cran?.dispatchEvent(new Event('pointerenter'));
    await fixture.whenStable();
    expect(mot()).toBe('Ravi');
    expect(fixture.componentInstance.note()).toBe(2);
    cran?.dispatchEvent(new Event('pointerleave'));
    await fixture.whenStable();
    expect(mot()).toBe('Déçu');
  });

  it('change d’expression sans mouvement quand les animations sont coupées', async () => {
    await monter({ note: 1, animations: false });
    const triste = bouche();
    fixture.componentInstance.note.set(5);
    await fixture.whenStable();
    expect(bouche()).not.toBe(triste);
    await avancer(2);
    expect(rappels).toHaveLength(0);
  });
});
