import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurseurCordeComponent } from '../curseur-corde.component';

describe('CurseurCordeComponent', () => {
  let fixture: ComponentFixture<CurseurCordeComponent>;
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
    fixture = TestBed.createComponent(CurseurCordeComponent);
    for (const [nom, valeur] of Object.entries({ label: 'Volume', unite: '%', ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  function avancer(images: number): void {
    for (let i = 0; i < images; i++) {
      horloge += 16;
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(horloge);
    }
  }
  const champ = (): HTMLInputElement => racine.querySelector('input') as HTMLInputElement;
  const zone = (): HTMLElement => champ().parentElement as HTMLElement;
  const ecart = (): number =>
    Number(
      /translateY\((-?[\d.]+)/.exec(
        zone().querySelector<HTMLElement>('span > span')?.style.transform ?? '',
      )?.[1],
    );

  it('porte la valeur dans un vrai curseur, lié à son libellé', async () => {
    await monter({ valeur: 30 });
    expect(racine.querySelector('label')?.getAttribute('for')).toBe(champ().id);
    expect(champ().getAttribute('aria-valuetext')).toBe('30 %');
    champ().value = '80';
    champ().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.valeur()).toBe(80);
    expect(racine.querySelector('output')?.textContent).toBe('80 %');
    expect(zone().style.getPropertyValue('--part')).toBe('0.8');
  });

  it('ploie sous le pointeur sans dépasser, puis vibre et s’arrête', async () => {
    await monter();
    zone().dispatchEvent(new MouseEvent('pointerdown', { clientY: 400 }));
    avancer(60);
    expect(ecart()).toBeGreaterThan(30);
    expect(ecart()).toBeLessThanOrEqual(35);
    zone().dispatchEvent(new MouseEvent('pointerup'));
    const positions = Array.from({ length: 30 }, () => (avancer(1), ecart()));
    expect(Math.min(...positions)).toBeLessThan(-5);
    avancer(400);
    expect(ecart()).toBe(0);
    expect(rappels).toHaveLength(0);
  });

  it('garde une piste droite quand les animations sont coupées', async () => {
    await monter({ animations: false });
    zone().dispatchEvent(new MouseEvent('pointerdown', { clientY: 400 }));
    expect(zone().hasAttribute('data-tendue')).toBe(false);
    avancer(2);
    expect(rappels).toHaveLength(0);
  });
});
