import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogosEncreComponent } from '../logos-encre.component';

describe('LogosEncreComponent', () => {
  let fixture: ComponentFixture<LogosEncreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LogosEncreComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Clients',
      logos: [
        { nom: 'A', image: 'a.svg', phrase: 'Pain' },
        { nom: 'B', image: 'b.svg', href: '#b' },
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

  const encre = (rang: number): HTMLElement =>
    racine.querySelectorAll<HTMLElement>('[data-encre]')[rang] as HTMLElement;

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 100, 200, 100),
    );
  });

  it('remplit la case, puis la vide par le côté où sort le pointeur', async () => {
    await monter();
    const visee = encre(0).parentElement as HTMLElement;
    const poses: string[] = [];
    encre(0).getBoundingClientRect = () => {
      poses.push(encre(0).style.translate);
      return new DOMRect();
    };
    visee.dispatchEvent(new MouseEvent('pointerenter', { clientX: 102, clientY: 150 }));
    expect(poses).toEqual(['-101%']);
    expect(encre(0).style.translate).toBe('0px');
    visee.dispatchEvent(new MouseEvent('pointerleave', { clientX: 200, clientY: 98 }));
    expect(encre(0).style.translate).toBe('0px -101%');
  });

  it('monte du bas quand on atteint un lien au clavier', async () => {
    await monter();
    const lien = racine.querySelector('a');
    lien?.focus();
    expect(encre(1).style.translate).toBe('0px');
    lien?.blur();
    expect(encre(1).style.translate).toBe('0px 101%');
  });

  it('nomme chaque logo en texte', async () => {
    await monter();
    expect(racine.querySelector('li')?.textContent).toContain('A');
    expect(racine.querySelector('a')?.textContent).toContain('B');
  });
});
