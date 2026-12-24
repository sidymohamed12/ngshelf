import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavbarIleComponent } from '../navbar-ile.component';

describe('NavbarIleComponent', () => {
  let fixture: ComponentFixture<NavbarIleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NavbarIleComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Refuge',
      liens: [
        { libelle: 'Séjours', href: '#s' },
        { libelle: 'Carnet', href: '#c' },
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

  const ile = (): boolean => !!racine.querySelector('[data-ile]');
  async function defiler(y: number): Promise<void> {
    const page = document.documentElement;
    Object.defineProperties(page, {
      scrollTop: { value: y, configurable: true },
      scrollHeight: { value: 3000, configurable: true },
      clientHeight: { value: 1000, configurable: true },
    });
    document.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
  }

  it('se resserre en descendant, se rouvre en remontant ou au focus', async () => {
    await monter();
    await defiler(40);
    expect(ile()).toBe(false);
    await defiler(500);
    expect(ile()).toBe(true);
    await defiler(490);
    expect(ile()).toBe(true);
    await defiler(400);
    expect(ile()).toBe(false);
    await defiler(700);
    expect(ile()).toBe(true);
    racine.querySelector<HTMLElement>('nav a')?.focus();
    await fixture.whenStable();
    expect(ile()).toBe(false);
  });

  it('reste ouverte quand les animations sont coupées', async () => {
    await monter({ animations: false });
    await defiler(900);
    expect(ile()).toBe(false);
  });

  it('déplie le menu par son bouton et le referme avec Échap', async () => {
    await monter();
    const bouton = racine.querySelector('button');
    bouton?.click();
    await fixture.whenStable();
    expect(bouton?.getAttribute('aria-expanded')).toBe('true');
    bouton?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(bouton?.getAttribute('aria-expanded')).toBe('false');
  });
});
