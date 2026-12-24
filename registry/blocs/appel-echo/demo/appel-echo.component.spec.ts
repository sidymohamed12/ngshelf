import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppelEchoComponent } from '../appel-echo.component';

describe('AppelEchoComponent', () => {
  let fixture: ComponentFixture<AppelEchoComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AppelEchoComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'On danse',
      action: 'Venir',
      lien: '/bal',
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

  let haut: number;

  beforeEach(() => {
    haut = 0;
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 4000),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  async function defiler(vers: number, avancement: number): Promise<void> {
    haut = -vers;
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(
      () => expect(Number(racine.style.getPropertyValue('--p'))).toBeCloseTo(avancement, 3),
      4000,
    );
  }

  it('suit le défilement dans les deux sens', async () => {
    await monter();
    await defiler(1500, 0.5);
    await defiler(3000, 1);
    await defiler(0, 0);
  });

  it('pose la section à plat quand le mouvement est coupé', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('section')?.hasAttribute('data-fige')).toBe(true);
  });

  it('ne fait lire la phrase qu’une fois', async () => {
    await monter();
    const lues = [...racine.querySelectorAll('span, h2')].filter(
      (un) => un.textContent?.trim() === 'On danse' && !un.closest('[aria-hidden]'),
    );
    expect(lues).toHaveLength(1);
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/bal');
  });
});
