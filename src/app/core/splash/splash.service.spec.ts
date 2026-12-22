import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ATTRIBUT_SPLASH_VU,
  DUREE_MINIMALE_SPLASH_MS,
  DUREE_SORTIE_SPLASH_MS,
  ID_SPLASH,
  SPLASH_JOUE,
  SplashService,
} from './splash.service';

function poserSplash(document: Document): HTMLElement {
  const splash = document.createElement('div');
  splash.id = ID_SPLASH;
  document.body.append(splash);
  return splash;
}

describe('SplashService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: SPLASH_JOUE, useValue: true }] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.getElementById(ID_SPLASH)?.remove();
    document.documentElement.removeAttribute(ATTRIBUT_SPLASH_VU);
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

  it("retire le splash sans attendre quand il a déjà été joué dans l'onglet", async () => {
    const document = TestBed.inject(DOCUMENT);
    poserSplash(document);
    document.documentElement.setAttribute(ATTRIBUT_SPLASH_VU, 'vu');

    await TestBed.inject(SplashService).retirer();
    expect(document.getElementById(ID_SPLASH)).toBeNull();
  });

  it('retire le splash sans attendre en développement', async () => {
    TestBed.overrideProvider(SPLASH_JOUE, { useValue: false });
    const document = TestBed.inject(DOCUMENT);
    poserSplash(document);

    await TestBed.inject(SplashService).retirer();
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
