import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InfobullePenduleComponent } from '../infobulle-pendule.component';

describe('InfobullePenduleComponent', () => {
  let fixture: ComponentFixture<InfobullePenduleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(InfobullePenduleComponent);
    for (const [nom, valeur] of Object.entries({ texte: 'Aide', ...entrees })) {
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

  const zone = (): HTMLElement => racine.firstElementChild as HTMLElement;
  const ouverte = (): boolean => !!racine.querySelector('[data-ouverte]');
  async function pointer(type: string, options: Record<string, unknown> = {}): Promise<void> {
    zone().dispatchEvent(Object.assign(new MouseEvent(type), { pointerType: 'mouse', ...options }));
    await fixture.whenStable();
  }

  it('s’ouvre au survol et au focus, se ferme en sortant ou avec Échap', async () => {
    await monter();
    await pointer('pointerenter');
    expect(ouverte()).toBe(true);
    await pointer('pointerleave');
    expect(ouverte()).toBe(false);
    zone().dispatchEvent(new Event('focusin'));
    await fixture.whenStable();
    expect(ouverte()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(ouverte()).toBe(false);
  });

  it('ignore le doigt, qui n’a pas de survol', async () => {
    await monter();
    await pointer('pointerenter', { pointerType: 'touch' });
    expect(ouverte()).toBe(false);
  });

  it('penche avec la vitesse, puis se redresse et s’arrête', async () => {
    let rappels: FrameRequestCallback[] = [];
    await monter();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 200, 40),
    );
    zone().dispatchEvent(Object.assign(new MouseEvent('pointerenter', { clientX: 0 }), {}));
    zone().dispatchEvent(Object.assign(new MouseEvent('pointermove', { clientX: 200 }), {}));
    const bulle = racine.querySelector('[role="tooltip"]')?.parentElement as HTMLElement;
    const angle = (): number => Number(/rotate\((.+)deg/.exec(bulle.style.transform)?.[1]);
    let maximum = 0;
    for (let i = 1; i < 400 && rappels.length; i++) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(i * 16);
      maximum = Math.max(maximum, Math.abs(angle()));
    }
    expect(maximum).toBeGreaterThan(5);
    expect(rappels).toHaveLength(0);
    expect(bulle.style.transform).toBe('translateX(60px) rotate(0deg)');
  });
});
