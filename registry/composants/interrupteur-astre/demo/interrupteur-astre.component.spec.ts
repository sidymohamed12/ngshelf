import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InterrupteurAstreComponent } from '../interrupteur-astre.component';

describe('InterrupteurAstreComponent', () => {
  let fixture: ComponentFixture<InterrupteurAstreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(InterrupteurAstreComponent);
    for (const [nom, valeur] of Object.entries({ libelle: 'Nuit', ...entrees })) {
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

  it('bascule et donne sa valeur', async () => {
    await monter();
    const bouton = racine.querySelector('button');
    expect(bouton?.getAttribute('role')).toBe('switch');
    expect(bouton?.getAttribute('aria-checked')).toBe('false');
    bouton?.click();
    await fixture.whenStable();
    expect(bouton?.getAttribute('aria-checked')).toBe('true');
    expect(fixture.componentInstance.nuit()).toBe(true);
  });

  it('a un masque propre à chaque interrupteur', async () => {
    await monter();
    const id = racine.querySelector('mask')?.id;
    expect(id).toBeTruthy();
    expect(racine.querySelector('[mask]')?.getAttribute('mask')).toBe(`url(#${id})`);
  });
});
