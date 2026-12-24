import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelecteurEnvolComponent } from '../selecteur-envol.component';

describe('SelecteurEnvolComponent', () => {
  let fixture: ComponentFixture<SelecteurEnvolComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(SelecteurEnvolComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Ville',
      options: ['Dakar', 'Thiès', 'Tambacounda'],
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

  const bouton = (): HTMLButtonElement => racine.querySelector('button') as HTMLButtonElement;
  async function frapper(...touches: string[]): Promise<void> {
    for (const key of touches) {
      bouton().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
      await fixture.whenStable();
    }
  }

  it('se parcourt et se choisit au clavier', async () => {
    await monter();
    await frapper('ArrowDown', 't', 't', 'Enter');
    expect(fixture.componentInstance.valeur()).toBe('Tambacounda');
    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    await frapper('ArrowDown', 'Home', 'Escape');
    expect(fixture.componentInstance.valeur()).toBe('Tambacounda');
  });

  it('choisit au clic et garde le focus sur le champ', async () => {
    await monter();
    bouton().click();
    await fixture.whenStable();
    racine.querySelectorAll<HTMLElement>('[role="option"]')[1]?.click();
    await fixture.whenStable();
    expect(racine.querySelector('[aria-selected="true"]')?.textContent?.trim()).toBe('Thiès');
    expect(document.activeElement).toBe(bouton());
  });
});
