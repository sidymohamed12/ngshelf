import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewsletterLettreComponent } from '../newsletter-lettre.component';

describe('NewsletterLettreComponent', () => {
  let fixture: ComponentFixture<NewsletterLettreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NewsletterLettreComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'La lettre', ...entrees })) {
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

  async function poster(adresse: string): Promise<void> {
    (racine.querySelector('input') as HTMLInputElement).value = adresse;
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }
  const erreur = (): string => racine.querySelector('[role="alert"]')?.textContent?.trim() ?? '';

  it('garde la lettre ouverte tant que l’adresse n’est pas valable', async () => {
    await monter();
    await poster('');
    expect(erreur()).toContain('Écrivez votre adresse');
    await poster('awa@exemple');
    expect(erreur()).toContain('incomplète');
    expect(document.activeElement).toBe(racine.querySelector('input'));
    expect(racine.querySelector('[data-postee]')).toBeNull();
  });

  it('poste une seule fois, montre l’adresse et y porte le focus', async () => {
    await monter();
    const envois: string[] = [];
    fixture.componentInstance.inscrire.subscribe((adresse) => envois.push(adresse));
    await poster(' awa@exemple.sn ');
    await poster('autre@exemple.sn');
    expect(envois).toEqual(['awa@exemple.sn']);
    const message = racine.querySelector('[role="status"]');
    expect(message?.textContent).toContain('awa@exemple.sn');
    expect(document.activeElement).toBe(message);
    expect(racine.querySelector('form')?.hasAttribute('inert')).toBe(true);
  });
});
