import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CodeVerificationComponent } from '../code-verification.component';

describe('CodeVerificationComponent', () => {
  let fixture: ComponentFixture<CodeVerificationComponent>;
  let racine: HTMLElement;
  let complets: string[];

  beforeEach(async () => {
    fixture = TestBed.createComponent(CodeVerificationComponent);
    fixture.componentRef.setInput('label', 'Code reçu');
    fixture.componentRef.setInput('longueur', 4);
    complets = [];
    fixture.componentInstance.complet.subscribe((code) => complets.push(code));
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  const champ = (): HTMLInputElement => racine.querySelector('input') as HTMLInputElement;
  const chiffres = (): string =>
    [...racine.querySelectorAll('[data-chiffre]')]
      .map((e) => e.textContent?.trim() || '_')
      .join('');
  async function taper(valeur: string): Promise<void> {
    champ().value = valeur;
    champ().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('range les chiffres dans leurs cases et émet le code complet une fois', async () => {
    expect(racine.querySelector('label')?.getAttribute('for')).toBe(champ().id);
    expect(champ().autocomplete).toBe('one-time-code');
    await taper('12');
    expect(chiffres()).toBe('12__');
    expect(complets).toEqual([]);
    await taper('1234');
    await taper('12345');
    expect(complets).toEqual(['1234']);
  });

  it('nettoie un code collé avec des espaces', async () => {
    await taper(' 98-7 6 ');
    expect(champ().value).toBe('9876');
    expect(complets).toEqual(['9876']);
  });

  it('vide les cases après une erreur, puis reprend la saisie', async () => {
    await taper('1234');
    fixture.componentInstance.etat.set('erreur');
    await fixture.whenStable();
    expect(chiffres()).toBe('____');
    expect(champ().getAttribute('aria-invalid')).toBe('true');
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('ne correspond pas');
    await taper('5');
    expect(fixture.componentInstance.etat()).toBe('saisie');
  });

  it('bloque la saisie pendant le contrôle et une fois le code validé', async () => {
    fixture.componentInstance.etat.set('verification');
    await fixture.whenStable();
    expect(champ().readOnly).toBe(true);
    fixture.componentInstance.etat.set('valide');
    await fixture.whenStable();
    expect(champ().readOnly).toBe(true);
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('Code vérifié');
  });
});
