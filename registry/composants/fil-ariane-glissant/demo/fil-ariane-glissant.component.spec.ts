import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilArianeGlissantComponent } from '../fil-ariane-glissant.component';

describe('FilArianeGlissantComponent', () => {
  let fixture: ComponentFixture<FilArianeGlissantComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FilArianeGlissantComponent);
    for (const [nom, valeur] of Object.entries({
      chemin: ['a', 'b', 'c'].map((lien) => ({ libelle: lien, lien })),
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

  const presents = (): (string | undefined)[] =>
    [...racine.querySelectorAll('[data-present]')].map((un) => un.textContent?.trim());
  const changer = async (...liens: string[]): Promise<void> => {
    fixture.componentRef.setInput(
      'chemin',
      liens.map((lien) => ({ libelle: lien, lien })),
    );
    await fixture.whenStable();
  };

  it('garde les maillons retirés le temps de leur sortie', async () => {
    await monter();
    await changer('a');
    expect(presents()).toEqual(['a']);
    expect(racine.querySelectorAll('li')).toHaveLength(3);
    await vi.waitFor(() => expect(racine.querySelectorAll('li')).toHaveLength(1), 4000);
    await changer('a', 'd');
    expect(presents()).toEqual(['a', 'd']);
    expect(racine.querySelector('[aria-current]')?.textContent).toBe('d');
  });

  it('change d’un coup sans mouvement', async () => {
    await monter({ animations: false });
    await changer('a', 'd');
    expect(racine.querySelectorAll('li')).toHaveLength(2);
  });
});
