import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SommaireLectureComponent } from '../sommaire-lecture.component';

describe('SommaireLectureComponent', () => {
  let fixture: ComponentFixture<SommaireLectureComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(SommaireLectureComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Dans cette page',
      parties: [
        { id: 'p-a', titre: 'A' },
        { id: 'p-b', titre: 'B' },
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

  let cibles: HTMLElement[];
  let defile: number;

  beforeEach(() => {
    defile = 0;
    vi.stubGlobal('innerHeight', 1000);
    cibles = ['p-a', 'p-b'].map((id, rang) => {
      const cible = document.createElement('section');
      cible.id = id;
      cible.getBoundingClientRect = () => new DOMRect(0, rang * 800 - defile, 500, 800);
      document.body.append(cible);
      return cible;
    });
  });
  afterEach(() => {
    cibles.forEach((cible) => cible.remove());
    vi.unstubAllGlobals();
  });
  const lu = (): string | undefined => racine.querySelector('[aria-current]')?.textContent?.trim();

  it('marque la partie lue et la signale', async () => {
    await monter();
    const active = vi.fn();
    fixture.componentInstance.active.subscribe(active);
    expect(lu()).toBe('A');
    defile = 600;
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(lu()).toBe('B'), 4000);
    expect(active).toHaveBeenCalledWith('p-b');
  });

  it('mène à la partie sans quitter la page', async () => {
    await monter({ animations: false });
    const cible = cibles[1] as HTMLElement;
    cible.scrollIntoView = vi.fn();
    racine.querySelectorAll('a')[1]?.click();
    expect(cible.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });
});
