import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppelCompteReboursComponent } from '../appel-compte-rebours.component';

describe('AppelCompteReboursComponent', () => {
  let fixture: ComponentFixture<AppelCompteReboursComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AppelCompteReboursComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Ouverture dans',
      date: Date.now() + 90_061_000,
      action: 'Réserver',
      lien: '/billets',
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

  afterEach(() => vi.useRealTimers());

  const lire = (): string =>
    [...racine.querySelectorAll('[data-etat="ici"]')]
      .map((chiffre) => chiffre.textContent)
      .join('');

  it('découpe le temps qui reste et fait tomber la seconde passée', async () => {
    // jsdom cadence requestAnimationFrame avec setInterval : falsifier l'un sans l'autre figerait
    // les animations des fichiers de test suivants.
    vi.useFakeTimers({
      toFake: [
        'setInterval',
        'clearInterval',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'Date',
      ],
    });
    await monter({ date: Date.now() + 90_061_000 });
    expect(lire()).toBe('01010101');
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(lire()).toBe('01010100');
    expect(racine.querySelector('[data-etat="sorti"]')?.textContent).toBe('1');
  });

  it('passe à l’invitation une fois l’instant venu', async () => {
    await monter({ date: Date.now() - 1000, fini: 'Entrez' });
    expect(racine.querySelector('[data-passe]')).not.toBeNull();
    expect(racine.querySelector('p')?.textContent?.trim()).toBe('Entrez');
  });
});
