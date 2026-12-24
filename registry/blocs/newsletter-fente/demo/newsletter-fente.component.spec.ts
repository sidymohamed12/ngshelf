import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewsletterFenteComponent } from '../newsletter-fente.component';

describe('NewsletterFenteComponent', () => {
  let fixture: ComponentFixture<NewsletterFenteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NewsletterFenteComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Une lettre',
      merci: 'À très vite',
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

  const section = (): HTMLElement | null => racine.querySelector('section');
  const bouton = (): HTMLButtonElement | null => racine.querySelector('[aria-expanded]');
  const champ = (): HTMLInputElement | null => racine.querySelector('input');
  async function envoyer(adresse: string): Promise<void> {
    bouton()?.click();
    await fixture.whenStable();
    (champ() as HTMLInputElement).value = adresse;
    racine.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('s’ouvre sur le champ et se referme avec Échap', async () => {
    await monter();
    expect(racine.querySelector('form')?.hasAttribute('inert')).toBe(true);
    bouton()?.click();
    await fixture.whenStable();
    expect(section()?.hasAttribute('data-ouverte')).toBe(true);
    expect(document.activeElement).toBe(champ());
    champ()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(section()?.hasAttribute('data-ouverte')).toBe(false);
    expect(document.activeElement).toBe(bouton());
  });

  it('refuse une adresse incomplète, puis remercie', async () => {
    await monter();
    const inscrire = vi.fn();
    fixture.componentInstance.inscrire.subscribe(inscrire);
    await envoyer('awa@');
    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('adresse complète');
    expect(inscrire).not.toHaveBeenCalled();
    await envoyer('awa@exemple.sn');
    expect(inscrire).toHaveBeenCalledWith('awa@exemple.sn');
    expect(section()?.hasAttribute('data-ouverte')).toBe(false);
    expect(racine.querySelector('[role="status"]')?.textContent?.trim()).toBe('À très vite');
  });
});
