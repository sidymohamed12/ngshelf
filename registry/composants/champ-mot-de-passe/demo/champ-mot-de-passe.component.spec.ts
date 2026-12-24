import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChampMotDePasseComponent } from '../champ-mot-de-passe.component';

describe('ChampMotDePasseComponent', () => {
  let fixture: ComponentFixture<ChampMotDePasseComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChampMotDePasseComponent);
    for (const [nom, valeur] of Object.entries({ libelle: 'Mot de passe', ...entrees })) {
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

  it('coche les règles tenues pendant la saisie', async () => {
    await monter();
    const champ = racine.querySelector('input') as HTMLInputElement;
    const tenues = (): number => racine.querySelectorAll('[data-tenue]').length;
    champ.value = 'abc7';
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(tenues()).toBe(1);
    champ.value = 'TroisBaobabs7';
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(tenues()).toBe(3);
    expect(fixture.componentInstance.valeur()).toBe('TroisBaobabs7');
  });

  it('montre et cache la saisie', async () => {
    await monter({ valeur: 'secret' });
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    expect(racine.querySelector('input')?.type).toBe('text');
    expect(racine.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  });
});
