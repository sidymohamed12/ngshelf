import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErreurMareeComponent } from '../erreur-maree.component';

describe('ErreurMareeComponent', () => {
  let fixture: ComponentFixture<ErreurMareeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ErreurMareeComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Page introuvable',
      liens: [{ libelle: 'Accueil', href: '/' }],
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

  const surface = (): string => racine.querySelector('path')?.getAttribute('d') ?? '';
  const chiffre = (): string =>
    racine.querySelector<HTMLElement>('main span')?.style.transform ?? '';

  it('fait tomber les chiffres, puis l’eau se calme', async () => {
    let rappels: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    await monter();
    expect(chiffre()).toContain('-620');
    let images = 0;
    let vague = 0;
    while (rappels.length && images++ < 4000) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(images * 16.7);
      vague = Math.max(vague, Math.abs(Number(/^M0\.0 (-?[\d.]+)/.exec(surface())?.[1])));
    }
    expect(images).toBeLessThan(4000);
    expect(vague).toBeGreaterThan(1);
    expect(chiffre()).not.toContain('-620');
    expect(Math.abs(Number(/, (-?[\d.]+)px/.exec(chiffre())?.[1] ?? 0))).toBeLessThan(3);
  });

  it('pose tout à plat sans mouvement, avec un seul titre', async () => {
    await monter({ animations: false });
    expect(chiffre()).toBe('translate(-50%) rotate(0deg)');
    expect(racine.querySelectorAll('h1')).toHaveLength(1);
    expect(racine.querySelector('nav a')?.getAttribute('href')).toBe('/');
  });
});
