import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LiensMarqueesComponent } from '../liens-marquees.component';

describe('LiensMarqueesComponent', () => {
  let fixture: ComponentFixture<LiensMarqueesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LiensMarqueesComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Rubriques',
      liens: [
        { libelle: 'Un', href: '#1', detail: 'x' },
        { libelle: 'Deux', href: '#2' },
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

  const ligne = (rang: number): HTMLElement =>
    racine.querySelectorAll<HTMLElement>('li')[rang] as HTMLElement;
  async function envoyer(rang: number, type: string, clientY: number): Promise<void> {
    ligne(rang).querySelector('a')?.dispatchEvent(new MouseEvent(type, { clientY }));
    await fixture.whenStable();
  }
  const bord = (rang: number): string | undefined =>
    ligne(rang).querySelector<HTMLElement>('[aria-hidden]')?.style.getPropertyValue('--bord');

  it('entre par le bord franchi et ressort du côté du départ', async () => {
    await monter();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 800, 100),
    );
    await envoyer(0, 'pointerenter', 105);
    expect(ligne(0).hasAttribute('data-actif')).toBe(true);
    expect(bord(0)).toBe('-1');
    await envoyer(0, 'pointerleave', 195);
    expect(ligne(0).hasAttribute('data-actif')).toBe(false);
    expect(bord(0)).toBe('1');
  });

  it('réagit aussi au focus', async () => {
    await monter();
    ligne(1).querySelector('a')?.focus();
    await fixture.whenStable();
    expect(ligne(1).hasAttribute('data-actif')).toBe(true);
  });
});
