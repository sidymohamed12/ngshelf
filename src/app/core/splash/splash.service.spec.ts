import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  DUREE_MINIMALE_SPLASH_MS,
  DUREE_SORTIE_SPLASH_MS,
  ID_SPLASH,
  SplashService,
} from './splash.service';

function poserSplash(document: Document): HTMLElement {
  const splash = document.createElement('div');
  splash.id = ID_SPLASH;
  document.body.append(splash);
  return splash;
}

describe('SplashService', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.getElementById(ID_SPLASH)?.remove();
  });

  it("ne fait rien quand le document n'a pas de splash", async () => {
    const service = TestBed.inject(SplashService);
    await expect(service.retirer()).resolves.toBeUndefined();
  });

  it('lance la sortie après la durée minimale puis retire le splash', async () => {
    vi.useFakeTimers();
    const document = TestBed.inject(DOCUMENT);
    const splash = poserSplash(document);
    // jsdom n'a pas matchMedia : le test fournit le sien au lieu de dépendre d'un autre fichier de tests.
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false } as MediaQueryList));
    const service = TestBed.inject(SplashService);

    const fin = service.retirer();
    await vi.advanceTimersByTimeAsync(DUREE_MINIMALE_SPLASH_MS);
    await fin;
    expect(splash.classList.contains('is-sortie')).toBe(true);
    expect(document.getElementById(ID_SPLASH)).not.toBeNull();

    await vi.advanceTimersByTimeAsync(DUREE_SORTIE_SPLASH_MS);
    expect(document.getElementById(ID_SPLASH)).toBeNull();
  });

  it('retire le splash sans sortie animée en mouvement réduit', async () => {
    vi.useFakeTimers();
    const document = TestBed.inject(DOCUMENT);
    poserSplash(document);
    // jsdom n'a pas matchMedia : le test fournit le sien au lieu de dépendre d'un autre fichier de tests.
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true } as MediaQueryList));
    const service = TestBed.inject(SplashService);

    const fin = service.retirer();
    await vi.advanceTimersByTimeAsync(DUREE_MINIMALE_SPLASH_MS);
    await fin;
    expect(document.getElementById(ID_SPLASH)).toBeNull();
  });
});
